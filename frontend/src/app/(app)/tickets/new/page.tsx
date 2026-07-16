"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Sparkles, Wand2, AlertTriangle } from "lucide-react";
import { ticketService, aiService } from "@/lib/services";
import { apiError } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import { PriorityBadge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import type { ClassifyResult, SimilarTicket } from "@/lib/types";

function NewTicketForm() {
  const router = useRouter();
  const params = useSearchParams();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [autoClassify, setAutoClassify] = useState(true);
  const [preview, setPreview] = useState<ClassifyResult | null>(null);
  const [duplicates, setDuplicates] = useState<SimilarTicket[]>([]);

  useEffect(() => {
    const desc = params.get("description");
    if (desc) setDescription(desc);
  }, [params]);

  const classify = useMutation({
    mutationFn: () => aiService.classify(description),
    onSuccess: (res) => {
      setPreview(res);
      if (!title && res.summary) setTitle(res.summary);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const checkDup = useMutation({
    mutationFn: () => ticketService.checkDuplicates({ title, description }),
    onSuccess: (res) => setDuplicates(res),
  });

  const create = useMutation({
    mutationFn: () => ticketService.create({ title, description, autoClassify }),
    onSuccess: (t) => {
      toast.success(`เปิด Ticket ${t.code} แล้ว`);
      router.push(`/tickets/${t.id}`);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/tickets" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-700">
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้า Ticket
      </Link>

      <PageHeader title="เปิด Ticket ใหม่" description="อธิบายปัญหาที่พบ ระบบ AI จะช่วยจัดหมวดหมู่และความสำคัญให้" />

      <Card>
        <CardBody className="space-y-4">
          <div>
            <Label>หัวข้อ</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น เครื่องพิมพ์ใช้งานไม่ได้"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label className="mb-0">รายละเอียดปัญหา</Label>
              <button
                onClick={() => description.trim() && classify.mutate()}
                disabled={!description.trim() || classify.isPending}
                className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {classify.isPending ? "กำลังวิเคราะห์..." : "วิเคราะห์ด้วย AI"}
              </button>
            </div>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => {
                if (title.trim() && description.trim()) checkDup.mutate();
              }}
              rows={8}
              className="mt-1.5"
              placeholder="อธิบายอาการ สิ่งที่ลองทำมาแล้ว และผลกระทบ..."
            />
          </div>

          {duplicates.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex items-center gap-1.5 text-sm font-medium text-amber-700">
                <AlertTriangle className="h-4 w-4" />
                พบ Ticket ที่อาจซ้ำกัน
              </div>
              <p className="mt-1 text-xs text-ink-500">
                ลองตรวจสอบก่อน อาจมีคนแจ้งปัญหาเดียวกันไว้แล้ว
              </p>
              <div className="mt-2 space-y-1.5">
                {duplicates.map((d) => (
                  <Link
                    key={d.id}
                    href={`/tickets/${d.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-paper px-3 py-2 transition hover:bg-ink-50"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm text-ink-700">
                      <span className="font-mono text-[11px] text-brand-600">{d.code}</span>{" "}
                      {d.title}
                    </span>
                    <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 text-[10px] text-ink-500">
                      {Math.round(d.similarity * 100)}%
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {preview && (
            <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
              <div className="flex items-center gap-1.5 text-sm font-medium text-brand-700">
                <Sparkles className="h-4 w-4" />
                ผลวิเคราะห์จาก AI
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                <span className="text-ink-600">
                  หมวดหมู่: <span className="font-medium text-ink-900">{preview.category}</span>
                </span>
                <span className="flex items-center gap-1.5 text-ink-600">
                  ความสำคัญ: <PriorityBadge priority={preview.priority} />
                </span>
              </div>
              {preview.summary && (
                <p className="mt-2 text-sm text-ink-600">สรุป: {preview.summary}</p>
              )}
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-600">
            <input
              type="checkbox"
              checked={autoClassify}
              onChange={(e) => setAutoClassify(e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-brand-500 focus:ring-brand-400"
            />
            ให้ AI จัดหมวดหมู่และความสำคัญอัตโนมัติเมื่อสร้าง
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Link href="/tickets">
              <Button variant="secondary">ยกเลิก</Button>
            </Link>
            <Button
              onClick={() => create.mutate()}
              loading={create.isPending}
              disabled={!title.trim() || !description.trim()}
            >
              เปิด Ticket
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

export default function NewTicketPage() {
  return (
    <Suspense fallback={null}>
      <NewTicketForm />
    </Suspense>
  );
}
