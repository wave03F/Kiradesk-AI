import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  log(data: { userId?: string; action: string; entity: string; entityId?: string; metadata?: any }) {
    return this.prisma.auditLog.create({ data });
  }

  list(filters: { entity?: string; limit?: number }) {
    return this.prisma.auditLog.findMany({
      where: filters.entity ? { entity: filters.entity } : undefined,
      orderBy: { createdAt: 'desc' },
      take: filters.limit || 100,
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  }
}
