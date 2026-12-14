import { prisma } from './db';
import { seedDemoData } from './seedData';

seedDemoData(true)
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
