import { cn } from "@/lib/utils";
import type { TicketPriority, TicketStatus, UserRole } from "@/lib/types";

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      {children}
    </span>
  );
}

const statusStyles: Record<TicketStatus, string> = {
  OPEN: "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300",
  IN_PROGRESS: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  PENDING: "bg-ink-100 text-ink-600",
  RESOLVED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  CLOSED: "bg-ink-100 text-ink-500",
};

const statusLabels: Record<TicketStatus, string> = {
  OPEN: "เปิด",
  IN_PROGRESS: "กำลังดำเนินการ",
  PENDING: "รอดำเนินการ",
  RESOLVED: "แก้ไขแล้ว",
  CLOSED: "ปิดงาน",
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <Badge className={statusStyles[status]}>{statusLabels[status]}</Badge>;
}

const priorityStyles: Record<TicketPriority, string> = {
  LOW: "bg-ink-100 text-ink-600",
  MEDIUM: "bg-blue-50 text-blue-700",
  HIGH: "bg-orange-50 text-orange-700",
  URGENT: "bg-red-50 text-red-700",
};

const priorityLabels: Record<TicketPriority, string> = {
  LOW: "ต่ำ",
  MEDIUM: "ปานกลาง",
  HIGH: "สูง",
  URGENT: "ด่วนมาก",
};

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <Badge className={priorityStyles[priority]}>
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
      {priorityLabels[priority]}
    </Badge>
  );
}

const roleStyles: Record<UserRole, string> = {
  ADMIN: "bg-brand-50 text-brand-700",
  AGENT: "bg-blue-50 text-blue-700",
  USER: "bg-ink-100 text-ink-600",
};

const roleLabels: Record<UserRole, string> = {
  ADMIN: "ผู้ดูแลระบบ",
  AGENT: "เจ้าหน้าที่",
  USER: "ผู้ใช้งาน",
};

export function RoleBadge({ role }: { role: UserRole }) {
  return <Badge className={roleStyles[role]}>{roleLabels[role]}</Badge>;
}

export const ticketStatusLabels = statusLabels;
export const ticketPriorityLabels = priorityLabels;
export const userRoleLabels = roleLabels;
