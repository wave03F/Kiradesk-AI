import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { NotificationService } from '../notification/notification.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AddCommentDto, CreateTicketDto, CsatDto, UpdateTicketDto } from './dto/ticket.dto';
import { TicketPriority, TicketStatus, UserRole } from '../../common/enums';

export interface SimilarTicket {
  id: string;
  code: string;
  title: string;
  status: string;
  category: string;
  similarity: number;
}

@Injectable()
export class TicketService {
  private readonly logger = new Logger(TicketService.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private config: ConfigService,
    private notifications: NotificationService,
    private realtime: RealtimeGateway,
  ) {}

  private async nextCode(): Promise<string> {
    const count = await this.prisma.ticket.count();
    return `TKT-${String(count + 1).padStart(5, '0')}`;
  }

  /** Compute the SLA due date from priority using configured response targets. */
  private slaDueFrom(priority: TicketPriority, from = new Date()): Date {
    const hoursMap = this.config.get<Record<string, number>>('sla.hours') || {};
    const hours = hoursMap[priority] ?? 24;
    return new Date(from.getTime() + hours * 60 * 60 * 1000);
  }

  private toVectorLiteral(vec: number[]): string {
    return `[${vec.join(',')}]`;
  }

  /** Embed a ticket's text and store it for similarity search (best-effort). */
  private async indexTicket(ticketId: string, text: string): Promise<void> {
    try {
      const [vector] = await this.ai.embed([text]);
      if (!vector?.length) return;
      await this.prisma.$executeRawUnsafe(
        `UPDATE "Ticket" SET embedding = $1::vector WHERE id = $2`,
        this.toVectorLiteral(vector),
        ticketId,
      );
    } catch (err) {
      this.logger.warn(`Failed to index ticket ${ticketId}: ${(err as Error).message}`);
    }
  }

