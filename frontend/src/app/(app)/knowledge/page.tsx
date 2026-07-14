"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Upload, BookOpen, Tag, FileText } from "lucide-react";
import { knowledgeService } from "@/lib/services";
import { apiError } from "@/lib/api";
import type { Knowledge, CategoryCount } from "@/lib/types";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, PageLoader } from "@/components/ui/misc";
import { Badge as Chip } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { useAuth, hasRole } from "@/hooks/use-auth";
import { cn, timeAgo } from "@/lib/utils";

export default function KnowledgePage() {
  const { user } = useAuth();
  const canManage = hasRole(user?.role, ["ADMIN", "AGENT"]);
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["knowledge-categories"],
    queryFn: knowledgeService.categories,
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["knowledge", search, category],
    queryFn: () =>
      knowledgeService.list({
        search: search || undefined,
        category: category || undefined,
      }),
  });

  return (
    <div>
      <PageHeader
        title="ฐานความรู้"
        description="รวมบทความ คู่มือ และ FAQ สำหรับงานซัพพอร์ต IT"
        action={
          canManage && (
            <>
              <Button variant="secondary" onClick={() => setUploadOpen(true)}>
                <Upload className="h-4 w-4" />
                อัปโหลด PDF
              </Button>
              <Link href="/knowledge/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  เพิ่มบทความ
                </Button>
              </Link>
            </>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input
            placeholder="ค้นหาบทความ..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:w-56"
        >
          <option value="">ทุกหมวดหมู่</option>
          {categories.map((c) => (
            <option key={c.category} value={c.category}>
              {c.category} ({c.count})
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="ยังไม่มีบทความ"
          description={canManage ? "เริ่มต้นด้วยการเพิ่มบทความหรืออัปโหลด PDF" : "ยังไม่มีเนื้อหาในหมวดนี้"}
        />
      ) : (
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((k: Knowledge) => (
            <Link key={k.id} href={`/knowledge/${k.id}`}>
              <article className="card card-hover h-full p-5">
                <div className="flex items-center justify-between">
                  <Chip className="bg-brand-50 text-brand-700">{k.category}</Chip>
                  {k.sourceType === "pdf" && (
                    <span className="flex items-center gap-1 text-xs text-ink-400">
                      <FileText className="h-3.5 w-3.5" /> PDF
                    </span>
                  )}
                </div>
                <h3 className="mt-3 line-clamp-2 font-semibold text-ink-900">{k.title}</h3>
                <p className="mt-1.5 line-clamp-3 text-sm text-ink-500">{k.content}</p>
                {k.tags?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {k.tags.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 rounded-md bg-ink-100 px-2 py-0.5 text-xs text-ink-500"
                      >
                        <Tag className="h-3 w-3" />
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs text-ink-400">อัปเดต {timeAgo(k.updatedAt)}</p>
              </article>
            </Link>
          ))}
        </div>
      )}

      {canManage && (
        <UploadModal
          open={uploadOpen}
          onClose={() => setUploadOpen(false)}
          categories={categories}
          onDone={() => {
            qc.invalidateQueries({ queryKey: ["knowledge"] });
            qc.invalidateQueries({ queryKey: ["knowledge-categories"] });
          }}
        />
      )}
    </div>
  );
}

function UploadModal({
  open,
  onClose,
  categories,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryCount[];
  onDone: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");

  const upload = useMutation({
    mutationFn: () =>
      knowledgeService.uploadPdf(file as File, {
        title: title || undefined,
        category: category || undefined,
      }),
    onSuccess: () => {
      toast.success("อัปโหลดและประมวลผลเอกสารสำเร็จ");
      setFile(null);
      setTitle("");
      setCategory("");
      onDone();
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal open={open} onClose={onClose} title="อัปโหลดเอกสาร PDF">
      <div className="space-y-4">
        <div>
          <Label>ไฟล์ PDF</Label>
          <label
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 px-4 py-8 text-center transition hover:border-brand-300 hover:bg-brand-50/40",
            )}
          >
            <Upload className="h-6 w-6 text-ink-400" />
            <span className="text-sm text-ink-600">
              {file ? file.name : "คลิกเพื่อเลือกไฟล์ PDF"}
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>
        <div>
          <Label>ชื่อบทความ (ไม่ระบุก็ได้)</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ใช้ชื่อไฟล์ถ้าเว้นว่าง" />
        </div>
        <div>
          <Label>หมวดหมู่</Label>
          <Input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="เช่น Printer, Network"
            list="cat-list"
          />
          <datalist id="cat-list">
            {categories.map((c) => (
              <option key={c.category} value={c.category} />
            ))}
          </datalist>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button onClick={() => upload.mutate()} loading={upload.isPending} disabled={!file}>
            อัปโหลด
          </Button>
        </div>
      </div>
    </Modal>
  );
}
