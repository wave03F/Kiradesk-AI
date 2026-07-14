"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Bot,
  Cpu,
  Bell,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { aiService } from "@/lib/services";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth, hasRole } from "@/hooks/use-auth";

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const isAdmin = hasRole(user?.role, ["ADMIN"]);

  const { data: provider } = useQuery({
    queryKey: ["ai-provider"],
    queryFn: aiService.provider,
    staleTime: Infinity,
  });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="ตั้งค่า" description="จัดการการตั้งค่าระบบและบัญชีของคุณ" />

      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>ผู้ให้บริการ AI</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-ink-900">
                  {provider?.provider ?? "กำลังโหลด..."}
                </p>
                <p className="text-sm text-ink-500">
                  โมเดลที่ใช้ประมวลผลคำตอบและการวิเคราะห์
                </p>
              </div>
            </div>
            <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-500">
              ผู้ให้บริการ AI ตั้งค่าได้ที่ฝั่งเซิร์ฟเวอร์ (Kira / OpenAI / Ollama) — เปลี่ยนได้โดยแก้ไฟล์ .env ของ backend
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>บัญชี</CardTitle>
          </CardHeader>
          <CardBody className="divide-y divide-ink-100">
            <SettingLink href="/profile" icon={<UserIcon className="h-4 w-4" />} label="โปรไฟล์ของฉัน" />
            {isAdmin && (
              <SettingLink href="/admin" icon={<ShieldCheck className="h-4 w-4" />} label="จัดการระบบ (Admin)" />
            )}
            <div className="flex items-center justify-between py-3">
              <span className="flex items-center gap-3 text-ink-700">
                <Bell className="h-4 w-4 text-ink-400" />
                การแจ้งเตือน
              </span>
              <span className="text-sm text-ink-400">เปิดใช้งาน</span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-100 text-ink-500">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-ink-800">KiraDesk AI</p>
                <p className="text-xs text-ink-400">เวอร์ชัน 0.1.0</p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="text-red-600 hover:bg-red-50"
              onClick={() => {
                logout();
                router.replace("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function SettingLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link href={href} className="flex items-center justify-between py-3 transition hover:text-brand-700">
      <span className="flex items-center gap-3 text-ink-700">
        <span className="text-ink-400">{icon}</span>
        {label}
      </span>
      <ChevronRight className="h-4 w-4 text-ink-300" />
    </Link>
  );
}
