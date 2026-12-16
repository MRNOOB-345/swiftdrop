import { Router, Request, Response } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import { prisma } from '../db';
import { USER_PUBLIC_SELECT } from '../utils/security';

export const parcelsRouter = Router();

const PARCEL_INCLUDE = {
  recipient: { select: USER_PUBLIC_SELECT },
  staff: { select: USER_PUBLIC_SELECT },
} as const;

const ALLOWED_PRIORITIES = new Set(['NORMAL', 'URGENT', 'FRAGILE']);

function normalizePriority(value: unknown): string {
  if (typeof value === 'string' && ALLOWED_PRIORITIES.has(value)) {
    return value;
  }
  return 'NORMAL';
}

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

// สรุปข้อมูลสถิติสำหรับหน้า Dashboard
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

// สถิติผลงานรายบุคคลของคนส่ง + รีวิวล่าสุด (สำหรับแท็บสถิติ & รายงาน)
parcelsRouter.get('/stats/analytics', async (_req: Request, res: Response) => {
  try {
    const [total, pending, inTransit, delivered, urgent, staffUsers, staffParcels, recentFeedbacks] =
      await Promise.all([
        prisma.parcel.count(),
        prisma.parcel.count({ where: { status: 'PENDING' } }),
        prisma.parcel.count({ where: { status: 'IN_TRANSIT' } }),
        prisma.parcel.count({ where: { status: 'DELIVERED' } }),
        prisma.parcel.count({
          where: { priority: 'URGENT', status: { not: 'DELIVERED' } },
        }),
        prisma.user.findMany({
          where: { role: 'STAFF' },
          select: USER_PUBLIC_SELECT,
          orderBy: { name: 'asc' },
        }),
        prisma.parcel.findMany({
          where: { staffId: { not: null } },
          select: {
            staffId: true,
            status: true,
            rating: true,
          },
        }),
        prisma.parcel.findMany({
          where: { rating: { not: null } },
          orderBy: { ratedAt: 'desc' },
          take: 10,
          include: PARCEL_INCLUDE,
        }),
      ]);

    const staffLeaderboard = staffUsers
      .map((staff) => {
        const owned = staffParcels.filter((p) => p.staffId === staff.id);
        const deliveredCount = owned.filter((p) => p.status === 'DELIVERED').length;
        const inTransitCount = owned.filter((p) => p.status === 'IN_TRANSIT').length;
        const rated = owned.filter((p) => typeof p.rating === 'number');
        const ratingCount = rated.length;
        const sumRating = rated.reduce((acc, p) => acc + (p.rating || 0), 0);
        const avgRating =
          ratingCount > 0 ? Math.round((sumRating / ratingCount) * 10) / 10 : 0;

        return {
          staff,
          deliveredCount,
          inTransitCount,
          ratingCount,
          avgRating,
        };
      })
      .sort((a, b) => {
        if (b.deliveredCount !== a.deliveredCount) {
          return b.deliveredCount - a.deliveredCount;
        }
        return b.avgRating - a.avgRating;
      });

    res.json({
      overview: { total, pending, inTransit, delivered, urgent },
      staffLeaderboard,
      recentFeedbacks,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// ดึงรายการพัสดุทั้งหมด (พร้อมตัวกรอง status, recipientId, staffId, search)
parcelsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const where = buildParcelFilter(req.query, true);

    const parcels = await prisma.parcel.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: PARCEL_INCLUDE,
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
        ...PARCEL_INCLUDE,
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { sender: { select: USER_PUBLIC_SELECT } },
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

// บันทึกรับพัสดุใหม่เข้าระบบ (เข้ากองกลาง PENDING)
parcelsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const {
      trackingNo,
      recipientName,
      destination,
      parcelPhoto,
      recipientId,
      staffId,
      priority,
      note,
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
        trackingNo: String(trackingNo).trim(),
        recipientName: String(recipientName).trim(),
        destination: String(destination).trim(),
        priority: normalizePriority(priority),
        note: typeof note === 'string' && note.trim() ? note.trim() : null,
        parcelPhoto: typeof parcelPhoto === 'string' && parcelPhoto ? parcelPhoto : null,
        recipientId: validRecipientId,
        staffId: validStaffId,
        status: 'PENDING',
      },
      include: PARCEL_INCLUDE,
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

// แก้ไขรายละเอียดพัสดุ (CRUD Update — เฉพาะตอน PENDING เพื่อป้องกันปลอมแปลงข้อมูลหลักฐาน)
parcelsRouter.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      trackingNo,
      recipientId,
      recipientName,
      destination,
      priority,
      note,
      parcelPhoto,
    } = req.body;

    const existing = await prisma.parcel.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'ไม่พบพัสดุนี้ในระบบ' });
    }
    if (existing.status !== 'PENDING') {
      return res.status(400).json({
        error: 'แก้ไขได้เฉพาะพัสดุที่ยังรอนำจ่าย (PENDING) เท่านั้น',
      });
    }

    const validRecipientId =
      recipientId !== undefined
        ? await resolveExistingUserId(recipientId)
        : existing.recipientId;

    const updated = await prisma.parcel.update({
      where: { id },
      data: {
        ...(typeof trackingNo === 'string' && trackingNo.trim()
          ? { trackingNo: trackingNo.trim() }
          : {}),
        recipientId: validRecipientId,
        ...(typeof recipientName === 'string' && recipientName.trim()
          ? { recipientName: recipientName.trim() }
          : {}),
        ...(typeof destination === 'string' && destination.trim()
          ? { destination: destination.trim() }
          : {}),
        ...(priority !== undefined ? { priority: normalizePriority(priority) } : {}),
        ...(note !== undefined
          ? { note: typeof note === 'string' && note.trim() ? note.trim() : null }
          : {}),
        ...(parcelPhoto !== undefined
          ? { parcelPhoto: typeof parcelPhoto === 'string' && parcelPhoto ? parcelPhoto : null }
          : {}),
      },
      include: PARCEL_INCLUDE,
    });

    emitParcelStatusChanged(req, updated.id, updated.status);
    res.json(updated);
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      return res.status(400).json({ error: 'เลข Tracking No. นี้ซ้ำกับรายการอื่นในระบบ' });
    }
    res.status(500).json({ error: 'Failed to update parcel' });
  }
});