  /** Pick the least-loaded active agent, optionally within a department. */
  private async pickAssignee(departmentId?: string | null): Promise<string | null> {
    if (!this.config.get<boolean>('ticket.autoAssign')) return null;

    const agents = await this.prisma.user.findMany({
      where: {
        isActive: true,
        role: { in: [UserRole.AGENT, UserRole.ADMIN] },
        ...(departmentId ? { departmentId } : {}),
      },
      select: { id: true },
    });
    if (agents.length === 0) return null;

    // Count each agent's active (not resolved/closed) tickets.
    const loads = await this.prisma.ticket.groupBy({
      by: ['assigneeId'],
      where: {
        assigneeId: { in: agents.map((a) => a.id) },
        status: { notIn: [TicketStatus.RESOLVED, TicketStatus.CLOSED] },
      },
      _count: { assigneeId: true },
    });
    const loadMap = new Map<string, number>();
    for (const l of loads) if (l.assigneeId) loadMap.set(l.assigneeId, l._count.assigneeId);

    // Fewest open tickets wins; ties broken by original order.
    agents.sort((a, b) => (loadMap.get(a.id) ?? 0) - (loadMap.get(b.id) ?? 0));
    return agents[0].id;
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

    const assigneeId = await this.pickAssignee();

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
        assigneeId,
        conversationId: dto.conversationId,
        slaDueAt: this.slaDueFrom(priority),
      },
      include: { requester: { select: { id: true, name: true, email: true } } },
    });

    await this.prisma.ticketHistory.create({
      data: { ticketId: ticket.id, field: 'created', newValue: ticket.status, changedBy: requesterId },
    });

    // Index for duplicate detection (best-effort, does not block response).
    void this.indexTicket(ticket.id, `${dto.title}\n${dto.description}`);

    // Notify the auto-assigned agent.
    if (assigneeId && assigneeId !== requesterId) {
      await this.notifications.create({
        userId: assigneeId,
        type: 'ticket',
        title: `ได้รับมอบหมาย Ticket ${ticket.code}`,
        body: ticket.title,
        link: `/tickets/${ticket.id}`,
        email: true,
      });
    }

    return ticket;
  }

  async list(
    user: { id: string; role: string },
    filters: { status?: string; priority?: string; category?: string; mine?: string },
  ) {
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
    // First staff action counts as the first response for SLA purposes.
    if (!current.firstResponseAt && dto.status && dto.status !== TicketStatus.OPEN) {
      data.firstResponseAt = new Date();
    }
    // Re-evaluate SLA target when priority changes on an unresolved ticket.
    if (dto.priority && dto.priority !== current.priority && !current.resolvedAt) {
      data.slaDueAt = this.slaDueFrom(dto.priority, current.createdAt);
      data.escalated = false;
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

    // ---- notifications ----
    // New assignee gets notified.
    if (dto.assigneeId && dto.assigneeId !== current.assigneeId && dto.assigneeId !== changedBy) {
      await this.notifications.create({
        userId: dto.assigneeId,
        type: 'ticket',
        title: `ได้รับมอบหมาย Ticket ${current.code}`,
        body: current.title,
        link: `/tickets/${id}`,
        email: true,
      });
    }
    // Status change notifies the requester (unless they made the change).
    if (dto.status && dto.status !== current.status && current.requesterId !== changedBy) {
      await this.notifications.create({
        userId: current.requesterId,
        type: 'ticket',
        title: `Ticket ${current.code} เปลี่ยนสถานะเป็น ${dto.status}`,
        body: current.title,
        link: `/tickets/${id}`,
        email: dto.status === TicketStatus.RESOLVED || dto.status === TicketStatus.CLOSED,
      });
    }

    this.emitTicketUpdated(updated);
    return updated;
  }

  async addComment(ticketId: string, dto: AddCommentDto, authorId: string) {
    const ticket = await this.get(ticketId);
    const author = await this.prisma.user.findUnique({
      where: { id: authorId },
      select: { role: true, name: true },
    });
    const isStaff = author?.role === UserRole.ADMIN || author?.role === UserRole.AGENT;

    const comment = await this.prisma.comment.create({
      data: { ticketId, authorId, body: dto.body, isInternal: dto.isInternal ?? false },
      include: { author: { select: { id: true, name: true } } },
    });

    // First staff reply satisfies the first-response SLA.
    if (isStaff && !ticket.firstResponseAt) {
      await this.prisma.ticket.update({
        where: { id: ticketId },
        data: { firstResponseAt: new Date() },
      });
    }

    // Notify the counterpart (skip internal notes to end users).
    if (!comment.isInternal) {
      const recipients = new Set<string>();
      if (authorId === ticket.requesterId) {
        if (ticket.assigneeId) recipients.add(ticket.assigneeId);
      } else {
        recipients.add(ticket.requesterId);
      }
      recipients.delete(authorId);
      for (const userId of recipients) {
        await this.notifications.create({
          userId,
          type: 'comment',
          title: `ความคิดเห็นใหม่ใน Ticket ${ticket.code}`,
          body: `${author?.name ?? 'ผู้ใช้'}: ${dto.body.slice(0, 100)}`,
          link: `/tickets/${ticketId}`,
        });
      }
    }

    this.realtime.emitToUser(ticket.requesterId, 'ticket:comment', { ticketId, comment });
    if (ticket.assigneeId) {
      this.realtime.emitToUser(ticket.assigneeId, 'ticket:comment', { ticketId, comment });
    }

    return comment;
  }

  /** Record a customer satisfaction rating (requester only, resolved tickets). */
  async submitCsat(id: string, dto: CsatDto, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    if (ticket.requesterId !== userId) {
      throw new BadRequestException('เฉพาะผู้แจ้งเท่านั้นที่ให้คะแนนได้');
    }
    if (ticket.status !== TicketStatus.RESOLVED && ticket.status !== TicketStatus.CLOSED) {
      throw new BadRequestException('ให้คะแนนได้เมื่อ Ticket ถูกแก้ไขแล้วเท่านั้น');
    }

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { csatRating: dto.rating, csatComment: dto.comment },
    });

    if (ticket.assigneeId) {
      await this.notifications.create({
        userId: ticket.assigneeId,
        type: 'csat',
        title: `ได้รับคะแนน ${dto.rating}/5 จาก Ticket ${ticket.code}`,
        body: dto.comment || undefined,
        link: `/tickets/${id}`,
      });
    }
    return { rating: updated.csatRating, comment: updated.csatComment };
  }

  /** Find tickets similar to a given one (for duplicate detection). */
  async similar(id: string, limit = 5): Promise<SimilarTicket[]> {
    const rows = await this.prisma.$queryRawUnsafe<SimilarTicket[]>(
      `SELECT t.id, t.code, t.title, t.status::text as status, t.category,
              1 - (t.embedding <=> (SELECT embedding FROM "Ticket" WHERE id = $1)) as similarity
       FROM "Ticket" t
       WHERE t.embedding IS NOT NULL
         AND t.id <> $1
         AND (SELECT embedding FROM "Ticket" WHERE id = $1) IS NOT NULL
       ORDER BY t.embedding <=> (SELECT embedding FROM "Ticket" WHERE id = $1)
       LIMIT $2`,
      id,
      limit,
    );
    const threshold = this.config.get<number>('ticket.duplicateThreshold') ?? 0.82;
    return rows.filter((r) => Number(r.similarity) >= threshold * 0.6);
  }

  /** Check for likely duplicates before a ticket is created, from raw text. */
  async checkDuplicates(text: string, limit = 5): Promise<SimilarTicket[]> {
    let vector: number[];
    try {
      [vector] = await this.ai.embed([text]);
    } catch {
      return [];
    }
    if (!vector?.length) return [];
    const rows = await this.prisma.$queryRawUnsafe<SimilarTicket[]>(
      `SELECT t.id, t.code, t.title, t.status::text as status, t.category,
              1 - (t.embedding <=> $1::vector) as similarity
       FROM "Ticket" t
       WHERE t.embedding IS NOT NULL
       ORDER BY t.embedding <=> $1::vector
       LIMIT $2`,
      this.toVectorLiteral(vector),
      limit,
    );
    const threshold = this.config.get<number>('ticket.duplicateThreshold') ?? 0.82;
    return rows.filter((r) => Number(r.similarity) >= threshold);
  }

  /** Suggest an answer for a ticket using AI + knowledge base. */
  async aiSuggest(id: string) {
    const ticket = await this.get(id);
    const suggestion = await this.ai.ask(`${ticket.title}\n${ticket.description}`);
    return { suggestion };
  }

  private emitTicketUpdated(ticket: { id: string; requesterId: string; assigneeId?: string | null }) {
    const payload = { ticketId: ticket.id };
    this.realtime.emitToUser(ticket.requesterId, 'ticket:updated', payload);
    if (ticket.assigneeId) this.realtime.emitToUser(ticket.assigneeId, 'ticket:updated', payload);
  }
}
