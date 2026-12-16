import { prisma } from './db';
import { DEFAULT_DEMO_PIN, hashPin } from './utils/security';

const SAMPLE_SIGNATURE_SVG_PATH =
  'M 42 95 L 55 58 L 62 92 L 78 65 L 88 90 L 110 78 L 135 84 L 168 72 L 195 82 L 235 76';

interface DemoUserSeed {
  id: string;
  email: string;
  name: string;
  role: 'STAFF' | 'RECIPIENT';
  department: string;
  phone: string;
}

async function upsertDemoUser(input: DemoUserSeed) {
  const existing = await prisma.user.findUnique({
    where: { id: input.id },
    select: { pinHash: true },
  });

  return prisma.user.upsert({
    where: { id: input.id },
    update: {
      email: input.email,
      name: input.name,
      role: input.role,
      department: input.department,
      phone: input.phone,
      // Preserves user-updated PIN if already set
      pinHash: existing?.pinHash || hashPin(DEFAULT_DEMO_PIN),
    },
    create: {
      ...input,
      pinHash: hashPin(DEFAULT_DEMO_PIN),
    },
  });
}

export async function ensureDemoData(): Promise<void> {
  console.log('🌱 Ensuring SwiftDrop demo accounts & sample parcels...');

  // 1. เจ้าหน้าที่จัดส่ง 2 คน (Staff Couriers)
  const staff1 = await upsertDemoUser({
    id: 'staff-demo-id',
    email: 'staff@swiftdrop.internal',
    name: 'สมชาย จัดส่งไว',
    role: 'STAFF',
    department: 'ศูนย์กระจายพัสดุ อาคาร 1',
    phone: '081-234-5678',
  });

  const staff2 = await upsertDemoUser({
    id: 'staff-2-id',
    email: 'staff2@swiftdrop.internal',
    name: 'วีระ ส่งด่วน',
    role: 'STAFF',
    department: 'ศูนย์กระจายพัสดุ อาคาร 2',
    phone: '082-345-6789',
  });

  // 2. ลูกค้า / ผู้รับพัสดุ 2 คน (Customers / Recipients)
  const recipient1 = await upsertDemoUser({
    id: 'recipient-demo-id',
    email: 'wipada@college.internal',
    name: 'อ.วิภาดา ศรีสุข',
    role: 'RECIPIENT',
    department: 'แผนกการบัญชี (ห้อง 402)',
    phone: '089-876-5432',
  });

  const recipient2 = await upsertDemoUser({
    id: 'recipient-2-id',
    email: 'kriengkrai@college.internal',
    name: 'นายเกรียงไกร มั่นคง',
    role: 'RECIPIENT',
    department: 'แผนกช่างยนต์ (โรงฝึกงาน 1)',
    phone: '086-111-2233',
  });

  // 3. พัสดุตัวอย่างสำหรับลูกค้าทั้ง 2 คน (ไม่ลบของเดิมที่มีอยู่)
  const p882910 = await prisma.parcel.findUnique({
    where: { trackingNo: 'SD-TH-882910' },
  });
  if (!p882910) {
    await prisma.parcel.create({
      data: {
        trackingNo: 'SD-TH-882910',
        recipientName: recipient1.name,
        destination: recipient1.department,
        status: 'PENDING',
        priority: 'URGENT',
        note: 'เอกสารเบิกงบประมาณด่วน',
        recipientId: recipient1.id,
        staffId: null,
      },
    });
  } else {
    await prisma.parcel.update({
      where: { id: p882910.id },
      data: {
        ...(p882910.status === 'PENDING' ? { staffId: null } : {}),
        recipientId: p882910.recipientId || recipient1.id,
        priority: p882910.priority === 'NORMAL' ? 'URGENT' : p882910.priority,
        note: p882910.note || 'เอกสารเบิกงบประมาณด่วน',
      },
    });
  }

  const p882955 = await prisma.parcel.findUnique({
    where: { trackingNo: 'SD-TH-882955' },
  });
  if (!p882955) {
    const now = new Date();
    const pickedUp = new Date(now.getTime() - 25 * 60 * 1000);
    await prisma.parcel.create({
      data: {
        trackingNo: 'SD-TH-882955',
        recipientName: recipient1.name,
        destination: recipient1.department,
        status: 'DELIVERED',
        priority: 'NORMAL',
        deliveryType: 'SIGNATURE',
        signaturePhoto: SAMPLE_SIGNATURE_SVG_PATH,
        pickedUpAt: pickedUp,
        deliveredAt: now,
        rating: 5,
        feedback: 'จัดส่งรวดเร็ว สุภาพมากค่ะ',
        ratedAt: now,
        recipientId: recipient1.id,
        staffId: staff2.id,
      },
    });
  } else if (p882955.status === 'DELIVERED' && p882955.rating === null) {
    await prisma.parcel.update({
      where: { id: p882955.id },
      data: {
        pickedUpAt: p882955.pickedUpAt || p882955.createdAt,
        rating: 5,
        feedback: p882955.feedback || 'จัดส่งรวดเร็ว สุภาพมากค่ะ',
        ratedAt: p882955.ratedAt || new Date(),
      },
    });
  }

  let p994321 = await prisma.parcel.findUnique({
    where: { trackingNo: 'SD-TH-994321' },
  });
  if (!p994321) {
    p994321 = await prisma.parcel.create({
      data: {
        trackingNo: 'SD-TH-994321',
        recipientName: recipient2.name,
        destination: recipient2.department,
        status: 'IN_TRANSIT',
        priority: 'FRAGILE',
        note: 'อะไหล่เครื่องมือวัด ระวังแตก',
        pickedUpAt: new Date(),
        recipientId: recipient2.id,
        staffId: staff1.id,
      },
    });
  } else {
    p994321 = await prisma.parcel.update({
      where: { id: p994321.id },
      data: {
        priority: p994321.priority === 'NORMAL' ? 'FRAGILE' : p994321.priority,
        note: p994321.note || 'อะไหล่เครื่องมือวัด ระวังแตก',
        pickedUpAt: p994321.pickedUpAt || p994321.updatedAt,
      },
    });
  }

  const msgCount = await prisma.message.count({
    where: { parcelId: p994321.id },
  });
  if (msgCount === 0) {
    await prisma.message.createMany({
      data: [
        {
          parcelId: p994321.id,
          senderId: staff1.id,
          senderRole: 'STAFF',
          text: 'สวัสดีครับอาจารย์ ตอนนี้ผมกำลังนำพัสดุไปส่งที่โรงฝึกงาน 1 ครับ',
        },
        {
          parcelId: p994321.id,
          senderId: recipient2.id,
          senderRole: 'RECIPIENT',
          text: 'รับทราบครับ วางไว้ที่โต๊ะทำงานหน้าห้องเครื่องมือได้เลยครับ',
        },
      ],
    });
  }

  const p994388 = await prisma.parcel.findUnique({
    where: { trackingNo: 'SD-TH-994388' },
  });
  if (!p994388) {
    await prisma.parcel.create({
      data: {
        trackingNo: 'SD-TH-994388',
        recipientName: recipient2.name,
        destination: recipient2.department,
        status: 'PENDING',
        priority: 'NORMAL',
        recipientId: recipient2.id,
        staffId: null,
      },
    });
  }

  console.log('🎉 SwiftDrop demo data ready (2 Staff + 2 Customers + Sample Parcels)!');
}

export async function seedDemoData(resetExisting = false): Promise<void> {
  if (resetExisting) {
    await prisma.message.deleteMany();
    await prisma.parcel.deleteMany();
    await prisma.user.deleteMany();
  }
  await ensureDemoData();
}

export async function seedIfEmpty(): Promise<void> {
  await ensureDemoData();
}
