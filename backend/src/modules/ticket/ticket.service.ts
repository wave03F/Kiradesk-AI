import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { AddCommentDto, CreateTicketDto, UpdateTicketDto } from './dto/ticket.dto';
import { TicketPriority, TicketStatus, UserRole } from '../../common/enums';

@Injectable()
export class TicketService {
  constructor(
    private prisma: PrismaService,
    private ai: AiService,
  ) {}

  private async nextCode(): Promise<string> {
    const count = await this.prisma.ticket.count();
    return `TKT-${String(count + 1).padStart(5, '0')}`;
  }

  async create(dto: CreateTicketDto, requesterId: string) {
    let category = 'General';
    let priority: TicketPriority = TicketPriority.MEDIUM;
    let aiSummary: string | undefined;
    let aiSuggestion: string | undefined;

    if (dto.autoClassify !== false) {
      const cls = await this.ai.classifyTicket(`${dto.title}\n${dto.description}`);
      category = cls.category;
      priority = cls.priority as TicketPriority;
      aiSummary = cls.summary;
      aiSuggestion = cls.suggestion;
    }

    const ticket = await this.prisma.ticket.create({
      data: {
        code: await this.nextCode(),
        title: dto.title,
        description: dto.description,
        category,
        priority,
        aiSummary,
        aiSuggestion,
        requesterId,
      },
      include: { requester: { select: { id: true, name: true, email: true } } },
    });

    await this.prisma.ticketHistory.create({
      data: { ticketId: ticket.id, field: 'created', newValue: ticket.status, changedBy: requesterId },
    });

    return ticket;
  }

  async list(user: { id: string; role: string }, filters: { status?: string; priority?: string; category?: string; mine?: string }) {
    const where: any = {};
    if (filters.status) where.status = filters.status;
    if (filters.priority) where.priority = filters.priority;
    if (filters.category) where.category = filters.category;

    // End users only see their own tickets
    if (user.role === UserRole.USER) where.requesterId = user.id;
    else if (filters.mine === 'true') where.assigneeId = user.id;

    return this.prisma.ticket.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        requester: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
        _count: { select: { comments: true } },
      },
    });
  }

  async get(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, name: true } } },
        },
        attachments: true,
        history: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  async update(id: string, dto: UpdateTicketDto, changedBy: string) {
    const current = await this.prisma.ticket.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Ticket not found');

    const data: any = { ...dto };
    if (dto.status === TicketStatus.RESOLVED && !current.resolvedAt) {
      data.resolvedAt = new Date();
    }

    const updated = await this.prisma.ticket.update({ where: { id }, data });

    // record history for changed fields
    for (const field of ['status', 'priority', 'category', 'assigneeId'] as const) {
      if (dto[field] !== undefined && (current as any)[field] !== dto[field]) {
        await this.prisma.ticketHistory.create({
          data: {
            ticketId: id,
            field,
            oldValue: String((current as any)[field] ?? ''),
            newValue: String(dto[field]),
            changedBy,
          },
        });
      }
    }
    return updated;
  }

  async addComment(ticketId: string, dto: AddCommentDto, authorId: string) {
    await this.get(ticketId);
    return this.prisma.comment.create({
      data: { ticketId, authorId, body: dto.body, isInternal: dto.isInternal ?? false },
      include: { author: { select: { id: true, name: true } } },
    });
  }

  /** Suggest an answer for a ticket using AI + knowledge base. */
  async aiSuggest(id: string) {
    const ticket = await this.get(id);
    const suggestion = await this.ai.ask(`${ticket.title}\n${ticket.description}`);
    return { suggestion };
  }
}
