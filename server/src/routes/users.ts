import { Router, Request, Response } from 'express';
import { prisma } from '../db';

export const usersRouter = Router();

// ดึงรายชื่อผู้ใช้ทั้งหมด
usersRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// เข้าสู่ระบบแบบง่าย (Login ด้วย Email สำหรับการสาธิต)
usersRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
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
        email,
        name,
        role: role || 'RECIPIENT',
        department,
        phone: phone || null,
      },
    });
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});
