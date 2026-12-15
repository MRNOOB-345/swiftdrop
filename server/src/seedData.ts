import { prisma } from './db';

const SAMPLE_SIGNATURE_SVG_PATH =
  'M 42 95 L 55 58 L 62 92 L 78 65 L 88 90 L 110 78 L 135 84 L 168 72 L 195 82 L 235 76';

export async function ensureDemoData(): Promise<void> {
  console.log('🌱 Ensuring SwiftDrop demo accounts & sample parcels...');

  // 1. เจ้าหน้าที่จัดส่ง 2 คน (Staff Couriers)
  const staff1 = await prisma.user.upsert({
    where: { id: 'staff-demo-id' },
    update: {
      email: 'staff@swiftdrop.internal',
      name: 'สมชาย จัดส่งไว',
      role: 'STAFF',
      department: 'ศูนย์กระจายพัสดุ อาคาร 1',
      phone: '081-234-5678',
    },
    create: {
      id: 'staff-demo-id',
      email: 'staff@swiftdrop.internal',
      name: 'สมชาย จัดส่งไว',
      role: 'STAFF',
      department: 'ศูนย์กระจายพัสดุ อาคาร 1',
      phone: '081-234-5678',
    },
  });

  const staff2 = await prisma.user.upsert({
    where: { id: 'staff-2-id' },
    update: {
      email: 'staff2@swiftdrop.internal',
      name: 'วีระ ส่งด่วน',
      role: 'STAFF',
      department: 'ศูนย์กระจายพัสดุ อาคาร 2',
      phone: '082-345-6789',
    },
    create: {
      id: 'staff-2-id',
      email: 'staff2@swiftdrop.internal',
      name: 'วีระ ส่งด่วน',
      role: 'STAFF',
      department: 'ศูนย์กระจายพัสดุ อาคาร 2',
      phone: '082-345-6789',
    },
  });

  // 2. ลูกค้า / ผู้รับพัสดุ 2 คน (Customers / Recipients)
  const recipient1 = await prisma.user.upsert({
    where: { id: 'recipient-demo-id' },
    update: {
      email: 'wipada@college.internal',
      name: 'อ.วิภาดา ศรีสุข',
      role: 'RECIPIENT',
      department: 'แผนกการบัญชี (ห้อง 402)',
      phone: '089-876-5432',
    },
    create: {
      id: 'recipient-demo-id',
      email: 'wipada@college.internal',
      name: 'อ.วิภาดา ศรีสุข',
      role: 'RECIPIENT',
      department: 'แผนกการบัญชี (ห้อง 402)',
      phone: '089-876-5432',
    },
  });

  const recipient2 = await prisma.user.upsert({
    where: { id: 'recipient-2-id' },
    update: {
      email: 'kriengkrai@college.internal',
      name: 'นายเกรียงไกร มั่นคง',
      role: 'RECIPIENT',
      department: 'แผนกช่างยนต์ (โรงฝึกงาน 1)',
      phone: '086-111-2233',
    },
    create: {
      id: 'recipient-2-id',
      email: 'kriengkrai@college.internal',
      name: 'นายเกรียงไกร มั่นคง',
      role: 'RECIPIENT',
      department: 'แผนกช่างยนต์ (โรงฝึกงาน 1)',
      phone: '086-111-2233',
    },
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
        recipientId: recipient1.id,
        staffId: null,
      },
    });
  } else if (p882910.status === 'PENDING' && (p882910.staffId !== null || !p882910.recipientId)) {
    await prisma.parcel.update({
      where: { id: p882910.id },
      data: {
        staffId: null,
        recipientId: p882910.recipientId || recipient1.id,
      },
    });
  }

  const p882955 = await prisma.parcel.findUnique({
    where: { trackingNo: 'SD-TH-882955' },
  });
  if (!p882955) {
    await prisma.parcel.create({
      data: {
        trackingNo: 'SD-TH-882955',
        recipientName: recipient1.name,
        destination: recipient1.department,
        status: 'DELIVERED',
        deliveryType: 'SIGNATURE',
        signaturePhoto: SAMPLE_SIGNATURE_SVG_PATH,
        deliveredAt: new Date(),
        recipientId: recipient1.id,
        staffId: staff2.id,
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
        recipientId: recipient2.id,
        staffId: staff1.id,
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
