"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Tag,
  Trash2,
  Languages,
  FileText,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { knowledgeService, aiService } from "@/lib/services";
import { apiError } from "@/lib/api";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { useAuth, hasRole } from "@/hooks/use-auth";
import { formatDate } from "@/lib/utils";

export default function KnowledgeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();
  const canManage = hasRole(user?.role, ["ADMIN", "AGENT"]);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [aiOutput, setAiOutput] = useState<{ title: string; text: string } | null>(null);

  const { data: k, isLoading } = useQuery({
    queryKey: ["knowledge", id],
    queryFn: () => knowledgeService.get(id),
  });

  const remove = useMutation({
    mutationFn: () => knowledgeService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["knowledge"] });
      toast.success("ลบบทความแล้ว");
      router.push("/knowledge");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const summarize = useMutation({
    mutationFn: () => aiService.summarize(k?.content ?? ""),
    onSuccess: (r) => setAiOutput({ title: "สรุปเนื้อหา", text: r.result }),
    onError: (err) => toast.error(apiError(err)),
  });

  const translate = useMutation({
    mutationFn: () => aiService.translate(k?.content ?? "", "อังกฤษ"),
    onSuccess: (r) => setAiOutput({ title: "แปลเป็นภาษาอังกฤษ", text: r.result }),
    onError: (err) => toast.error(apiError(err)),
  });

  if (isLoading) return <PageLoader />;
  if (!k) return <div className="py-20 text-center text-ink-500">ไม่พบบทความ</div>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/knowledge" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-700">
        <ArrowLeft className="h-4 w-4" />
        กลับไปฐานความรู้
      </Link>

      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-brand-50 text-brand-700">{k.category}</Badge>
            {k.sourceType === "pdf" && (
              <span className="flex items-center gap-1 text-xs text-ink-400">
                <FileText className="h-3.5 w-3.5" /> จาก PDF
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-ink-900">{k.title}</h1>
          <p className="mt-1 text-sm text-ink-400">
            โดย {k.author?.name ?? "ระบบ"} · อัปเดต {formatDate(k.updatedAt)}
          </p>
        </div>
        {canManage && (
          <Button variant="ghost" onClick={() => setConfirmDelete(true)} className="text-red-500 hover:bg-red-50">
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => summarize.mutate()} loading={summarize.isPending}>
          <Sparkles className="h-4 w-4" />
          สรุปด้วย AI
        </Button>
        <Button variant="secondary" size="sm" onClick={() => translate.mutate()} loading={translate.isPending}>
          <Languages className="h-4 w-4" />
          แปลภาษา
        </Button>
      </div>

      <Card>
        <CardBody>
          <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-800">
            {k.content}
          </div>
          {k.tags?.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-ink-100 pt-4">
              {k.tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-md bg-ink-100 px-2 py-1 text-xs text-ink-600"
                >
                  <Tag className="h-3 w-3" />
                  {t}
                </span>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal open={!!aiOutput} onClose={() => setAiOutput(null)} title={aiOutput?.title} size="lg">
        <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-ink-800">
          {aiOutput?.text}
        </div>
      </Modal>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="ยืนยันการลบ" size="sm">
        <p className="text-sm text-ink-600">ต้องการลบบทความ &quot;{k.title}&quot; ใช่หรือไม่? การลบไม่สามารถย้อนกลับได้</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            ยกเลิก
          </Button>
          <Button variant="danger" onClick={() => remove.mutate()} loading={remove.isPending}>
            ลบบทความ
          </Button>
        </div>
      </Modal>
    </div>
  );
}
