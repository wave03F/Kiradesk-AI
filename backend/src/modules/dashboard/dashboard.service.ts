import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TicketStatus } from '../../common/enums';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async overview() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [ticketsToday, openTickets, resolvedTickets, totalKnowledge, totalUsers, resolvedList] =
      await Promise.all([
        this.prisma.ticket.count({ where: { createdAt: { gte: startOfDay } } }),
        this.prisma.ticket.count({ where: { status: { in: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.PENDING] } } }),
        this.prisma.ticket.count({ where: { status: TicketStatus.RESOLVED } }),
        this.prisma.knowledge.count(),
        this.prisma.user.count(),
        this.prisma.ticket.findMany({
          where: { resolvedAt: { not: null } },
          select: { createdAt: true, resolvedAt: true },
          take: 200,
          orderBy: { resolvedAt: 'desc' },
        }),
      ]);

    // avg resolve time (hours)
    let avgResolveHours = 0;
    if (resolvedList.length) {
      const totalMs = resolvedList.reduce(
        (sum, t) => sum + (t.resolvedAt!.getTime() - t.createdAt.getTime()),
        0,
      );
      avgResolveHours = Number((totalMs / resolvedList.length / 3_600_000).toFixed(1));
    }

    // AI accuracy from chat feedback (thumbs up/down)
    const feedbacks = await this.prisma.feedback.groupBy({
      by: ['rating'],
      _count: { rating: true },
    });
    const up = feedbacks.find((f) => f.rating === 1)?._count.rating || 0;
    const down = feedbacks.find((f) => f.rating === -1)?._count.rating || 0;
    const aiAccuracy = up + down > 0 ? Number(((up / (up + down)) * 100).toFixed(0)) : null;

    // User satisfaction from ticket CSAT ratings (1-5 -> percentage).
    const csat = await this.prisma.ticket.aggregate({
      _avg: { csatRating: true },
      _count: { csatRating: true },
      where: { csatRating: { not: null } },
    });
    const userSatisfaction =
      csat._count.csatRating > 0 && csat._avg.csatRating
        ? Number(((csat._avg.csatRating / 5) * 100).toFixed(0))
        : null;

    return {
      ticketsToday,
      openTickets,
      resolvedTickets,
      avgResolveHours,
      totalKnowledge,
      totalUsers,
      aiAccuracy,
      userSatisfaction,
    };
  }

  async topCategories() {
    const grouped = await this.prisma.ticket.groupBy({
      by: ['category'],
      _count: { category: true },
      orderBy: { _count: { category: 'desc' } },
      take: 6,
    });
    return grouped.map((g) => ({ category: g.category, count: g._count.category }));
  }

  async topProblems() {
    // Uses recent tickets grouped by title-ish category as a proxy for "top problems"
    const grouped = await this.prisma.ticket.groupBy({
      by: ['category', 'priority'],
      _count: { _all: true },
      orderBy: { _count: { category: 'desc' } },
      take: 8,
    });
    return grouped.map((g) => ({
      category: g.category,
      priority: g.priority,
      count: g._count._all,
    }));
  }

  async statusBreakdown() {
    const grouped = await this.prisma.ticket.groupBy({
      by: ['status'],
      _count: { status: true },
    });
    return grouped.map((g) => ({ status: g.status, count: g._count.status }));
  }
}
