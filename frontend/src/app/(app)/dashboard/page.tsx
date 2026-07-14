"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import {
  Ticket,
  CheckCircle2,
  Clock,
  BookOpen,
  Users,
  Sparkles,
  Smile,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { dashboardService } from "@/lib/services";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { PriorityBadge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";

// Charts (recharts) are heavy — load them in a separate chunk after paint.
const DashboardCharts = dynamic(() => import("./charts"), {
  ssr: false,
  loading: () => (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Skeleton className="h-[360px] lg:col-span-2" />
      <Skeleton className="h-[360px]" />
    </div>
  ),
});

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: overview, isLoading } = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: dashboardService.overview,
  });
  const { data: topCategories = [] } = useQuery({
    queryKey: ["dashboard-top-categories"],
    queryFn: dashboardService.topCategories,
  });
  const { data: topProblems = [] } = useQuery({
    queryKey: ["dashboard-top-problems"],
    queryFn: dashboardService.topProblems,
  });
  const { data: statusBreakdown = [] } = useQuery({
    queryKey: ["dashboard-status"],
    queryFn: dashboardService.statusBreakdown,
  });

  return (
    <div>
      <PageHeader
        title={`สวัสดี, ${user?.name?.split(" ")[0] ?? ""}`}
        description="ภาพรวมงานซัพพอร์ตและฐานความรู้ของคุณวันนี้"
      />

      {/* Stats */}
      <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !overview ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <StatCard label="Ticket วันนี้" value={overview.ticketsToday} icon={Ticket} tone="brand" />
            <StatCard label="กำลังเปิดอยู่" value={overview.openTickets} icon={Clock} tone="amber" />
            <StatCard label="แก้ไขแล้ว" value={overview.resolvedTickets} icon={CheckCircle2} tone="brand" />
            <StatCard
              label="เวลาแก้ไขเฉลี่ย"
              value={`${overview.avgResolveHours?.toFixed(1) ?? 0} ชม.`}
              icon={TrendingUp}
              tone="blue"
            />
          </>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overview && (
          <>
            <StatCard label="บทความความรู้" value={overview.totalKnowledge} icon={BookOpen} tone="ink" />
            <StatCard label="ผู้ใช้งาน" value={overview.totalUsers} icon={Users} tone="ink" />
            <StatCard
              label="ความแม่นยำ AI"
              value={overview.aiAccuracy != null ? `${Math.round(overview.aiAccuracy * 100)}%` : "—"}
              icon={Sparkles}
              tone="brand"
            />
            <StatCard
              label="ความพึงพอใจ"
              value={overview.userSatisfaction != null ? `${overview.userSatisfaction.toFixed(1)}/5` : "—"}
              icon={Smile}
              tone="amber"
            />
          </>
        )}
      </div>

      {/* Charts (lazy) */}
      <div className="mt-6">
        <DashboardCharts topCategories={topCategories} statusBreakdown={statusBreakdown} />
      </div>

      {/* Top problems */}
      <div className="mt-5">
        <Card>
          <CardHeader>
            <CardTitle>ปัญหาที่พบบ่อย</CardTitle>
            <Link href="/tickets" className="flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700">
              ดูทั้งหมด <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardBody>
            {topProblems.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-400">ยังไม่มีข้อมูล</p>
            ) : (
              <div className="space-y-2">
                {topProblems.map((p, i) => (
                  <div
                    key={`${p.category}-${p.priority}-${i}`}
                    className="flex items-center justify-between rounded-xl border border-ink-100 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-sm font-medium text-ink-600">
                        {i + 1}
                      </span>
                      <span className="font-medium text-ink-800">{p.category}</span>
                      <PriorityBadge priority={p.priority} />
                    </div>
                    <span className="text-sm text-ink-500">{p.count} รายการ</span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
