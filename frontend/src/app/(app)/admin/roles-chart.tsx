"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

export interface RoleDatum {
  name: string;
  value: number;
  key: string;
}

export default function RolesPie({
  data,
  colors,
}: {
  data: RoleDatum[];
  colors: Record<string, string>;
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={54} outerRadius={82} paddingAngle={2}>
          {data.map((d) => (
            <Cell key={d.key} fill={colors[d.key]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            borderRadius: 10,
            border: "1px solid rgb(var(--ink-200))",
            background: "rgb(var(--paper))",
            fontSize: 13,
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
