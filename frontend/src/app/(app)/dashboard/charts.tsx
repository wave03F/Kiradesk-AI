"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { ticketStatusLabels } from "@/components/ui/badge";
import type { CategoryCount, StatusCount } from "@/lib/types";

const STATUS_COLORS: Record<string, string> = {
  OPEN: "#2563eb",
  IN_PROGRESS: "#f59e0b",
  PENDING: "#94a3b8",
  RESOLVED: "#10b981",
  CLOSED: "#cbd5e1",
};

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid rgb(var(--ink-200))",
  background: "rgb(var(--paper))",
  fontSize: 13,
};

/** Both dashboard charts, bundled so recharts loads in a single split chunk. */
export default function DashboardCharts({
  topCategories,
  statusBreakdown,
}: {
  topCategories: CategoryCount[];
  statusBreakdown: StatusCount[];
}) {
  const pieData = statusBreakdown.map((s) => ({
    name: ticketStatusLabels[s.status],
    value: s.count,
    key: s.status,
  }));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Ticket ตามหมวดหมู่</CardTitle>
        </CardHeader>
        <CardBody>
          {topCategories.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-400">ยังไม่มีข้อมูล</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topCategories} margin={{ left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ink-200))" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: "rgb(var(--ink-500))" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "rgb(var(--ink-500))" }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgb(var(--ink-100))" }} contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>สถานะ Ticket</CardTitle>
        </CardHeader>
        <CardBody>
          {pieData.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-400">ยังไม่มีข้อมูล</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2}>
                    {pieData.map((entry) => (
                      <Cell key={entry.key} fill={STATUS_COLORS[entry.key] ?? "#94a3b8"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 space-y-1.5">
                {pieData.map((d) => (
                  <div key={d.key} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-ink-600">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[d.key] ?? "#94a3b8" }} />
                      {d.name}
                    </span>
                    <span className="font-medium text-ink-800">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
