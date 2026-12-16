import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import {
  USER_PUBLIC_SELECT,
  hashPin,
  verifyPin,
  isValidPinFormat,
  isDemoQuickEmail,
} from '../utils/security';

export const usersRouter = Router();

// ดึงรายชื่อผู้ใช้ทั้งหมด (รองรับกรอง ?role=STAFF หรือ ?role=RECIPIENT)
usersRouter.get('/', async (req: Request, res: Response) => {
  try {
    const { role } = req.query;
    const where: Record<string, unknown> = {};
    if (role === 'STAFF' || role === 'RECIPIENT') {
      where.role = role;
    }

    const users = await prisma.user.findMany({
      where,
      select: USER_PUBLIC_SELECT,
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// เข้าสู่ระบบด้วย Email + PIN 4 หลัก (หรือ Quick Demo สำหรับบัญชีตัวอย่าง 4 บัญชี)
usersRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, pin, quickDemo } = req.body;
    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ error: 'กรุณากรอกอีเมล' });
    }

    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: email.trim(),
          mode: 'insensitive',
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'ไม่พบบัญชีอีเมลนี้ในระบบ' });
    }

    const allowQuickDemo = quickDemo === true && isDemoQuickEmail(user.email);
    if (!allowQuickDemo) {
      if (!pin || typeof pin !== 'string' || !pin.trim()) {
        return res.status(401).json({ error: 'กรุณากรอกรหัส PIN 4 หลัก' });
      }
      if (!verifyPin(pin.trim(), user.pinHash)) {
        return res.status(401).json({ error: 'รหัส PIN 4 หลักไม่ถูกต้อง' });
      }
    }

    const { pinHash: _ignoredPinHash, ...publicUser } = user;
    res.json(publicUser);
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// สมัครบัญชีผู้ใช้ใหม่ (Staff หรือ Recipient)
usersRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { email, name, role, department, phone, pin } = req.body;
    if (
      !email ||
      !name ||
      !department ||
      typeof email !== 'string' ||
      typeof name !== 'string' ||
      typeof department !== 'string'
    ) {
      return res.status(400).json({
        error: 'กรุณากรอกชื่อ อีเมล และแผนก/ห้องให้ครบถ้วน',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const validRole = role === 'STAFF' ? 'STAFF' : 'RECIPIENT';
    const trimmedPin = typeof pin === 'string' ? pin.trim() : '';

    if (!isValidPinFormat(trimmedPin)) {
      return res.status(400).json({ error: 'รหัส PIN ต้องเป็นตัวเลข 4 หลักเท่านั้น' });
    }

    const existing = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({ error: 'อีเมลนี้มีบัญชีอยู่ในระบบแล้ว' });
    }

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name: name.trim(),
        role: validRole,
        department: department.trim(),
        phone: typeof phone === 'string' && phone.trim() ? phone.trim() : null,
        pinHash: hashPin(trimmedPin),
      },
      select: USER_PUBLIC_SELECT,
    });
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// เปลี่ยนรหัส PIN 4 หลัก
usersRouter.patch('/:id/pin', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { currentPin, newPin } = req.body;

    if (!isValidPinFormat(newPin)) {
      return res.status(400).json({ error: 'รหัส PIN ใหม่ต้องเป็นตัวเลข 4 หลัก' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: 'ไม่พบผู้ใช้งานนี้' });
    }

    const current = typeof currentPin === 'string' ? currentPin.trim() : '';
    if (!verifyPin(current, user.pinHash)) {
      return res.status(401).json({ error: 'รหัส PIN เดิมไม่ถูกต้อง' });
    }

    await prisma.user.update({
      where: { id },
      data: { pinHash: hashPin(newPin) },
    });

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update PIN' });
  }
});
