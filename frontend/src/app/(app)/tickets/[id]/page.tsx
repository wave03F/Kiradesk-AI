"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Sparkles,
  Send,
  Lock,
  Clock,
  User as UserIcon,
  AlertTriangle,
  Star,
  MessageSquareQuote,
  Copy,
} from "lucide-react";
import { ticketService, usersService, cannedResponseService } from "@/lib/services";
import { apiError } from "@/lib/api";
import type { CannedResponse, TicketPriority, TicketStatus } from "@/lib/types";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/field";
import { StatusBadge, PriorityBadge } from "@/components/ui/badge";
import { Avatar, PageLoader } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { useAuth, hasRole } from "@/hooks/use-auth";
import { formatDate, timeAgo } from "@/lib/utils";

const STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS", "PENDING", "RESOLVED", "CLOSED"];
const PRIORITIES: TicketPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { user } = useAuth();
  const isStaff = hasRole(user?.role, ["ADMIN", "AGENT"]);

  const [comment, setComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [cannedOpen, setCannedOpen] = useState(false);
  const [csatRating, setCsatRating] = useState(0);
  const [csatComment, setCsatComment] = useState("");

  const { data: ticket, isLoading } = useQuery({
    queryKey: ["ticket", id],
    queryFn: () => ticketService.get(id),
  });

  const { data: staff = [] } = useQuery({
    queryKey: ["staff-users"],
    queryFn: () => usersService.list(),
    enabled: isStaff,
  });

  const { data: aiSuggest, refetch: fetchSuggest, isFetching: loadingSuggest } = useQuery({
    queryKey: ["ticket-ai", id],
    queryFn: () => ticketService.aiSuggest(id),
    enabled: false,
  });

  const update = useMutation({
    mutationFn: (payload: Parameters<typeof ticketService.update>[1]) =>
      ticketService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ticket", id] });
      toast.success("อัปเดต Ticket แล้ว");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const addComment = useMutation({
    mutationFn: () => ticketService.addComment(id, { body: comment, isInternal }),
    onSuccess: () => {
      setComment("");
      setIsInternal(false);
      qc.invalidateQueries({ queryKey: ["ticket", id] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const { data: similar = [] } = useQuery({
    queryKey: ["ticket-similar", id],
    queryFn: () => ticketService.similar(id),
    enabled: isStaff,
  });

  const { data: cannedResponses = [] } = useQuery({
    queryKey: ["canned-responses"],
    queryFn: () => cannedResponseService.list(),
    enabled: isStaff,
  });

  const isRequester = user?.id === ticket?.requesterId;
  const canRateCsat =
    isRequester && (ticket?.status === "RESOLVED" || ticket?.status === "CLOSED");

  const submitCsat = useMutation({
    mutationFn: () => ticketService.submitCsat(id, { rating: csatRating, comment: csatComment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ticket", id] });
      toast.success("ขอบคุณสำหรับคะแนนความพึงพอใจ");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const insertCanned = (c: CannedResponse) => {
    setComment((prev) => (prev ? `${prev}\n${c.body}` : c.body));
    setCannedOpen(false);
  };

  if (isLoading) return <PageLoader />;
  if (!ticket) return <div className="py-20 text-center text-ink-500">ไม่พบ Ticket</div>;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/tickets" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-700">
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้า Ticket
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="font-mono text-xs text-brand-600">{ticket.code}</span>
          <h1 className="mt-1 text-2xl font-semibold text-ink-900">{ticket.title}</h1>
          <p className="mt-1 text-sm text-ink-400">
            เปิดโดย {ticket.requester?.name ?? "ผู้ใช้"} · {timeAgo(ticket.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {ticket.escalated && (
            <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-600">
              <AlertTriangle className="h-3.5 w-3.5" />
              เกิน SLA
            </span>
          )}
          {!ticket.escalated && ticket.slaDueAt && ticket.status !== "RESOLVED" && ticket.status !== "CLOSED" && (
            <span className="inline-flex items-center gap-1 rounded-md bg-ink-100 px-2 py-1 text-xs text-ink-600">
              <Clock className="h-3.5 w-3.5" />
              SLA {timeAgo(ticket.slaDueAt)}
            </span>
          )}
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>รายละเอียด</CardTitle>
              <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs text-ink-600">{ticket.category}</span>
            </CardHeader>
            <CardBody>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-800">
                {ticket.description}
              </p>
            </CardBody>
          </Card>

          {(ticket.aiSummary || ticket.aiSuggestion) && (
            <Card className="border-brand-200 bg-brand-50/40">
              <CardBody>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                  <Sparkles className="h-4 w-4" /> ข้อมูลจาก AI
                </div>
                {ticket.aiSummary && (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-ink-500">สรุป</p>
                    <p className="text-sm text-ink-800">{ticket.aiSummary}</p>
                  </div>
                )}
                {ticket.aiSuggestion && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-ink-500">แนวทางแก้ไข</p>
                    <p className="whitespace-pre-wrap text-sm text-ink-800">{ticket.aiSuggestion}</p>
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {/* CSAT survey */}
          {canRateCsat && (
            <Card className="border-amber-200 bg-amber-50/40">
              <CardBody>
                {ticket.csatRating ? (
                  <div>
                    <p className="text-sm font-semibold text-ink-800">คะแนนความพึงพอใจของคุณ</p>
                    <div className="mt-2 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={
                            n <= (ticket.csatRating ?? 0)
                              ? "h-5 w-5 fill-amber-400 text-amber-400"
                              : "h-5 w-5 text-ink-300"
                          }
                        />
                      ))}
                    </div>
                    {ticket.csatComment && (
                      <p className="mt-2 text-sm text-ink-600">{ticket.csatComment}</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-ink-800">
                      ให้คะแนนการช่วยเหลือครั้งนี้
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">ความคิดเห็นของคุณช่วยให้เราพัฒนาบริการ</p>
                    <div className="mt-3 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setCsatRating(n)}
                          aria-label={`ให้ ${n} ดาว`}
                        >
                          <Star
                            className={
                              n <= csatRating
                                ? "h-7 w-7 fill-amber-400 text-amber-400 transition"
                                : "h-7 w-7 text-ink-300 transition hover:text-amber-300"
                            }
                          />
                        </button>
                      ))}
                    </div>
                    <Textarea
                      value={csatComment}
                      onChange={(e) => setCsatComment(e.target.value)}
                      rows={2}
                      placeholder="ความคิดเห็นเพิ่มเติม (ไม่บังคับ)"
                      className="mt-3"
                    />
                    <Button
                      size="sm"
                      className="mt-2"
                      disabled={csatRating < 1}
                      loading={submitCsat.isPending}
                      onClick={() => submitCsat.mutate()}
                    >
                      ส่งคะแนน
                    </Button>
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle>ความคิดเห็น ({ticket.comments?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              {ticket.comments?.length ? (
                ticket.comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <Avatar name={c.author?.name} size={34} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-ink-800">{c.author?.name}</span>
                        {c.isInternal && (
                          <span className="flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-700">
                            <Lock className="h-3 w-3" /> ภายใน
                          </span>
                        )}
                        <span className="text-xs text-ink-400">{timeAgo(c.createdAt)}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-ink-700">{c.body}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-ink-400">ยังไม่มีความคิดเห็น</p>
              )}

              <div className="border-t border-ink-100 pt-4">
                {isStaff && cannedResponses.length > 0 && (
                  <div className="relative mb-2">
                    <button
                      type="button"
                      onClick={() => setCannedOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs text-ink-600 transition hover:bg-ink-50"
                    >
                      <MessageSquareQuote className="h-3.5 w-3.5" />
                      คำตอบสำเร็จรูป
                    </button>
                    {cannedOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setCannedOpen(false)} />
                        <div className="absolute z-20 mt-1 max-h-72 w-80 overflow-y-auto rounded-xl border border-ink-200 bg-paper p-1 shadow-pop">
                          {cannedResponses.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => insertCanned(c)}
                              className="flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition hover:bg-ink-50"
                            >
                              <span className="flex items-center gap-1.5 text-sm font-medium text-ink-800">
                                <Copy className="h-3.5 w-3.5 text-ink-400" />
                                {c.title}
                              </span>
                              <span className="line-clamp-2 text-xs text-ink-500">{c.body}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder="เขียนความคิดเห็น..."
                />
                <div className="mt-2 flex items-center justify-between">
                  {isStaff ? (
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-500">
                      <input
                        type="checkbox"
                        checked={isInternal}
                        onChange={(e) => setIsInternal(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-ink-300 text-brand-500 focus:ring-brand-400"
                      />
                      <Lock className="h-3.5 w-3.5" />
                      บันทึกภายใน (ผู้ใช้ไม่เห็น)
                    </label>
                  ) : (
                    <span />
                  )}
                  <Button
                    size="sm"
                    onClick={() => addComment.mutate()}
                    loading={addComment.isPending}
                    disabled={!comment.trim()}
                  >
                    <Send className="h-3.5 w-3.5" />
                    ส่ง
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {isStaff && (
            <Card>
              <CardHeader>
                <CardTitle>จัดการ</CardTitle>
              </CardHeader>
              <CardBody className="space-y-3">
                <div>
                  <label className="label">สถานะ</label>
                  <Select
                    value={ticket.status}
                    onChange={(e) => update.mutate({ status: e.target.value as TicketStatus })}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="label">ความสำคัญ</label>
                  <Select
                    value={ticket.priority}
                    onChange={(e) => update.mutate({ priority: e.target.value as TicketPriority })}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="label">ผู้รับผิดชอบ</label>
                  <Select
                    value={ticket.assigneeId ?? ""}
                    onChange={(e) => update.mutate({ assigneeId: e.target.value })}
                  >
                    <option value="">ยังไม่มอบหมาย</option>
                    {staff
                      .filter((u) => u.role === "ADMIN" || u.role === "AGENT")
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                  </Select>
                </div>
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => fetchSuggest()}
                  loading={loadingSuggest}
                >
                  <Sparkles className="h-4 w-4" />
                  ขอคำแนะนำจาก AI
                </Button>
                {aiSuggest?.suggestion && (
                  <div className="rounded-xl bg-brand-50 p-3 text-sm text-ink-700">
                    <p className="whitespace-pre-wrap">{aiSuggest.suggestion}</p>
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>ข้อมูล</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              <InfoRow icon={<UserIcon className="h-4 w-4" />} label="ผู้แจ้ง" value={ticket.requester?.name ?? "-"} />
              <InfoRow
                icon={<UserIcon className="h-4 w-4" />}
                label="ผู้รับผิดชอบ"
                value={ticket.assignee?.name ?? "ยังไม่มอบหมาย"}
              />
              <InfoRow icon={<Clock className="h-4 w-4" />} label="สร้างเมื่อ" value={formatDate(ticket.createdAt)} />
              {ticket.resolvedAt && (
                <InfoRow
                  icon={<Clock className="h-4 w-4" />}
                  label="แก้ไขเมื่อ"
                  value={formatDate(ticket.resolvedAt)}
                />
              )}
            </CardBody>
          </Card>

          {isStaff && similar.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Ticket ที่คล้ายกัน</CardTitle>
              </CardHeader>
              <CardBody className="space-y-2">
                {similar.map((s) => (
                  <Link
                    key={s.id}
                    href={`/tickets/${s.id}`}
                    className="block rounded-lg border border-ink-100 px-3 py-2 transition hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-brand-600">{s.code}</span>
                      <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] text-ink-500">
                        {Math.round(s.similarity * 100)}% ตรงกัน
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm text-ink-700">{s.title}</p>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-ink-500">
        {icon}
        {label}
      </span>
      <span className="text-right font-medium text-ink-800">{value}</span>
    </div>
  );
}
