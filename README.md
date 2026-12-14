# SwiftDrop: ระบบบริหารจัดการการรับ-ส่งพัสดุและเอกสารภายใน พร้อมลายเซ็นดิจิทัล
**วิชา:** 31901-2013 การพัฒนาไฮบริดแอปพลิเคชัน | ระดับ ปวส. (ระบบทวิภาคี)

---

## 📱 โครงสร้างโปรเจกต์ (Project Structure)
```text
C:\Hybrid-app\
├── server\               # Backend API & Socket.io Real-time Server (Node.js + Prisma + TypeScript)
│   ├── prisma\           # Database Schema (SQLite พร้อมสลับเป็น PostgreSQL ได้ใน .env)
│   ├── src\              # Routes, Services, Seed Data
│   └── uploads\          # ภาพถ่ายพัสดุและไฟล์อัปโหลด
├── mobile\               # Hybrid Mobile Application (React Native Expo + TypeScript)
│   ├── src\
│   │   ├── api\          # Server configuration (config.ts)
│   │   ├── components\   # SignaturePad, ChatModal, DeliveryModal, ParcelCard, NewParcelModal, ProofModal
│   │   ├── types\        # TypeScript Interfaces
│   │   └── utils\        # Cross-platform Alert Helper
│   └── App.tsx           # หน้าจอหลัก พร้อมระบบสลับสิทธิ์ผู้ใช้ (Staff vs Recipient)
├── setup.bat             # ⚡ ดับเบิลคลิกครั้งแรกครั้งเดียว เพื่อติดตั้งแพ็กเกจ + สร้างฐานข้อมูล + Seed
├── start-server.bat      # ⚡ ดับเบิลคลิกเพื่อรัน Backend Server (Port 5000)
├── start-mobile.bat      # ⚡ ดับเบิลคลิกเพื่อรัน Mobile App (Expo)
├── ใบงาน_ตอนที่1_ร่างคำตอบ.md
└── README.md
```

---

## ⚡ วิธีติดตั้งและรันระบบ (How to Setup & Run)

### ขั้นที่ 1: ติดตั้งครั้งแรก (ทำแค่ครั้งเดียว)
ดับเบิลคลิกที่ไฟล์ **`C:\Hybrid-app\setup.bat`** แล้วรอจนขึ้นข้อความ `SETUP COMPLETED SUCCESSFULLY!`
*(สคริปต์จะติดตั้งแพ็กเกจทั้ง Server และ Mobile, สร้างฐานข้อมูล, Seed ข้อมูลตัวอย่าง, และแสดง IPv4 ของเครื่องให้ดู)*

### ขั้นที่ 2: รันฝั่งเซิร์ฟเวอร์ (Backend Server)
ดับเบิลคลิกที่ไฟล์ **`C:\Hybrid-app\start-server.bat`** (หรือพิมพ์คำสั่ง):
```bash
cd C:\Hybrid-app\server
npm run dev
```
* เซิร์ฟเวอร์จะทำงานที่ `http://localhost:5000`
* เปิดดู/แก้ไขข้อมูลในฐานข้อมูลผ่านหน้าเว็บ GUI ได้ด้วยคำสั่ง: `npx prisma studio`

### ขั้นที่ 3: รันฝั่งแอปมือถือ (Mobile App)
ดับเบิลคลิกที่ไฟล์ **`C:\Hybrid-app\start-mobile.bat`** (หรือพิมพ์คำสั่ง):
```bash
cd C:\Hybrid-app\mobile
npm run start
```
* **ทดสอบบนคอมพิวเตอร์ (แนะนำตอนนำเสนอเร็ว):** กดปุ่ม **`w`** ในหน้าต่าง CMD เพื่อเปิดรันบน Web Browser ได้ทันที
* **ทดสอบบนโทรศัพท์มือถือจริง:** เปิดแอป **Expo Go** บนโทรศัพท์ (iOS / Android) แล้วสแกน QR Code ที่แสดงใน Terminal *(เครื่องคอมและมือถือต้องต่อ Wi-Fi วงเดียวกัน และตรวจสอบ `SERVER_HOST` ใน `mobile\src\api\config.ts` ให้ตรงกับ IPv4 ของเครื่องคอม)*

---

## 🌟 ฟังก์ชันหลักที่พร้อมสาธิตให้อาจารย์ดู (Live Demo Guide)
1. **ระบบสลับสิทธิ์การใช้งาน (Dual-Role Switcher):**
   * กดที่ปุ่มสลับมุมมองมุมขวาบนเพื่อสลับระหว่าง **"เจ้าหน้าที่จัดส่ง (สมชาย)"** และ **"ผู้รับพัสดุ (อ.วิภาดา)"**
2. **หน้า Dashboard สรุปผลเรียลไทม์:**
   * สรุปตัวเลข 4 ช่อง: พัสดุทั้งหมด, รอนำจ่าย, กำลังนำส่ง, สำเร็จแล้ว
3. **การรับพัสดุเข้าคลัง (สแกนบาร์โค้ด):**
   * สิทธิ์ Staff กดปุ่ม **[+ รับพัสดุเข้า]** $\rightarrow$ กดสแกนกล้องจำลอง $\rightarrow$ เลือกปลายทางด่วน $\rightarrow$ บันทึกเข้าสู่ระบบ
4. **การเริ่มนำส่งพัสดุ:**
   * Staff กดปุ่ม **[เริ่มนำส่ง]** สถานะจะเปลี่ยนเป็นสีฟ้า (กำลังนำส่ง) ทันที
5. **ระบบแชทเรียลไทม์ประจำพัสดุ (Socket.io):**
   * กดปุ่ม **[แชท]** ที่การ์ดพัสดุ $\rightarrow$ มีปุ่มข้อความด่วน (Quick Replies) เช่น *"📌 ถึงหน้าห้องแล้วครับ"* ส่งแล้วเด้งสดทันที
6. **ระบบลงลายมือชื่อดิจิทัลสด (Digital Signature Pad):**
   * Staff กดปุ่ม **[เซ็นชื่อส่งมอบ]** $\rightarrow$ วาดลายเซ็นด้วยนิ้ว (บนมือถือ) หรือเมาส์ (บนเว็บ) $\rightarrow$ กดบันทึกลายเซ็น
   * สถานะจะเปลี่ยนเป็น **"ส่งมอบสำเร็จ (สีเขียว)"** ทันที
7. **ระบบตรวจสอบหลักฐาน (Proof of Delivery):**
   * กดปุ่ม **[ดูหลักฐาน]** จะแสดงรูปลายเซ็นสดดิจิทัล พร้อมเวลาส่งมอบที่ตรวจสอบได้
