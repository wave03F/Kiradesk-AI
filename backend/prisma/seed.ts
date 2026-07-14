import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const dept = await prisma.department.upsert({
    where: { name: 'IT Support' },
    update: {},
    create: { name: 'IT Support' },
  });

  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@kiradesk.local' },
    update: {},
    create: {
      email: 'admin@kiradesk.local',
      passwordHash,
      name: 'Admin',
      role: UserRole.ADMIN,
      departmentId: dept.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'agent@kiradesk.local' },
    update: {},
    create: {
      email: 'agent@kiradesk.local',
      passwordHash,
      name: 'Support Agent',
      role: UserRole.AGENT,
      departmentId: dept.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@kiradesk.local' },
    update: {},
    create: {
      email: 'user@kiradesk.local',
      passwordHash,
      name: 'End User',
      role: UserRole.USER,
      departmentId: dept.id,
    },
  });

  await prisma.knowledge.create({
    data: {
      title: 'How to fix a printer that shows Offline',
      category: 'Printer',
      tags: ['printer', 'offline', 'windows'],
      authorId: admin.id,
      content:
        'If your printer shows Offline in Windows: 1) Check the USB or network cable is connected. ' +
        '2) Open Settings > Printers, right click the printer and uncheck "Use Printer Offline". ' +
        '3) Restart the Print Spooler service. 4) Reinstall or update the printer driver. ' +
        '5) Make sure the printer is set as default.',
    },
  });

  console.log('Seed complete. Login: admin@kiradesk.local / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
