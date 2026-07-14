"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bot, Mail, Lock, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { authService } from "@/lib/services";
import { apiError } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    setLoading(true);
    try {
      const res = await authService.register({ name, email, password });
      setAuth(res);
      router.replace("/dashboard");
    } catch (err) {
      setError(apiError(err, "สมัครใช้งานไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8 flex items-center gap-3 lg:hidden">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white">
          <Bot className="h-5 w-5" />
        </div>
        <span className="text-lg font-semibold text-ink-900">KiraDesk</span>
      </div>

      <h1 className="text-2xl font-semibold text-ink-900">สร้างบัญชีใหม่</h1>
      <p className="mt-1.5 text-sm text-ink-500">เริ่มต้นใช้งาน KiraDesk AI ได้ฟรี</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <Label htmlFor="name">ชื่อ-นามสกุล</Label>
          <div className="relative">
            <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              id="name"
              required
              placeholder="สมชาย ใจดี"
              className="pl-10"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="email">อีเมล</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              className="pl-10"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="password">รหัสผ่าน</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              placeholder="อย่างน้อย 6 ตัวอักษร"
              className="pl-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <Button type="submit" loading={loading} className="w-full" size="lg">
          สมัครใช้งาน
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        มีบัญชีอยู่แล้ว?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
          เข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}
