"use client";

import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Mail, Building2 } from "lucide-react";
import { usersService } from "@/lib/services";
import { apiError } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Avatar } from "@/components/ui/misc";
import { RoleBadge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/store/auth";
import { formatDate } from "@/lib/utils";

export default function ProfilePage() {
  const { user } = useAuth();
  const setUser = useAuthStore((s) => s.setUser);

  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setAvatarUrl(user.avatarUrl ?? "");
    }
  }, [user]);

  const save = useMutation({
    mutationFn: () => usersService.updateProfile({ name, avatarUrl: avatarUrl || undefined }),
    onSuccess: (updated) => {
      setUser(updated);
      toast.success("บันทึกโปรไฟล์แล้ว");
    },
    onError: (err) => toast.error(apiError(err)),
  });

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="โปรไฟล์ของฉัน" description="จัดการข้อมูลส่วนตัวและบัญชีของคุณ" />

      <Card className="mb-5">
        <CardBody className="flex items-center gap-4">
          <Avatar name={name || user.name} src={avatarUrl || user.avatarUrl} size={64} />
          <div>
            <p className="text-lg font-semibold text-ink-900">{user.name}</p>
            <div className="mt-1 flex items-center gap-2">
              <RoleBadge role={user.role} />
              {user.department && (
                <span className="flex items-center gap-1 text-xs text-ink-500">
                  <Building2 className="h-3.5 w-3.5" />
                  {user.department.name}
                </span>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>แก้ไขข้อมูล</CardTitle>
        </CardHeader>
        <CardBody className="space-y-4">
          <div>
            <Label>ชื่อ-นามสกุล</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label>อีเมล</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <Input value={user.email} disabled className="pl-10 bg-ink-50" />
            </div>
            <p className="mt-1 text-xs text-ink-400">ไม่สามารถแก้ไขอีเมลได้</p>
          </div>
          <div>
            <Label>ลิงก์รูปโปรไฟล์ (ไม่ระบุก็ได้)</Label>
            <Input
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <p className="text-xs text-ink-400">เข้าร่วมเมื่อ {formatDate(user.createdAt, "d MMM yyyy")}</p>
          <div className="flex justify-end">
            <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!name.trim()}>
              บันทึกการเปลี่ยนแปลง
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
