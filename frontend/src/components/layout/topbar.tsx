"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { Avatar } from "@/components/ui/misc";
import { RoleBadge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";
import { useCommandStore } from "@/store/command";
import Link from "next/link";

export function Topbar({ onMenu, title }: { onMenu: () => void; title?: string }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const openCommand = useCommandStore((s) => s.setOpen);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-ink-200/40 glass px-4 md:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenu}
          className="rounded-lg p-2 text-ink-500 hover:bg-ink-100 lg:hidden"
          aria-label="เมนู"
        >
          <Icon name="menu" size={22} />
        </button>
        <div className="hidden text-lg font-bold tracking-tight text-ink-900 md:block">
          KiraDesk <span className="ai-text-gradient">AI</span>
        </div>
      </div>

      {/* Centered global search (opens command palette / Ctrl+K) */}
      <div className="mx-4 hidden max-w-md flex-1 md:block">
        <button
          onClick={() => openCommand(true)}
          className="group relative flex h-9 w-full items-center rounded-lg border border-ink-200/60 bg-paper/50 pl-9 pr-3 text-left text-sm text-ink-400 backdrop-blur-sm transition hover:border-brand-500/50 hover:bg-paper"
        >
          <Icon name="search" size={18} className="absolute left-2.5 text-ink-400" />
          <span className="flex-1">ค้นหา หรือพิมพ์คำสั่ง...</span>
          <kbd className="rounded-md border border-ink-200 bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink-500">
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => openCommand(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 md:hidden"
          aria-label="ค้นหา"
        >
          <Icon name="search" size={20} />
        </button>

        <NotificationBell />
        <ThemeToggle />

        <div className="relative ml-1">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full transition hover:opacity-90"
          >
            <span className="overflow-hidden rounded-full border-2 border-paper shadow-sm">
              <Avatar name={user?.name} src={user?.avatarUrl} size={32} />
            </span>
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-ink-200 bg-paper shadow-pop animate-scale-in">
                <div className="border-b border-ink-100 px-4 py-3">
                  <p className="truncate text-sm font-medium text-ink-900">{user?.name}</p>
                  <p className="truncate text-xs text-ink-500">{user?.email}</p>
                  <div className="mt-2">{user && <RoleBadge role={user.role} />}</div>
                </div>
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-700 hover:bg-ink-100"
                >
                  <Icon name="person" size={18} className="text-ink-400" />
                  โปรไฟล์ของฉัน
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <Icon name="logout" size={18} />
                  ออกจากระบบ
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
