"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "./nav-items";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();

  const items = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-ink-200/60 bg-paper">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-ai-violet text-white shadow-glow">
          <Icon name="smart_toy" fill size={20} />
        </div>
        <div className="leading-tight">
          <p className="text-[16px] font-black tracking-tight text-ink-900">
            KiraDesk <span className="ai-text-gradient">AI</span>
          </p>
          <p className="mt-0.5 text-[10px] uppercase tracking-widest text-ink-400">
            Enterprise Support
          </p>
        </div>
      </div>

      <nav className="mt-2 flex-1 space-y-1.5 px-3 py-2">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2 text-sm transition-all active:scale-95",
                active
                  ? "border-l-2 border-brand-600 bg-brand-500/10 font-bold text-brand-700 shadow-sm dark:text-brand-300"
                  : "font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900",
              )}
            >
              {active && (
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-500/10 to-transparent" />
              )}
              <Icon
                name={item.icon}
                fill={active}
                size={20}
                className={cn(
                  "relative z-10 transition-transform group-hover:scale-110",
                  active ? "text-brand-700 icon-glow dark:text-brand-300" : "text-ink-400",
                )}
              />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-ink-200/60 px-5 py-4">
        <p className="font-mono text-[10px] uppercase tracking-widest text-ink-400">KiraDesk AI v0.1.0</p>
      </div>
    </aside>
  );
}
