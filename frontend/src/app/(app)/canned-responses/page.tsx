"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { cannedResponseService } from "@/lib/services";
import { apiError } from "@/lib/api";
import type { CannedResponse } from "@/lib/types";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import { PageLoader } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { useAuth, hasRole } from "@/hooks/use-auth";

interface FormState {
  id?: string;
  title: string;
  body: string;
  category: string;
  shortcut: string;
}

const EMPTY: FormState = { title: "", body: "", category: "General", shortcut: "" };

export default function CannedResponsesPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const isStaff = hasRole(user?.role, ["ADMIN", "AGENT"]);

  const [form, setForm] = useState<FormState | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["canned-responses"],
    queryFn: () => cannedResponseService.list(),
    enabled: isStaff,
  });

  const save = useMutation({
    mutationFn: (f: FormState) =>
      f.id
        ? cannedResponseService.update(f.id, {
            title: f.title,
            body: f.body,
            category: f.category,
            shortcut: f.shortcut || undefined,
          })
        : cannedResponseService.create({
            title: f.title,
            body: f.body,
            category: f.category,
            shortcut: f.shortcut || undefined,
          }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["canned-responses"] });
      setForm(null);
      toast.success("บันทึกคำตอบสำเร็จรูปแล้ว");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => cannedResponseService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["canned-responses"] });
      toast.success("ลบแล้ว");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  if (!isStaff) {
    return <div className="py-20 text-center text-ink-500">หน้านี้สำหรับเจ้าหน้าที่เท่านั้น</div>;
  }
  if (isLoading) return <PageLoader />;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-start justify-between gap-3">
        <PageHeader
          title="คำตอบสำเร็จรูป"
          description="สร้างข้อความมาตรฐานเพื่อตอบ Ticket ได้เร็วขึ้น"
        />
        <Button onClick={() => setForm({ ...EMPTY })}>
          <Plus className="h-4 w-4" />
          เพิ่มใหม่
        </Button>
      </div>

      {form && (
        <Card className="mb-5 border-brand-200">
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink-800">
                {form.id ? "แก้ไขคำตอบ" : "คำตอบใหม่"}
              </p>
              <button onClick={() => setForm(null)} className="text-ink-400 hover:text-ink-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label>หัวข้อ</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="เช่น รีเซ็ตรหัสผ่าน"
                />
              </div>
              <div>
                <Label>หมวดหมู่</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="General"
                />
              </div>
            </div>
            <div>
              <Label>คีย์ลัด (ไม่บังคับ)</Label>
              <Input
                value={form.shortcut}
                onChange={(e) => setForm({ ...form, shortcut: e.target.value })}
                placeholder="/reset"
              />
            </div>
            <div>
              <Label>เนื้อหา</Label>
              <Textarea
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                rows={5}
                placeholder="ข้อความที่จะแทรกเมื่อเลือกคำตอบนี้..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setForm(null)}>
                ยกเลิก
              </Button>
              <Button
                onClick={() => save.mutate(form)}
                loading={save.isPending}
                disabled={!form.title.trim() || !form.body.trim()}
              >
                บันทึก
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {items.length === 0 ? (
        <p className="py-16 text-center text-sm text-ink-400">ยังไม่มีคำตอบสำเร็จรูป</p>
      ) : (
        <div className="space-y-3">
          {items.map((c: CannedResponse) => (
            <Card key={c.id}>
              <CardBody>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-ink-800">{c.title}</p>
                      <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[11px] text-ink-500">
                        {c.category}
                      </span>
                      {c.shortcut && (
                        <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[11px] text-brand-600">
                          {c.shortcut}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-ink-600">{c.body}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() =>
                        setForm({
                          id: c.id,
                          title: c.title,
                          body: c.body,
                          category: c.category,
                          shortcut: c.shortcut ?? "",
                        })
                      }
                      className="rounded-lg p-2 text-ink-400 transition hover:bg-ink-100 hover:text-ink-600"
                      aria-label="แก้ไข"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => remove.mutate(c.id)}
                      className="rounded-lg p-2 text-ink-400 transition hover:bg-red-50 hover:text-red-500"
                      aria-label="ลบ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
