import { Router, Request, Response } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import { prisma } from '../db';
import { USER_PUBLIC_SELECT } from '../utils/security';

export const messagesRouter = Router();

// ดึงข้อความแชททั้งหมดของพัสดุชิ้นนั้น
messagesRouter.get('/:parcelId', async (req: Request, res: Response) => {
  try {
    const { parcelId } = req.params;
    const messages = await prisma.message.findMany({
      where: { parcelId },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: USER_PUBLIC_SELECT } },
    });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// ส่งข้อความใหม่ผ่าน REST API (เป็นทางเลือกควบคู่กับ Socket.io)
messagesRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { parcelId, senderId, senderRole, text } = req.body;

    if (!parcelId || !senderId || !text) {
      return res.status(400).json({ error: 'Missing required message fields' });
    }

    const message = await prisma.message.create({
      data: {
        parcelId,
        senderId,
        senderRole: senderRole || 'STAFF',
        text,
      },
      include: { sender: { select: USER_PUBLIC_SELECT } },
    });

    const io = req.app.get('io') as SocketIOServer | undefined;
    io?.to(parcelId).emit('new_message', message);

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ error: 'Failed to send message' });
  }
});
