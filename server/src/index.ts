import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { usersRouter } from './routes/users';
import { parcelsRouter } from './routes/parcels';
import { messagesRouter } from './routes/messages';
import { uploadRouter } from './routes/upload';
import { prisma } from './db';
import { seedIfEmpty } from './seedData';
import { USER_PUBLIC_SELECT } from './utils/security';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  },
});

app.set('io', io);

const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Static Folder สำหรับเข้าถึงรูปภาพที่อัปโหลด
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/users', usersRouter);
app.use('/api/parcels', parcelsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/upload', uploadRouter);

// Root & Health Check Endpoints
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'SwiftDrop Backend API',
    health: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'SwiftDrop Backend API & Real-time Server',
    timestamp: new Date().toISOString(),
  });
});

// Socket.io Real-time Event Handling
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  // เข้าร่วมห้องแชทของพัสดุชิ้นที่ระบุ
  socket.on('join_parcel_room', (parcelId: string) => {
    socket.join(parcelId);
    console.log(`[Socket.io] Client ${socket.id} joined parcel room: ${parcelId}`);
  });

  // ส่งข้อความแบบเรียลไทม์ และบันทึกลงฐานข้อมูล
  socket.on('send_message', async (data: {
    parcelId: string;
    senderId: string;
    senderRole: string;
    text: string;
  }) => {
    try {
      const savedMessage = await prisma.message.create({
        data: {
          parcelId: data.parcelId,
          senderId: data.senderId,
          senderRole: data.senderRole,
          text: data.text,
        },
        include: { sender: { select: USER_PUBLIC_SELECT } },
      });

      // กระจายข้อความไปยังทุกคนในห้องพัสดุนี้
      io.to(data.parcelId).emit('new_message', savedMessage);
      console.log(`[Socket.io] Message broadcasted in ${data.parcelId}`);
    } catch (err) {
      console.error('[Socket.io] Error saving message:', err);
      socket.emit('error', 'Failed to send message');
    }
  });

  // อัปเดตสถานะพัสดุแบบเรียลไทม์ (แจ้งเตือนให้แอปผู้รับรีเฟรชหน้าจอทันที)
  socket.on('parcel_status_updated', (data: { parcelId: string; status: string }) => {
    io.emit('parcel_status_changed', data);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// Start Server
server.listen(PORT, () => {
  console.log(`🚀 SwiftDrop Server is running on port ${PORT}`);
  console.log(`📡 Real-time Socket.io ready for connections`);
  void (async () => {
    try {
      await seedIfEmpty();
    } catch (err) {
      console.warn('⚠️ Auto-seed skipped or DB still waking up:', err);
    }
  })();
});
