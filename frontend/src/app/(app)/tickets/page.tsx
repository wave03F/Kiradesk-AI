"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus, Ticket as TicketIcon, Filter } from "lucide-react";
import { ticketService } from "@/lib/services";
import type { Ticket, TicketPriority, TicketStatus } from "@/lib/types";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { StatusBadge, PriorityBadge } from "@/components/ui/badge";
import { EmptyState, PageLoader } from "@/components/ui/misc";
import { timeAgo } from "@/lib/utils";
import { useAuth, hasRole } from "@/hooks/use-auth";

const STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS", "PENDING", "RESOLVED", "CLOSED"];
const PRIORITIES: TicketPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export default function TicketsPage() {
  const { user } = useAuth();
  const isStaff = hasRole(user?.role, ["ADMIN", "AGENT"]);

  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [mine, setMine] = useState(!isStaff);

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets", status, priority, mine],
    queryFn: () =>
      ticketService.list({
        status: (status || undefined) as TicketStatus | undefined,
        priority: (priority || undefined) as TicketPriority | undefined,
        mine: mine ? "true" : undefined,
      }),
  });

  return (
    <div>
      <PageHeader
        title="Ticket งานซัพพอร์ต"
        description="ติดตามและจัดการคำขอความช่วยเหลือด้าน IT"
        action={
          <Link href="/tickets/new">
            <Button>
              <Plus className="h-4 w-4" />
              เปิด Ticket
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-sm text-ink-500">
          <Filter className="h-4 w-4" />
          ตัวกรอง
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
          <option value="">ทุกสถานะ</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-auto">
          <option value="">ทุกความสำคัญ</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
        {isStaff && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-600">
            <input
              type="checkbox"
              checked={mine}
              onChange={(e) => setMine(e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-brand-500 focus:ring-brand-400"
            />
            เฉพาะของฉัน
          </label>
        )}
      </div>

      {isLoading ? (
        <PageLoader />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<TicketIcon className="h-6 w-6" />}
          title="ยังไม่มี Ticket"
          description="เปิด Ticket ใหม่เพื่อขอความช่วยเหลือด้าน IT"
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ink-200 bg-paper">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-100 bg-ink-50 text-xs uppercase text-ink-500">
              <tr>
                <th className="px-4 py-3 font-medium">รหัส</th>
                <th className="px-4 py-3 font-medium">หัวข้อ</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">หมวดหมู่</th>
                <th className="px-4 py-3 font-medium">สถานะ</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">ความสำคัญ</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">อัปเดต</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {tickets.map((t: Ticket) => (
                <tr key={t.id} className="cursor-pointer transition hover:bg-ink-50">
                  <td className="px-4 py-3">
                    <Link href={`/tickets/${t.id}`} className="font-mono text-xs text-brand-600">
                      {t.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/tickets/${t.id}`} className="font-medium text-ink-800 hover:text-brand-700">
                      {t.title}
                    </Link>
                  </td>
                  <td className="hidden px-4 py-3 text-ink-500 md:table-cell">{t.category}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-ink-400 lg:table-cell">
                    {timeAgo(t.updatedAt)}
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
