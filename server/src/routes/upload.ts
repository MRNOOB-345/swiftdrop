import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

export const uploadRouter = Router();

// สร้างโฟลเดอร์ uploads ถ้ายังไม่มี
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// กำหนดการจัดเก็บไฟล์
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// อัปโหลดไฟล์รูปเดี่ยว (รูปกล่องพัสดุ / รูปถ่ายหลักฐาน)
uploadRouter.post('/', upload.single('photo'), (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({
    url: fileUrl,
    filename: req.file.filename,
    size: req.file.size,
  });
});

// รองรับการบันทึกภาพแบบ Base64 (กรณีส่งข้อมูลภาพ Base64 จากอุปกรณ์)
uploadRouter.post('/base64', (req: Request, res: Response) => {
  try {
    const { base64Data, filenamePrefix } = req.body;
    if (!base64Data) {
      return res.status(400).json({ error: 'Missing base64Data' });
    }

    const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    const buffer = matches
      ? Buffer.from(matches[2], 'base64')
      : Buffer.from(base64Data, 'base64');

    const prefix = filenamePrefix || 'img';
    const filename = `${prefix}-${Date.now()}.png`;
    const filepath = path.join(uploadDir, filename);

    fs.writeFileSync(filepath, buffer);

    res.json({
      url: `/uploads/${filename}`,
      filename,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save base64 image' });
  }
});
