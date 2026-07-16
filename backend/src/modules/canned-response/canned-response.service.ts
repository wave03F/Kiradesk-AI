import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  CreateCannedResponseDto,
  UpdateCannedResponseDto,
} from './dto/canned-response.dto';

@Injectable()
export class CannedResponseService {
  constructor(private prisma: PrismaService) {}

  list(params: { search?: string; category?: string }) {
    const { search, category } = params;
    return this.prisma.cannedResponse.findMany({
      where: {
        AND: [
          category ? { category } : {},
          search
            ? {
                OR: [
                  { title: { contains: search, mode: 'insensitive' } },
                  { body: { contains: search, mode: 'insensitive' } },
                  { shortcut: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {},
        ],
      },
      orderBy: { title: 'asc' },
      include: { createdBy: { select: { id: true, name: true } } },
    });
  }

  async get(id: string) {
    const item = await this.prisma.cannedResponse.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Canned response not found');
    return item;
  }

  create(dto: CreateCannedResponseDto, createdById?: string) {
    return this.prisma.cannedResponse.create({
      data: {
        title: dto.title,
        body: dto.body,
        category: dto.category || 'General',
        shortcut: dto.shortcut || null,
        createdById,
      },
    });
  }

  async update(id: string, dto: UpdateCannedResponseDto) {
    await this.get(id);
    return this.prisma.cannedResponse.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.get(id);
    await this.prisma.cannedResponse.delete({ where: { id } });
    return { deleted: true };
  }
}
