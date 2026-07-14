"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  MessageSquareText,
  BookOpen,
  Ticket,
  BarChart3,
  ShieldCheck,
  Settings,
  User as UserIcon,
  Plus,
  Upload,
  Moon,
  Sun,
  LogOut,
  CornerDownLeft,
  type LucideIcon,
} from "lucide-react";
import { useCommandStore } from "@/store/command";
import { useThemeStore } from "@/store/theme";
import { useAuth, hasRole } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

interface Command {
  id: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords?: string;
  group: "ไปยังหน้า" | "การทำงาน";
  run: () => void;
  adminOnly?: boolean;
  staffOnly?: boolean;
}

export function CommandPalette() {
  const { open, setOpen, toggle } = useCommandStore();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useThemeStore();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Global hotkey: Ctrl/Cmd + K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, setOpen]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 10);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  }, [open]);

  const go = (path: string) => () => {
    router.push(path);
    setOpen(false);
  };

  const commands = useMemo<Command[]>(
    () => [
      { id: "dashboard", label: "แดชบอร์ด", icon: LayoutDashboard, group: "ไปยังหน้า", keywords: "dashboard home", run: go("/dashboard") },
      { id: "chat", label: "ผู้ช่วย AI", icon: MessageSquareText, group: "ไปยังหน้า", keywords: "chat ai assistant", run: go("/chat") },
      { id: "knowledge", label: "ฐานความรู้", icon: BookOpen, group: "ไปยังหน้า", keywords: "knowledge kb docs", run: go("/knowledge") },
      { id: "tickets", label: "Ticket", icon: Ticket, group: "ไปยังหน้า", keywords: "ticket support", run: go("/tickets") },
      { id: "analytics", label: "วิเคราะห์ข้อมูล", icon: BarChart3, group: "ไปยังหน้า", keywords: "analytics report", staffOnly: true, run: go("/analytics") },
      { id: "admin", label: "ผู้ดูแลระบบ", icon: ShieldCheck, group: "ไปยังหน้า", keywords: "admin users", adminOnly: true, run: go("/admin") },
      { id: "settings", label: "ตั้งค่า", icon: Settings, group: "ไปยังหน้า", keywords: "settings", run: go("/settings") },
      { id: "profile", label: "โปรไฟล์ของฉัน", icon: UserIcon, group: "ไปยังหน้า", keywords: "profile account", run: go("/profile") },

      { id: "new-ticket", label: "เปิด Ticket ใหม่", icon: Plus, group: "การทำงาน", keywords: "create ticket new", run: go("/tickets/new") },
      { id: "new-kb", label: "เพิ่มบทความความรู้", icon: Plus, group: "การทำงาน", keywords: "create knowledge article", staffOnly: true, run: go("/knowledge/new") },
      { id: "new-chat", label: "เริ่มสนทนากับ AI", icon: MessageSquareText, group: "การทำงาน", keywords: "new chat ask ai", run: go("/chat") },
      { id: "upload", label: "อัปโหลดเอกสาร PDF", icon: Upload, group: "การทำงาน", keywords: "upload pdf document", staffOnly: true, run: go("/knowledge") },
      {
        id: "theme",
        label: theme === "dark" ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด",
        icon: theme === "dark" ? Sun : Moon,
        group: "การทำงาน",
        keywords: "theme dark light mode",
        run: () => {
          toggleTheme();
          setOpen(false);
        },
      },
      {
        id: "logout",
        label: "ออกจากระบบ",
        icon: LogOut,
        group: "การทำงาน",
        keywords: "logout signout",
        run: () => {
          logout();
          router.replace("/login");
          setOpen(false);
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, router],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commands.filter((c) => {
      if (c.adminOnly && !hasRole(user?.role, ["ADMIN"])) return false;
      if (c.staffOnly && !hasRole(user?.role, ["ADMIN", "AGENT"])) return false;
      if (!q) return true;
      return (c.label + " " + (c.keywords ?? "")).toLowerCase().includes(q);
    });
  }, [commands, query, user]);

  useEffect(() => {
    if (active >= filtered.length) setActive(0);
  }, [filtered.length, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[active]?.run();
    }
  };

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const groups = ["ไปยังหน้า", "การทำงาน"] as const;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-[12vh]">
      <div className="fixed inset-0 bg-ink-950/50 backdrop-blur-sm animate-fade-in" onClick={() => setOpen(false)} />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-ink-200 bg-paper shadow-pop animate-scale-in">
        <div className="flex items-center gap-3 border-b border-ink-100 px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="ค้นหาหน้า หรือพิมพ์คำสั่ง..."
            className="flex-1 bg-transparent py-4 text-sm text-ink-900 placeholder:text-ink-400 outline-none"
          />
          <kbd className="hidden rounded border border-ink-200 px-1.5 py-0.5 text-[10px] text-ink-400 sm:block">
            ESC
          </kbd>
        </div>

        <div ref={listRef} className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-ink-400">ไม่พบคำสั่งที่ตรงกับ &quot;{query}&quot;</p>
          ) : (
            groups.map((group) => {
              const items = filtered.filter((c) => c.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="mb-1">
                  <p className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-400">
                    {group}
                  </p>
                  {items.map((c) => {
                    const idx = filtered.indexOf(c);
                    const Icon = c.icon;
                    return (
                      <button
                        key={c.id}
                        data-idx={idx}
                        onMouseEnter={() => setActive(idx)}
                        onClick={() => c.run()}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition",
                          active === idx ? "bg-brand-500/10 text-brand-700 dark:text-brand-300" : "text-ink-700",
                        )}
                      >
                        <Icon className={cn("h-4 w-4", active === idx ? "text-brand-600 dark:text-brand-400" : "text-ink-400")} />
                        <span className="flex-1">{c.label}</span>
                        {active === idx && <CornerDownLeft className="h-3.5 w-3.5 text-ink-400" />}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-ink-100 px-4 py-2.5 text-[11px] text-ink-400">
          <span className="flex items-center gap-2">
            <Nav /> เลื่อน
            <span className="mx-1">·</span>
            <kbd className="rounded border border-ink-200 px-1 py-0.5">↵</kbd> เลือก
          </span>
          <span className="flex items-center gap-1">
            KiraDesk
            <span className="font-semibold text-brand-500">AI</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function Nav() {
  return (
    <span className="inline-flex gap-1">
      <kbd className="rounded border border-ink-200 px-1 py-0.5">↑</kbd>
      <kbd className="rounded border border-ink-200 px-1 py-0.5">↓</kbd>
    </span>
  );
}
