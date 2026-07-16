import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  /** Ticket volume per day for the last N days. */
  async ticketTrend(days = 14) {
    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);

    const rows = await this.prisma.$queryRawUnsafe<{ day: string; count: bigint }[]>(
      `SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') as day, count(*)::int as count
       FROM "Ticket"
       WHERE "createdAt" >= $1
       GROUP BY 1 ORDER BY 1`,
      since,
    );
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }

  /** Knowledge usage: how often each knowledge doc was referenced in chat sources. */
  async knowledgeUsage() {
    const messages = await this.prisma.message.findMany({
      where: { role: 'ASSISTANT', sources: { not: Prisma.AnyNull } },
      select: { sources: true },
      take: 500,
      orderBy: { createdAt: 'desc' },
    });
    const counts = new Map<string, { title: string; count: number }>();
    for (const m of messages) {
      const sources = (m.sources as any[]) || [];
      for (const s of sources) {
        const key = s.knowledgeId || s.title;
        const entry = counts.get(key) || { title: s.title, count: 0 };
        entry.count += 1;
        counts.set(key, entry);
      }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 10);
  }

  /** CSAT summary: average rating, response count and 1-5 distribution. */
  async csatSummary() {
    const agg = await this.prisma.ticket.aggregate({
      _avg: { csatRating: true },
      _count: { csatRating: true },
      where: { csatRating: { not: null } },
    });

    const grouped = await this.prisma.ticket.groupBy({
      by: ['csatRating'],
      _count: { csatRating: true },
      where: { csatRating: { not: null } },
    });
    const distMap = new Map<number, number>();
    for (const g of grouped) {
      if (g.csatRating != null) distMap.set(g.csatRating, g._count.csatRating);
    }
    const distribution = [1, 2, 3, 4, 5].map((rating) => ({
      rating,
      count: distMap.get(rating) ?? 0,
    }));

    const avg = agg._avg.csatRating ? Number(agg._avg.csatRating.toFixed(2)) : null;
    return {
      average: avg,
      responses: agg._count.csatRating,
      satisfaction: avg != null ? Math.round((avg / 5) * 100) : null,
      distribution,
    };
  }

  async resolutionByCategory() {
    const rows = await this.prisma.$queryRawUnsafe<
      { category: string; avg_hours: number; total: number }[]
    >(
      `SELECT category,
              COALESCE(AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600), 0)::numeric(10,1) as avg_hours,
              count(*)::int as total
       FROM "Ticket"
       WHERE "resolvedAt" IS NOT NULL
       GROUP BY category
       ORDER BY total DESC`,
    );
    return rows.map((r) => ({
      category: r.category,
      avgHours: Number(r.avg_hours),
      total: Number(r.total),
    }));
  }
}
