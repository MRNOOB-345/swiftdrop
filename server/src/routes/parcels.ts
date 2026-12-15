import { Router, Request, Response } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import { prisma } from '../db';

export const parcelsRouter = Router();

/** Return the user ID only if that User record exists, preventing FK constraint errors. */
async function resolveExistingUserId(userId?: string | null): Promise<string | null> {
  if (!userId || typeof userId !== 'string') {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  return user ? user.id : null;
}

function buildParcelFilter(query: Request['query'], includeStatusAndSearch = false): Record<string, unknown> {
  const { status, recipientId, staffId, search } = query;
  const where: Record<string, unknown> = {};

  if (recipientId && typeof recipientId === 'string') {
    where.recipientId = recipientId;
  }
  if (staffId && typeof staffId === 'string') {
    where.staffId = staffId;
  }
  if (includeStatusAndSearch) {
    if (status && typeof status === 'string') {
      where.status = status;
    }
    if (search && typeof search === 'string') {
      where.OR = [
        { trackingNo: { contains: search, mode: 'insensitive' } },
        { recipientName: { contains: search, mode: 'insensitive' } },
        { destination: { contains: search, mode: 'insensitive' } },
      ];
    }
  }

  return where;
}

function emitParcelStatusChanged(req: Request, parcelId: string, status: string) {
  const io = req.app.get('io') as SocketIOServer | undefined;
  io?.emit('parcel_status_changed', { parcelId, status });
}

// สรุปข้อมูลสถิติสำหรับหน้า Dashboard (รองรับกรองเฉพาะลูกค้า หรือเฉพาะพนักงานส่งของ)
parcelsRouter.get('/stats/dashboard', async (req: Request, res: Response) => {
  try {
    const baseWhere = buildParcelFilter(req.query, false);

    const [total, pending, inTransit, delivered] = await Promise.all([
      prisma.parcel.count({ where: baseWhere }),
      prisma.parcel.count({ where: { ...baseWhere, status: 'PENDING' } }),
      prisma.parcel.count({ where: { ...baseWhere, status: 'IN_TRANSIT' } }),
      prisma.parcel.count({ where: { ...baseWhere, status: 'DELIVERED' } }),
    ]);

    res.json({
      total,
      pending,
      inTransit,
      delivered,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// ดึงรายการพัสดุทั้งหมด (พร้อมตัวกรอง status, recipientId, staffId, search)
parcelsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const where = buildParcelFilter(req.query, true);

    const parcels = await prisma.parcel.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        recipient: true,
        staff: true,
      },
    });

    res.json(parcels);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch parcels' });
  }
});

// ดึงรายละเอียดพัสดุชิ้นเดียว พร้อมประวัติแชท
parcelsRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parcel = await prisma.parcel.findUnique({
      where: { id },
      include: {
        recipient: true,
        staff: true,
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { sender: true },
        },
      },
    });

    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found' });
    }

    res.json(parcel);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch parcel details' });
  }
});

// บันทึกรับพัสดุใหม่เข้าระบบ (เข้ากองกลาง PENDING โดยยังไม่ผูก staffId จนกว่าจะมีคนกดรับงาน)
parcelsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const {
      trackingNo,
      recipientName,
      destination,
      parcelPhoto,
      recipientId,
      staffId,
    } = req.body;

    if (!trackingNo || !recipientName || !destination) {
      return res.status(400).json({
        error: 'trackingNo, recipientName, and destination are required',
      });
    }

    const [validRecipientId, validStaffId] = await Promise.all([
      resolveExistingUserId(recipientId),
      resolveExistingUserId(staffId),
    ]);

    const parcel = await prisma.parcel.create({
      data: {
        trackingNo,
        recipientName,
        destination,
        parcelPhoto: parcelPhoto || null,
        recipientId: validRecipientId,
        staffId: validStaffId,
        status: 'PENDING',
      },
      include: {
        recipient: true,
        staff: true,
      },
    });

    emitParcelStatusChanged(req, parcel.id, parcel.status);
    res.status(201).json(parcel);
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      return res.status(400).json({ error: 'เลข Tracking No. นี้มีในระบบแล้ว' });
    }
    res.status(500).json({ error: 'Failed to create parcel' });
  }
});

// อัปเดตสถานะ เช่น เจ้าหน้าที่กดรับงานออกไปส่ง (IN_TRANSIT) พร้อมล็อกสิทธิ์ไม่ให้คนอื่นรับซ้ำ
parcelsRouter.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, staffId } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'status is required' });
    }

    const existing = await prisma.parcel.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'ไม่พบพัสดุนี้ในระบบ' });
    }
    if (existing.status === 'DELIVERED') {
      return res.status(400).json({ error: 'พัสดุนี้ส่งมอบเสร็จสิ้นแล้ว' });
    }

    const validStaffId = await resolveExistingUserId(staffId);

    if (
      status === 'IN_TRANSIT' &&
      existing.status === 'IN_TRANSIT' &&
      existing.staffId &&
      validStaffId &&
      existing.staffId !== validStaffId
    ) {
      return res.status(409).json({
        error: 'พัสดุนี้ถูกรับงานโดยเจ้าหน้าที่ท่านอื่นแล้ว',
      });
    }

    const updated = await prisma.parcel.update({
      where: { id },
      data: {
        status,
        ...(validStaffId ? { staffId: validStaffId } : {}),
      },
      include: {
        recipient: true,
        staff: true,
      },
    });

    emitParcelStatusChanged(req, updated.id, updated.status);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// ปิดงานส่งมอบพัสดุ (ส่งรูปลายเซ็น หรือ รูปถ่ายวางของหน้าห้อง — เฉพาะเจ้าหน้าที่ผู้รับงาน)
parcelsRouter.post('/:id/deliver', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { signaturePhoto, proofPhoto, deliveryType, staffId } = req.body;

    if (!signaturePhoto && !proofPhoto) {
      return res.status(400).json({
        error: 'ต้องมีรูปลายเซ็นดิจิทัล หรือ รูปถ่ายหลักฐานจุดวางของ',
      });
    }

    const existing = await prisma.parcel.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'ไม่พบพัสดุนี้ในระบบ' });
    }
    if (existing.staffId && staffId && existing.staffId !== staffId) {
      return res.status(403).json({
        error: 'เฉพาะเจ้าหน้าที่ผู้รับงานนี้เท่านั้นที่สามารถปิดงานส่งมอบได้',
      });
    }

    const updated = await prisma.parcel.update({
      where: { id },
      data: {
        status: 'DELIVERED',
        deliveryType: deliveryType || (signaturePhoto ? 'SIGNATURE' : 'PHOTO_DROP'),
        signaturePhoto: signaturePhoto || null,
        proofPhoto: proofPhoto || null,
        deliveredAt: new Date(),
      },
      include: {
        recipient: true,
        staff: true,
      },
    });

    emitParcelStatusChanged(req, updated.id, updated.status);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete delivery' });
  }
});
