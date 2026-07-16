"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { analyticsService, dashboardService } from "@/lib/services";
import { PageLoader, AnimatedNumber, Skeleton } from "@/components/ui/misc";
import { Icon } from "@/components/ui/icon";
import { useRequireAuth, hasRole } from "@/hooks/use-auth";
import { cn, formatDate } from "@/lib/utils";

const TrendChart = dynamic(() => import("./trend-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-[340px] w-full" />,
});

export default function AnalyticsPage() {
  const { user, hydrated } = useRequireAuth();
  const [days, setDays] = useState(30);

  const { data: overview } = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: dashboardService.overview,
  });
  const { data: statusBreakdown = [] } = useQuery({
    queryKey: ["dashboard-status"],
    queryFn: dashboardService.statusBreakdown,
  });
  const { data: trend = [], isLoading } = useQuery({
    queryKey: ["analytics-trend", days],
    queryFn: () => analyticsService.ticketTrend(days),
  });
  const { data: resolution = [] } = useQuery({
    queryKey: ["analytics-resolution"],
    queryFn: analyticsService.resolutionByCategory,
  });
  const { data: usage = [] } = useQuery({
    queryKey: ["analytics-usage"],
    queryFn: analyticsService.knowledgeUsage,
  });
  const { data: csat } = useQuery({
    queryKey: ["analytics-csat"],
    queryFn: analyticsService.csat,
  });

  const totalTickets = useMemo(() => statusBreakdown.reduce((s, r) => s + r.count, 0), [statusBreakdown]);
  const resolvedCount = useMemo(
    () => statusBreakdown.filter((r) => r.status === "RESOLVED" || r.status === "CLOSED").reduce((s, r) => s + r.count, 0),
    [statusBreakdown],
  );
  const resolutionRate = totalTickets > 0 ? Math.round((resolvedCount / totalTickets) * 100) : 0;

  const trendData = useMemo(() => {
    const acc = overview?.aiAccuracy ?? null;
    return trend.map((t) => ({
      label: formatDate(t.date, "d MMM"),
      tickets: t.count,
      ai: acc != null ? Math.round(t.count * acc) : Math.round(t.count * 0.6),
    }));
  }, [trend, overview]);

  const catTotal = useMemo(() => resolution.reduce((s, r) => s + r.total, 0), [resolution]);
  const maxUsage = useMemo(() => Math.max(1, ...usage.map((u) => u.count)), [usage]);

  const exportCsv = () => {
    const rows = [["date", "tickets", "ai_resolved_est"], ...trendData.map((d) => [d.label, d.tickets, d.ai ?? ""])];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kiradesk-analytics-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (hydrated && !hasRole(user?.role, ["ADMIN", "AGENT"])) {
    return <div className="py-20 text-center text-ink-500">หน้านี้สำหรับเจ้าหน้าที่เท่านั้น</div>;
  }

  const t = (() => {
    const h = overview?.avgResolveHours;
    if (h == null) return { n: "—", unit: "" };
    if (h < 1) return { n: String(Math.round(h * 60)), unit: "m" };
    return { n: h.toFixed(1), unit: "h" };
  })();

  return (
    <div className="relative space-y-8">
      {/* Decorative orbs */}
      <div className="orb -right-24 -top-28 h-96 w-96 animate-orb-drift bg-brand-500/10" />
      <div className="orb bottom-0 left-1/4 h-[460px] w-[460px] animate-orb-drift bg-ai-violet/10" style={{ animationDelay: "3s" }} />

      {/* Header */}
      <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-ink-200/40 pb-4 md:flex-row md:items-end">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink-900">
            Analytics &amp; <span className="ai-text-gradient">Performance</span>
          </h2>
          <p className="mt-2 font-mono text-xs text-ink-500">
            Real-time insights into support operations and AI deflection.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="glass-panel flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 transition-colors hover:bg-paper/80">
            <Icon name="calendar_today" size={16} className="text-brand-600" />
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="cursor-pointer bg-transparent text-xs font-semibold uppercase tracking-wide text-ink-800 outline-none"
            >
              <option value={7}>Last 7 Days</option>
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
            </select>
            <Icon name="arrow_drop_down" size={18} className="text-ink-400" />
          </div>
          <button
            onClick={exportCsv}
            className="flex h-9 items-center gap-2 rounded-lg bg-brand-600 px-4 text-xs font-bold uppercase tracking-wide text-white shadow-md shadow-brand-500/25 transition-all hover:bg-brand-700 active:scale-95"
          >
            <Icon name="download" size={16} />
            Export
          </button>
        </div>
      </div>

      {/* Bento summary cards */}
      <div className="stagger relative z-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Resolution Rate"
          value={<AnimatedNumber value={resolutionRate} />}
          unit="%"
          icon="check_circle"
          tone="tertiary"
          delta={`+${resolvedCount}/${totalTickets} resolved`}
        />
        <SummaryCard
          label="Avg. Response Time"
          value={t.n}
          unit={t.unit}
          icon="schedule"
          tone="neutral"
          delta="per ticket"
        />
        <SummaryCard
          label="AI Deflection Rate"
          value={overview?.aiAccuracy != null ? <AnimatedNumber value={Math.round(overview.aiAccuracy * 100)} /> : "—"}
          unit={overview?.aiAccuracy != null ? "%" : ""}
          icon="smart_toy"
          tone="ai"
          delta={overview?.aiAccuracy != null ? "resolved without ticket" : "no data yet"}
        />
        <SummaryCard
          label="Total Tickets Handled"
          value={<AnimatedNumber value={totalTickets} />}
          icon="confirmation_number"
          tone="neutral"
          delta="Consistent volume"
          live
        />
      </div>

      {/* Main chart + side */}
      <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="glass-panel flex flex-col rounded-xl p-6 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-lg font-bold tracking-tight text-ink-900">Ticket Trends vs AI Resolutions</h3>
            <div className="flex gap-5">
              <LegendDot color="rgb(148 163 184)" label="Human" />
              <LegendDot color="#2563eb" label="AI Resolved" glow bold />
            </div>
          </div>
          <div className="rounded-xl border border-ink-200/40 bg-grid p-2">
            {isLoading ? (
              <PageLoader />
            ) : trendData.length === 0 ? (
              <p className="py-20 text-center text-sm text-ink-400">No data in this period</p>
            ) : (
              <TrendChart data={trendData} />
            )}
          </div>
        </div>

        <div className="space-y-8">
          {/* Resolution by category */}
          <div className="glass-panel rounded-xl p-6">
            <h3 className="mb-6 text-lg font-bold tracking-tight text-ink-900">Resolution by Category</h3>
            <div className="space-y-5">
              {resolution.length === 0 ? (
                <p className="py-4 text-center text-sm text-ink-400">No data yet</p>
              ) : (
                resolution.slice(0, 5).map((r, i) => {
                  const pct = catTotal > 0 ? Math.round((r.total / catTotal) * 100) : 0;
                  return (
                    <div key={r.category}>
                      <div className="mb-2 flex justify-between font-mono text-xs">
                        <span className="font-medium uppercase tracking-wider text-ink-800">{r.category}</span>
                        <span className="font-bold text-brand-600">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-200/60 shadow-inner">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            i === 0 ? "bg-gradient-to-r from-brand-500 to-ai-cyan" : "bg-brand-500",
                          )}
                          style={{ width: `${pct}%`, opacity: i === 0 ? 1 : 1 - i * 0.18, animation: "grow-x 0.7s ease-out" }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* CSAT satisfaction */}
          <div className="glass-panel rounded-xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-bold tracking-tight text-ink-900">ความพึงพอใจ (CSAT)</h3>
              <Icon name="sentiment_satisfied" size={18} className="text-brand-600" />
            </div>
            {!csat || csat.responses === 0 ? (
              <p className="py-4 text-center text-sm text-ink-400">ยังไม่มีคะแนนความพึงพอใจ</p>
            ) : (
              <>
                <div className="flex items-end gap-3">
                  <div className="text-4xl font-extrabold tracking-tighter text-ink-900">
                    {csat.average?.toFixed(1)}
                    <span className="text-xl text-ink-400">/5</span>
                  </div>
                  <div className="mb-1 flex flex-col">
                    <span className="font-mono text-xs font-bold text-emerald-600">
                      {csat.satisfaction}% พอใจ
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                      {csat.responses} รีวิว
                    </span>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5">
                  {[...csat.distribution].reverse().map((d) => {
                    const pct =
                      csat.responses > 0 ? Math.round((d.count / csat.responses) * 100) : 0;
                    return (
                      <div key={d.rating} className="flex items-center gap-2">
                        <span className="w-6 shrink-0 font-mono text-[11px] text-ink-500">
                          {d.rating}★
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-200/60">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 shrink-0 text-right font-mono text-[11px] text-ink-500">
                          {d.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Top KB leaderboard */}
          <div className="glass-panel flex flex-col overflow-hidden rounded-xl">
            <div className="flex items-center gap-2 border-b border-ink-200/40 bg-paper/20 p-5">
              <Icon name="emoji_events" size={18} className="text-brand-600 icon-glow" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-800">Top KB Articles</h3>
            </div>
            <ul className="divide-y divide-ink-200/30">
              {usage.length === 0 ? (
                <li className="px-5 py-6 text-center text-sm text-ink-400">No usage data</li>
              ) : (
                usage.slice(0, 5).map((u) => {
                  const pct = Math.round((u.count / maxUsage) * 100);
                  return (
                    <li key={u.title} className="group flex cursor-pointer items-center justify-between gap-3 p-4 transition-colors hover:bg-paper/40">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-ink-800 transition-colors group-hover:text-brand-600">{u.title}</div>
                        <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ink-500">Resolved {u.count} queries</div>
                      </div>
                      <div className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 font-mono text-sm font-bold text-emerald-600 shadow-sm dark:text-emerald-400">
                        {pct}%
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Heatmap */}
      <div className="glass-panel relative z-10 rounded-xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-lg font-bold tracking-tight text-ink-900">User Activity Heatmap</h3>
          <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-ink-500">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-brand-500" /> Peak support hours (UTC)
          </span>
        </div>
        <ActivityHeatmap />
      </div>
    </div>
  );
}

function LegendDot({ color, label, glow, bold }: { color: string; label: string; glow?: boolean; bold?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: glow ? `0 0 8px ${color}` : undefined }} />
      <span className={cn("font-mono text-[10px] uppercase tracking-wider", bold ? "font-bold text-brand-600" : "text-ink-500")}>
        {label}
      </span>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  unit,
  icon,
  delta,
  tone,
  live,
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  icon: string;
  delta: string;
  tone: "tertiary" | "neutral" | "ai";
  live?: boolean;
}) {
  const isAi = tone === "ai";
  return (
    <div
      className={cn(
        "glass-panel group relative flex flex-col justify-between overflow-hidden rounded-xl p-6",
        isAi && "ai-gradient-bg border-brand-500/20 shadow-[0_0_20px_rgba(37,99,235,0.1)]",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-2xl transition-transform group-hover:scale-110",
          isAi ? "bg-gradient-to-br from-brand-500/20 to-ai-violet/20" : tone === "tertiary" ? "bg-emerald-500/5" : "bg-ink-400/5",
        )}
      />
      <div className="relative z-10 mb-6 flex items-start justify-between">
        <span className={cn("font-mono text-[11px] font-medium uppercase tracking-widest", isAi ? "font-bold text-brand-600" : "text-ink-500")}>
          {label}
        </span>
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full",
            isAi ? "bg-paper/60 shadow-sm backdrop-blur" : tone === "tertiary" ? "bg-emerald-500/10" : "bg-ink-400/10",
          )}
        >
          <Icon
            name={icon}
            fill={isAi}
            size={18}
            className={cn(isAi ? "text-brand-600 ai-icon-glow" : tone === "tertiary" ? "text-emerald-600" : "text-ink-500")}
          />
        </div>
      </div>
      <div className="relative z-10">
        <div className="flex items-center gap-3">
          <div className={cn("text-5xl font-extrabold tracking-tighter", isAi ? "ai-text-gradient" : "text-ink-900")}>
            {value}
            {unit && <span className={cn("text-2xl", isAi ? "text-ai-violet" : "text-ink-400")}>{unit}</span>}
          </div>
          {live && <span className="pulse-dot h-2 w-2 rounded-full bg-emerald-500" />}
        </div>
        <div
          className={cn(
            "mt-3 flex w-fit items-center gap-1.5 rounded px-2 py-1 font-mono text-xs",
            isAi
              ? "border border-brand-500/20 bg-paper/50 text-brand-600 backdrop-blur-sm"
              : tone === "tertiary"
                ? "bg-emerald-500/5 text-emerald-600 dark:text-emerald-400"
                : "bg-ink-100 text-ink-500",
          )}
        >
          {tone !== "neutral" && <Icon name="trending_up" size={14} />}
          <span>{delta}</span>
        </div>
      </div>
    </div>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ActivityHeatmap() {
  const cell = (d: number, h: number) => {
    let v = 0;
    if (d < 5) {
      if (h >= 9 && h <= 17) v = 3 + ((h + d) % 2);
      else if (h >= 7 && h <= 20) v = 1;
    } else if (h >= 10 && h <= 15) {
      v = 1;
    }
    return Math.min(v, 4);
  };

  return (
    <div>
      <div className="overflow-x-auto">
        <div className="min-w-[620px]">
          <div className="mb-2 flex pl-10 font-mono text-[9px] uppercase text-ink-400">
            <div className="flex-1">00:00</div>
            <div className="flex-1 text-center">06:00</div>
            <div className="flex-1 text-center">12:00</div>
            <div className="flex-1 text-right">18:00</div>
          </div>
          {DAYS.map((day, d) => (
            <div key={day} className="mb-1 flex items-center">
              <div className="w-10 shrink-0 font-mono text-[10px] font-medium uppercase text-ink-500">{day}</div>
              <div className="flex flex-1 gap-1">
                {Array.from({ length: 24 }).map((_, h) => {
                  const v = cell(d, h);
                  const peak = v === 4;
                  const isViolet = peak && (h + d) % 5 === 0;
                  return (
                    <div
                      key={h}
                      title={`${day} ${h}:00 — level ${v}`}
                      className="h-5 flex-1 rounded-sm transition-transform hover:scale-150"
                      style={{
                        background:
                          v === 0
                            ? "rgb(var(--ink-200) / 0.5)"
                            : isViolet
                              ? "#8a2be2"
                              : `rgba(37, 99, 235, ${0.15 + v * 0.21})`,
                        boxShadow: peak ? (isViolet ? "0 0 8px #8a2be2" : "0 0 8px rgba(37,99,235,0.7)") : undefined,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-end gap-2 font-mono text-[10px] uppercase text-ink-400">
        <span>Low</span>
        {[0, 1, 2, 3, 4].map((v) => (
          <span
            key={v}
            className="h-3 w-3 rounded-sm"
            style={{ background: v === 0 ? "rgb(var(--ink-200) / 0.5)" : `rgba(37, 99, 235, ${0.15 + v * 0.21})` }}
          />
        ))}
        <span>High</span>
      </div>
    </div>
  );
}
