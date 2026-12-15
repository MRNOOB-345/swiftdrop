import { Router, Request, Response } from 'express';
import { prisma } from '../db';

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
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// เข้าสู่ระบบด้วย Email (ไม่สนตัวพิมพ์เล็ก-ใหญ่)
usersRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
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

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// สร้างผู้ใช้ใหม่
usersRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { email, name, role, department, phone } = req.body;
    if (!email || !name || !department) {
      return res.status(400).json({ error: 'email, name, and department are required' });
    }

    const user = await prisma.user.create({
      data: {
        email: String(email).trim(),
        name: String(name).trim(),
        role: role || 'RECIPIENT',
        department: String(department).trim(),
        phone: phone || null,
      },
    });
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});
