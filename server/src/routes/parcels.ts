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

function emitParcelStatusChanged(req: Request, parcelId: string, status: string) {
  const io = req.app.get('io') as SocketIOServer | undefined;
  io?.emit('parcel_status_changed', { parcelId, status });
}

// สรุปข้อมูลสถิติสำหรับหน้า Dashboard (ยอดรวม, รอนำส่ง, กำลังส่ง, ส่งสำเร็จ)
parcelsRouter.get('/stats/dashboard', async (_req: Request, res: Response) => {
  try {
    const [total, pending, inTransit, delivered] = await Promise.all([
      prisma.parcel.count(),
      prisma.parcel.count({ where: { status: 'PENDING' } }),
      prisma.parcel.count({ where: { status: 'IN_TRANSIT' } }),
      prisma.parcel.count({ where: { status: 'DELIVERED' } }),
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

// ดึงรายการพัสดุทั้งหมด (พร้อมตัวกรอง status, recipientId, search)
parcelsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const { status, recipientId, search } = req.query;

    const where: Record<string, unknown> = {};
    if (status && typeof status === 'string') {
      where.status = status;
    }
    if (recipientId && typeof recipientId === 'string') {
      where.recipientId = recipientId;
    }
    if (search && typeof search === 'string') {
      where.OR = [
        { trackingNo: { contains: search, mode: 'insensitive' } },
        { recipientName: { contains: search, mode: 'insensitive' } },
        { destination: { contains: search, mode: 'insensitive' } },
      ];
    }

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

// บันทึกรับพัสดุใหม่เข้าระบบ (Staff สแกนบาร์โค้ด + ถ่ายรูป)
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

// อัปเดตสถานะ เช่น กดรับงานเพื่อออกไปส่ง (IN_TRANSIT)
parcelsRouter.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, staffId } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'status is required' });
    }

    const validStaffId = await resolveExistingUserId(staffId);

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

// ปิดงานส่งมอบพัสดุ (ส่งรูปลายเซ็น หรือ รูปถ่ายวางของหน้าห้อง)
parcelsRouter.post('/:id/deliver', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { signaturePhoto, proofPhoto, deliveryType } = req.body;

    if (!signaturePhoto && !proofPhoto) {
      return res.status(400).json({
        error: 'ต้องมีรูปลายเซ็นดิจิทัล หรือ รูปถ่ายหลักฐานจุดวางของ',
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
