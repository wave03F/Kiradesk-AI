import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { TicketStatus, UserRole } from '../../common/enums';

/**
 * Scans for tickets that have breached their SLA due date and escalates them:
 * flags the ticket, notifies the assignee (or all admins if unassigned).
 */
@Injectable()
export class TicketSlaService {
  private readonly logger = new Logger(TicketSlaService.name);

  constructor(
    private prisma: PrismaService,
    private notifications: NotificationService,
    private realtime: RealtimeGateway,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async escalateOverdue() {
    const now = new Date();
    const overdue = await this.prisma.ticket.findMany({
      where: {
        escalated: false,
        slaDueAt: { lt: now },
        status: { notIn: [TicketStatus.RESOLVED, TicketStatus.CLOSED] },
      },
      select: { id: true, code: true, title: true, assigneeId: true, slaDueAt: true },
    });

    if (overdue.length === 0) return;
    this.logger.warn(`Escalating ${overdue.length} overdue ticket(s)`);

    for (const ticket of overdue) {
      await this.prisma.ticket.update({
        where: { id: ticket.id },
        data: { escalated: true },
      });
      await this.prisma.ticketHistory.create({
        data: {
          ticketId: ticket.id,
          field: 'escalated',
          oldValue: 'false',
          newValue: 'true',
          changedBy: null,
        },
      });

      const title = `เกิน SLA: Ticket ${ticket.code}`;
      const body = `${ticket.title} - เกินกำหนดตอบกลับแล้ว`;

      if (ticket.assigneeId) {
        await this.notifications.create({
          userId: ticket.assigneeId,
          type: 'sla',
          title,
          body,
          link: `/tickets/${ticket.id}`,
          email: true,
        });
      } else {
        // No assignee: alert all admins so someone picks it up.
        const admins = await this.prisma.user.findMany({
          where: { role: UserRole.ADMIN, isActive: true },
          select: { id: true },
        });
        for (const admin of admins) {
          await this.notifications.create({
            userId: admin.id,
            type: 'sla',
            title,
            body,
            link: `/tickets/${ticket.id}`,
            email: true,
          });
        }
      }

      this.realtime.broadcast('ticket:escalated', { ticketId: ticket.id, code: ticket.code });
    }
  }
}
