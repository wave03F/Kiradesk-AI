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

  // Default canned responses (macros) for agents.
  await prisma.cannedResponse.createMany({
    skipDuplicates: true,
    data: [
      {
        title: 'ทักทาย / รับเรื่อง',
        shortcut: '/hello',
        category: 'General',
        body: 'สวัสดีครับ ทีม IT Support ได้รับเรื่องของคุณแล้ว กำลังตรวจสอบและจะรีบดำเนินการให้เร็วที่สุดครับ',
        createdById: admin.id,
      },
      {
        title: 'รีเซ็ตรหัสผ่าน',
        shortcut: '/reset',
        category: 'Account',
        body:
          'กรุณารีเซ็ตรหัสผ่านตามขั้นตอนนี้:\n1) ไปที่หน้า Login แล้วคลิก "ลืมรหัสผ่าน"\n' +
          '2) กรอกอีเมลบริษัทของคุณ\n3) เปิดลิงก์รีเซ็ตจากอีเมล แล้วตั้งรหัสใหม่\n' +
          'หากยังเข้าไม่ได้ แจ้งกลับได้เลยครับ',
      },
      {
        title: 'ขอข้อมูลเพิ่มเติม',
        shortcut: '/info',
        category: 'General',
        body:
          'เพื่อให้ช่วยได้ตรงจุด รบกวนขอข้อมูลเพิ่มเติมครับ:\n- อุปกรณ์/เครื่องที่ใช้งาน\n' +
          '- ข้อความ error ที่พบ (ถ้ามี แนบภาพหน้าจอได้)\n- ขั้นตอนที่ทำก่อนเกิดปัญหา',
      },
      {
        title: 'ปิดงาน (Resolved)',
        shortcut: '/resolved',
        category: 'General',
        body:
          'ปัญหาได้รับการแก้ไขแล้ว ทางเราจะปิด Ticket นี้ครับ หากพบปัญหาเดิมอีกหรือมีข้อสงสัยเพิ่มเติม ' +
          'สามารถเปิด Ticket ใหม่หรือแจ้งกลับได้ตลอดครับ ขอบคุณครับ',
      },
      {
        title: 'VPN เชื่อมต่อไม่ได้',
        shortcut: '/vpn',
        category: 'Network',
        body:
          'ลองแก้ปัญหา VPN เบื้องต้นดังนี้:\n1) ตรวจสอบว่าอินเทอร์เน็ตใช้งานได้ปกติ\n' +
          '2) ออกจากระบบ VPN แล้วเข้าใหม่\n3) รีสตาร์ตแอป VPN client\n' +
          '4) ตรวจสอบว่า username/password ถูกต้อง\nหากยังไม่ได้ แจ้งรหัส error กลับมาครับ',
      },
    ],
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