// ลบพัสดุ (CRUD Delete — เฉพาะตอน PENDING)
parcelsRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.parcel.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({ error: 'ไม่พบพัสดุนี้ในระบบ' });
    }
    if (existing.status !== 'PENDING') {
      return res.status(400).json({
        error: 'ลบได้เฉพาะพัสดุที่ยังรอนำจ่าย (PENDING) เท่านั้น',
      });
    }

    await prisma.parcel.delete({ where: { id } });
    emitParcelStatusChanged(req, id, 'DELETED');
    res.json({ ok: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete parcel' });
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
        ...(status === 'IN_TRANSIT'
          ? { pickedUpAt: existing.pickedUpAt || new Date() }
          : {}),
      },
      include: PARCEL_INCLUDE,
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
        pickedUpAt: existing.pickedUpAt || existing.createdAt,
        deliveredAt: new Date(),
      },
      include: PARCEL_INCLUDE,
    });

    emitParcelStatusChanged(req, updated.id, updated.status);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete delivery' });
  }
});

// ลูกค้าให้คะแนนดาว 1-5 และรีวิวหลังได้รับพัสดุแล้ว
parcelsRouter.post('/:id/rate', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { recipientId, rating, feedback } = req.body;

    const existing = await prisma.parcel.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'ไม่พบพัสดุนี้ในระบบ' });
    }
    if (existing.status !== 'DELIVERED') {
      return res.status(400).json({ error: 'ให้คะแนนได้เฉพาะพัสดุที่ส่งมอบสำเร็จแล้ว' });
    }
    if (!recipientId || existing.recipientId !== recipientId) {
      return res.status(403).json({ error: 'เฉพาะผู้รับพัสดุรายการนี้เท่านั้นที่ให้คะแนนได้' });
    }
    if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'คะแนนต้องเป็นจำนวนเต็ม 1 ถึง 5 ดาว' });
    }

    const updated = await prisma.parcel.update({
      where: { id },
      data: {
        rating,
        feedback: typeof feedback === 'string' && feedback.trim() ? feedback.trim() : null,
        ratedAt: new Date(),
      },
      include: PARCEL_INCLUDE,
    });

    emitParcelStatusChanged(req, updated.id, updated.status);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit rating' });
  }
});
