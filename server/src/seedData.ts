import { prisma } from './db';

const SAMPLE_SIGNATURE_SVG_PATH =
  'M 42 95 L 55 58 L 62 92 L 78 65 L 88 90 L 110 78 L 135 84 L 168 72 L 195 82 L 235 76';

export async function seedDemoData(resetExisting = false): Promise<void> {
  if (!resetExisting) {
    const existingUsers = await prisma.user.count();
    if (existingUsers > 0) {
      console.log('✅ Existing data found in database; skipping auto-seed.');
      return;
    }
  } else {
    await prisma.message.deleteMany();
    await prisma.parcel.deleteMany();
    await prisma.user.deleteMany();
  }

  console.log('🌱 Seeding SwiftDrop demo data...');

  const staff = await prisma.user.create({
    data: {
      id: 'staff-demo-id',
      email: 'staff@swiftdrop.internal',
      name: 'สมชาย จัดส่งไว (เจ้าหน้าที่)',
      role: 'STAFF',
      department: 'ศูนย์กระจายพัสดุและประชาสัมพันธ์',
      phone: '081-234-5678',
    },
  });

  const recipient1 = await prisma.user.create({
    data: {
      id: 'recipient-demo-id',
      email: 'wipada@college.internal',
      name: 'อ.วิภาดา ศรีสุข',
      role: 'RECIPIENT',
      department: 'แผนกการบัญชี (ห้อง 402)',
      phone: '089-876-5432',
    },
  });

  const recipient2 = await prisma.user.create({
    data: {
      id: 'recipient-2-id',
      email: 'kriengkrai@college.internal',
      name: 'นายเกรียงไกร มั่นคง',
      role: 'RECIPIENT',
      department: 'แผนกช่างยนต์ (โรงฝึกงาน 1)',
      phone: '086-111-2233',
    },
  });

  await prisma.parcel.create({
    data: {
      trackingNo: 'SD-TH-882910',
      recipientName: recipient1.name,
      destination: recipient1.department,
      status: 'PENDING',
      recipientId: recipient1.id,
      staffId: staff.id,
    },
  });

  const parcel2 = await prisma.parcel.create({
    data: {
      trackingNo: 'SD-TH-994321',
      recipientName: recipient2.name,
      destination: recipient2.department,
      status: 'IN_TRANSIT',
      recipientId: recipient2.id,
      staffId: staff.id,
    },
  });

  await prisma.parcel.create({
    data: {
      trackingNo: 'SD-TH-771234',
      recipientName: 'ผอ. สมศักดิ์ เจริญดี',
      destination: 'ห้องผู้อำนวยการ (ชั้น 3 อาคารอำนวยการ)',
      status: 'DELIVERED',
      deliveryType: 'SIGNATURE',
      signaturePhoto: SAMPLE_SIGNATURE_SVG_PATH,
      deliveredAt: new Date(),
      staffId: staff.id,
    },
  });

  await prisma.message.create({
    data: {
      parcelId: parcel2.id,
      senderId: staff.id,
      senderRole: 'STAFF',
      text: 'สวัสดีครับอาจารย์ ตอนนี้ผมกำลังนำพัสดุไปส่งที่โรงฝึกงาน 1 ครับ',
    },
  });

  await prisma.message.create({
    data: {
      parcelId: parcel2.id,
      senderId: recipient2.id,
      senderRole: 'RECIPIENT',
      text: 'รับทราบครับ วางไว้ที่โต๊ะทำงานหน้าห้องเครื่องมือได้เลยครับ',
    },
  });

  console.log('🎉 Seeding completed successfully!');
}

export async function seedIfEmpty(): Promise<void> {
  await seedDemoData(false);
}
