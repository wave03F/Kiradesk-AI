"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCheck } from "lucide-react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { notificationService } from "@/lib/services";
import { Icon } from "@/components/ui/icon";
import { timeAgo, cn } from "@/lib/utils";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const { data: unread } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: notificationService.unreadCount,
    refetchInterval: 60_000,
  });

  const { data: items = [] } = useQuery({
    queryKey: ["notifications", "list"],
    queryFn: notificationService.list,
    enabled: open,
  });

  const markAll = useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markOne = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const count = unread?.count ?? 0;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg p-2 text-ink-500 hover:bg-ink-100"
        aria-label="การแจ้งเตือน"
      >
        <Icon name="notifications" size={20} />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex items-center justify-center">
            <span className="pulse-dot absolute h-full w-full rounded-full bg-red-500/60" />
            <span className="relative flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
              {count > 9 ? "9+" : count}
            </span>
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-xl border border-ink-200 bg-paper shadow-pop animate-fade-in">
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
              <p className="text-sm font-semibold text-ink-900">การแจ้งเตือน</p>
              {count > 0 && (
                <button
                  onClick={() => markAll.mutate()}
                  className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  อ่านทั้งหมด
                </button>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-ink-400">ไม่มีการแจ้งเตือน</p>
              ) : (
                items.map((n) => {
                  const body = (
                    <div
                      className={cn(
                        "border-b border-ink-50 px-4 py-3 transition hover:bg-ink-50",
                        !n.isRead && "bg-brand-50/40",
                      )}
                      onClick={() => !n.isRead && markOne.mutate(n.id)}
                    >
                      <div className="flex items-start gap-2">
                        {!n.isRead && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                        )}
                        <div className={cn(!n.isRead ? "" : "pl-4")}>
                          <p className="text-sm font-medium text-ink-800">{n.title}</p>
                          {n.body && <p className="mt-0.5 text-xs text-ink-500">{n.body}</p>}
                          <p className="mt-1 text-[11px] text-ink-400">{timeAgo(n.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                  );
                  return n.link ? (
                    <Link key={n.id} href={n.link} onClick={() => setOpen(false)}>
                      {body}
                    </Link>
                  ) : (
                    <div key={n.id}>{body}</div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
