"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { knowledgeService, aiService } from "@/lib/services";
import { apiError } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useAuth, hasRole } from "@/hooks/use-auth";

export default function NewKnowledgePage() {
  const router = useRouter();
  const { user } = useAuth();
  const canManage = hasRole(user?.role, ["ADMIN", "AGENT"]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [tags, setTags] = useState("");
  const [content, setContent] = useState("");

  const create = useMutation({
    mutationFn: () =>
      knowledgeService.create({
        title,
        content,
        category: category || "General",
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    onSuccess: (k) => {
      toast.success("บันทึกบทความแล้ว");
      router.push(`/knowledge/${k.id}`);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const genFaq = useMutation({
    mutationFn: () => aiService.faq(content),
    onSuccess: (res) => setContent((c) => `${c}\n\n## FAQ\n${res.result}`),
    onError: (err) => toast.error(apiError(err)),
  });

  if (!canManage) {
    return (
      <div className="py-20 text-center text-ink-500">คุณไม่มีสิทธิ์เพิ่มบทความ</div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/knowledge" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-700">
        <ArrowLeft className="h-4 w-4" />
        กลับไปฐานความรู้
      </Link>

      <PageHeader title="เพิ่มบทความใหม่" description="เขียนคู่มือหรือ FAQ เพื่อให้ AI นำไปช่วยตอบ" />

      <Card>
        <CardBody className="space-y-4">
          <div>
            <Label>ชื่อบทความ</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น วิธีแก้เครื่องพิมพ์ Offline" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>หมวดหมู่</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Printer" />
            </div>
            <div>
              <Label>แท็ก (คั่นด้วยจุลภาค)</Label>
              <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="printer, offline, windows" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label className="mb-0">เนื้อหา</Label>
              <button
                onClick={() => content.trim() && genFaq.mutate()}
                disabled={!content.trim() || genFaq.isPending}
                className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {genFaq.isPending ? "กำลังสร้าง..." : "สร้าง FAQ ด้วย AI"}
              </button>
            </div>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={12}
              className="mt-1.5"
              placeholder="อธิบายวิธีแก้ปัญหาแบบเป็นขั้นตอน..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Link href="/knowledge">
              <Button variant="secondary">ยกเลิก</Button>
            </Link>
            <Button
              onClick={() => create.mutate()}
              loading={create.isPending}
              disabled={!title.trim() || !content.trim()}
            >
              บันทึกบทความ
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
