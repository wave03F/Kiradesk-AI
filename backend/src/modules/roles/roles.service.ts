import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { UserRole } from '../../common/enums';

export interface RoleDefinition {
  key: UserRole;
  label: string;
  description: string;
  permissions: string[];
}

const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    key: UserRole.ADMIN,
    label: 'Administrator',
    description: 'จัดการระบบทั้งหมด ผู้ใช้ สิทธิ์ ฐานความรู้ และการตั้งค่า',
    permissions: ['*'],
  },
  {
    key: UserRole.AGENT,
    label: 'Support Agent',
    description: 'รับและจัดการ Ticket ดูแลฐานความรู้ ตอบคำถามผู้ใช้',
    permissions: ['ticket:*', 'knowledge:write', 'chat:use', 'user:read'],
  },
  {
    key: UserRole.USER,
    label: 'End User',
    description: 'สร้าง Ticket แชทกับ AI และค้นหาฐานความรู้',
    permissions: ['ticket:create', 'ticket:read:own', 'chat:use', 'knowledge:read'],
  },
];

@Injectable()
export class RolesService {
  constructor(private prisma: PrismaService) {}

  list(): RoleDefinition[] {
    return ROLE_DEFINITIONS;
  }

  async distribution() {
    const grouped = await this.prisma.user.groupBy({
      by: ['role'],
      _count: { role: true },
    });
    return grouped.map((g) => ({ role: g.role, count: g._count.role }));
  }
}
