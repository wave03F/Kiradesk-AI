"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

export interface TrendDatum {
  label: string;
  tickets: number;
  ai?: number;
}

export default function TrendChart({ data }: { data: TrendDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height={340}>
      <AreaChart data={data} margin={{ left: -18, top: 8 }}>
        <defs>
          {/* Blue -> violet AI gradient stroke */}
          <linearGradient id="aiStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#8a2be2" />
          </linearGradient>
          <linearGradient id="aiFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#8a2be2" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="humanFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="rgb(148 163 184)" stopOpacity={0.18} />
            <stop offset="95%" stopColor="rgb(148 163 184)" stopOpacity={0} />
          </linearGradient>
          {/* Neon glow for the AI line */}
          <filter id="aiGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ink-300) / 0.25)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: "rgb(var(--ink-500))", fontFamily: "var(--font-mono)" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "rgb(var(--ink-500))", fontFamily: "var(--font-mono)" }}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <Tooltip
          contentStyle={{
            borderRadius: 12,
            border: "1px solid rgb(var(--ink-200))",
            background: "rgb(var(--paper) / 0.9)",
            backdropFilter: "blur(8px)",
            fontSize: 12,
            fontFamily: "var(--font-mono)",
          }}
        />
        <Area
          type="monotone"
          dataKey="tickets"
          name="Human"
          stroke="rgb(148 163 184)"
          strokeWidth={2}
          fill="url(#humanFill)"
        />
        <Area
          type="monotone"
          dataKey="ai"
          name="AI แก้ไข"
          stroke="url(#aiStroke)"
          strokeWidth={3}
          fill="url(#aiFill)"
          filter="url(#aiGlow)"
          dot={{ r: 2, fill: "#2563eb" }}
          activeDot={{ r: 5, fill: "#8a2be2", stroke: "#fff", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
