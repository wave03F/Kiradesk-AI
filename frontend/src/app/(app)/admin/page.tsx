"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Users, PieChart as PieIcon, ScrollText } from "lucide-react";
import { usersService, rolesService, auditService } from "@/lib/services";
import { apiError } from "@/lib/api";
import type { UserRole } from "@/lib/types";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { Avatar, PageLoader, EmptyState, Skeleton } from "@/components/ui/misc";
import { RoleBadge, userRoleLabels } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { useRequireAuth, hasRole } from "@/hooks/use-auth";
import { cn, timeAgo } from "@/lib/utils";

const RolesPie = dynamic(() => import("./roles-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-[220px] w-full" />,
});

type Tab = "users" | "roles" | "audit";

const ROLE_COLORS: Record<UserRole, string> = {
  ADMIN: "#2563eb",
  AGENT: "#10b981",
  USER: "#94a3b8",
};

export default function AdminPage() {
  const { user, hydrated } = useRequireAuth();
  const [tab, setTab] = useState<Tab>("users");

  if (hydrated && !hasRole(user?.role, ["ADMIN"])) {
    return <div className="py-20 text-center text-ink-500">หน้านี้สำหรับผู้ดูแลระบบเท่านั้น</div>;
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "users", label: "ผู้ใช้งาน", icon: <Users className="h-4 w-4" /> },
    { key: "roles", label: "บทบาท", icon: <PieIcon className="h-4 w-4" /> },
    { key: "audit", label: "บันทึกการใช้งาน", icon: <ScrollText className="h-4 w-4" /> },
  ];

  return (
    <div>
      <PageHeader title="จัดการระบบ" description="สำหรับผู้ดูแลระบบ — จัดการผู้ใช้ บทบาท และตรวจสอบกิจกรรม" />

      <div className="mb-5 flex gap-1 rounded-xl border border-ink-200 bg-paper p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
              tab === t.key ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50",
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === "users" && <UsersTab />}
      {tab === "roles" && <RolesTab />}
      {tab === "audit" && <AuditTab />}
    </div>
  );
}

function UsersTab() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users", search],
    queryFn: () => usersService.list(search || undefined),
  });

  const updateRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => usersService.updateRole(id, role),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("อัปเดตบทบาทแล้ว");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      usersService.setActive(id, isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("อัปเดตสถานะแล้ว");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div>
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <Input placeholder="ค้นหาผู้ใช้..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <PageLoader />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ink-200 bg-paper">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-100 bg-ink-50 text-xs uppercase text-ink-500">
              <tr>
                <th className="px-4 py-3 font-medium">ผู้ใช้</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">อีเมล</th>
                <th className="px-4 py-3 font-medium">บทบาท</th>
                <th className="px-4 py-3 font-medium">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-ink-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} src={u.avatarUrl} size={34} />
                      <span className="font-medium text-ink-800">{u.name}</span>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-ink-500 md:table-cell">{u.email}</td>
                  <td className="px-4 py-3">
                    <Select
                      value={u.role}
                      onChange={(e) => updateRole.mutate({ id: u.id, role: e.target.value as UserRole })}
                      className="w-auto py-1.5 text-xs"
                    >
                      {(["ADMIN", "AGENT", "USER"] as UserRole[]).map((r) => (
                        <option key={r} value={r}>
                          {userRoleLabels[r]}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive.mutate({ id: u.id, isActive: !u.isActive })}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-medium transition",
                        u.isActive
                          ? "bg-brand-50 text-brand-700 hover:bg-brand-100"
                          : "bg-ink-100 text-ink-500 hover:bg-ink-200",
                      )}
                    >
                      {u.isActive ? "ใช้งานอยู่" : "ปิดใช้งาน"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function RolesTab() {
  const { data: dist = [], isLoading } = useQuery({
    queryKey: ["role-distribution"],
    queryFn: rolesService.distribution,
  });

  if (isLoading) return <PageLoader />;

  const data = dist.map((d) => ({ name: userRoleLabels[d.role], value: d.count, key: d.role }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>การกระจายบทบาทผู้ใช้</CardTitle>
      </CardHeader>
      <CardBody>
        {data.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-400">ยังไม่มีข้อมูล</p>
        ) : (
          <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
            <RolesPie data={data} colors={ROLE_COLORS as Record<string, string>} />
            <div className="space-y-2">
              {data.map((d) => (
                <div key={d.key} className="flex items-center justify-between rounded-xl border border-ink-100 px-4 py-3">
                  <span className="flex items-center gap-2 text-ink-700">
                    <span className="h-3 w-3 rounded-full" style={{ background: ROLE_COLORS[d.key as UserRole] }} />
                    {d.name}
                  </span>
                  <span className="font-semibold text-ink-900">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function AuditTab() {
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["audit-log"],
    queryFn: () => auditService.list({ limit: 100 }),
  });

  if (isLoading) return <PageLoader />;

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<ScrollText className="h-6 w-6" />}
        title="ยังไม่มีบันทึกกิจกรรม"
        description="กิจกรรมสำคัญในระบบจะปรากฏที่นี่"
      />
    );
  }

  return (
    <Card>
      <CardBody className="space-y-1">
        {entries.map((e) => (
          <div key={e.id} className="flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-ink-50">
            <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-400" />
            <div className="flex-1">
              <p className="text-sm text-ink-800">
                <span className="font-medium">{e.user?.name ?? "ระบบ"}</span>{" "}
                <span className="text-ink-500">{e.action}</span>{" "}
                <span className="rounded bg-ink-100 px-1.5 py-0.5 text-xs text-ink-600">{e.entity}</span>
              </p>
              <p className="mt-0.5 text-xs text-ink-400">{timeAgo(e.createdAt)}</p>
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}
