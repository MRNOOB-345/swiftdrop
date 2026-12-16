# SwiftDrop: ระบบบริหารจัดการการรับ-ส่งพัสดุและเอกสารภายใน พร้อมลายเซ็นดิจิทัล
**วิชา:** 31901-2013 การพัฒนาไฮบริดแอปพลิเคชัน | ระดับ ปวส. (ระบบทวิภาคี)

---

## 🌐 ลิงก์ใช้งานจริงบน Cloud (ออนไลน์ทุกที่)
* **Web App (เปิดได้ทั้งคอมและมือถือ):** https://swiftdrop-web.onrender.com
* **Backend API & Socket.io Server:** https://swiftdrop-235j.onrender.com
* **ฐานข้อมูล Cloud:** Neon PostgreSQL (`damp-dream-12269948`)
* **Source Code Repository:** https://github.com/MRNOOB-345/swiftdrop

---

## 📱 โครงสร้างโปรเจกต์ (Project Structure)
```text
C:\Term4\Hybrid-app\
├── server\                          # Backend API & Socket.io Server (Node.js + Prisma + TypeScript)
│   ├── prisma\schema.prisma         # PostgreSQL Schema (User + pinHash, Parcel + priority/rating, Message)
│   ├── src\utils\security.ts        # SHA-256 PIN Hashing & Public User Sanitization
│   ├── src\routes\                  # users, parcels (Full CRUD + Analytics + Rating), messages, upload
│   ├── src\seedData.ts              # Non-destructive Demo Seeder (2 Staff + 2 Recipients + 4 Parcels)
│   └── src\index.ts                 # Express + Socket.io Real-time Engine
├── mobile\                          # Hybrid Mobile & Web App (React Native Expo SDK 58 + TypeScript)
│   ├── app.json                     # Expo Config + Camera/ImagePicker Permissions + EAS Project ID
│   ├── eas.json                     # EAS Cloud Build Profile (.apk)
│   ├── src\api\config.ts            # เชื่อมต่อ Render Cloud API
│   ├── src\utils\                   # alert.ts, camera.ts (JPEG Compress), exportCsv.ts (UTF-8 BOM CSV)
│   ├── src\components\              # LoginScreen, BarcodeScannerModal, NewParcelModal, DeliveryModal,
│   │                                # SignaturePad, ChatModal, ProofModal, AnalyticsTab, ProfileTab
│   └── App.tsx                      # แถบเมนู 3 แท็บ (พัสดุ | สถิติ & รายงาน | โปรไฟล์)
├── setup.bat                        # ติดตั้งแพ็กเกจทั้งหมด (ทำครั้งแรกครั้งเดียว)
├── push-github.bat                  # ติดตั้งแพ็กเกจกล้อง (ถ้ายังไม่มี) + Push ขึ้น GitHub & Render
├── build-apk.bat                    # สั่ง Build ไฟล์ติดตั้ง Android (.apk) บน Expo EAS Cloud
├── start-server.bat                 # รัน Backend แบบ Local (Port 5000)
├── start-mobile.bat                 # รัน Mobile App แบบ Local (Expo)
├── ใบงาน_ตอนที่1_ร่างคำตอบ.md
├── ใบงาน_ตอนที่2_ถึง_ตอนที่5_ร่างคำตอบ.md
├── ใบงาน_ตอนที่6_ถึง_ตอนที่8_ร่างคำตอบ.md
└── README.md
```

---

## 👥 บัญชีทดสอบระบบ (รหัส PIN เริ่มต้น: `1234` ทุกบัญชี)

| บทบาท | ชื่อผู้ใช้ | อีเมล | แผนก/ห้อง |
|---|---|---|---|
| **เจ้าหน้าที่ 1 (`STAFF`)** | สมชาย จัดส่งไว | `staff@swiftdrop.internal` | ศูนย์กระจายพัสดุ อาคาร 1 |
| **เจ้าหน้าที่ 2 (`STAFF`)** | วีระ ส่งด่วน | `staff2@swiftdrop.internal` | ศูนย์กระจายพัสดุ อาคาร 2 |
| **ลูกค้า 1 (`RECIPIENT`)** | อ.วิภาดา ศรีสุข | `wipada@college.internal` | แผนกการบัญชี (ห้อง 402) |
| **ลูกค้า 2 (`RECIPIENT`)** | นายเกรียงไกร มั่นคง | `kriengkrai@college.internal` | แผนกช่างยนต์ (โรงฝึกงาน 1) |

*(สามารถสมัครบัญชีใหม่เพิ่ม หรือเปลี่ยนรหัส PIN 4 หลักได้ที่แท็บ **โปรไฟล์**)*

---

## 🌟 ฟีเจอร์เด่นครบชุด (Package A + B)
1. **ระบบ Login ด้วย Email + PIN 4 หลัก & สมัครสมาชิกใหม่:** แยกสิทธิ์เจ้าหน้าที่ (`STAFF`) กับลูกค้า (`RECIPIENT`) ชัดเจน พร้อมปุ่ม Quick Demo Login สำหรับสาธิตไว
2. **สแกนบาร์โค้ด/QR และถ่ายรูปจริง (Real Hardware):**
   * เปิดกล้องมือถือ/เว็บสแกนรหัสพัสดุ (`expo-camera` / `BarcodeDetector`) พร้อมปุ่มสุ่มเลขทดสอบ
   * ถ่ายรูปกล่องพัสดุตอนรับเข้า และถ่ายรูปจุดวางของจริง (`expo-image-picker` / Web File Capture) ย่อขนาดเก็บใน PostgreSQL
3. **CRUD พัสดุครบวงจร + กองกลาง + ล็อกงาน:** สร้าง แก้ไข ลบพัสดุ (เฉพาะสถานะ `PENDING`), เลือกระดับความด่วน (`ทั่วไป`, `ด่วนมาก`, `แตกหักง่าย`), กดรับงานแล้วล็อกสิทธิ์คนส่ง (`409` / `403` guard)
4. **ลงลายมือชื่อดิจิทัลสด (Digital Signature Pad):** เซ็นชื่อด้วยนิ้วหรือเมาส์ พร้อมแสดงลายเซ็นเวกเตอร์คมชัดในหน้ารายละเอียด
5. **แชทเรียลไทม์ประจำพัสดุ (Socket.io):** แชทสด 2 ฝั่งพร้อมปุ่ม Quick Replies
6. **Tracking Timeline + ให้คะแนน 1–5 ดาว:** ดูประวัติ 3 ขั้นตอนพร้อมเวลา และลูกค้าให้คะแนนดาว+รีวิวหลังได้รับของ
7. **แถบเมนู 3 แท็บ + Export Excel (CSV):** แยกหน้า `พัสดุ`, `สถิติ & รายงาน` (Leaderboard + Export CSV) และ `โปรไฟล์` (เปลี่ยน PIN + ออกจากระบบ)

---

## 🚀 วิธีอัปเดตขึ้น Cloud และ Build APK รอบใหม่
1. ดับเบิลคลิก **[push-github.bat](file:///C:/Term4/Hybrid-app/push-github.bat)** (จะลง `expo-camera` + `expo-image-picker` และ Push ขึ้น GitHub อัตโนมัติ $\rightarrow$ Render อัปเดตทั้ง Backend & Web ให้ใน ~2–3 นาที)
2. ดับเบิลคลิก **[build-apk.bat](file:///C:/Term4/Hybrid-app/build-apk.bat)** เพื่อสร้างไฟล์ `.apk` เวอร์ชันใหม่ลงมือถือ Android ครับ!
