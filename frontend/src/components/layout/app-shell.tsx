"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { useRequireAuth } from "@/hooks/use-auth";
import { useRealtime } from "@/hooks/use-realtime";
import { PageLoader } from "@/components/ui/misc";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

// Command palette is only needed on Ctrl+K — load it lazily, no SSR.
const CommandPalette = dynamic(
  () => import("@/components/command-palette").then((m) => m.CommandPalette),
  { ssr: false },
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useRequireAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  useRealtime();

  if (!hydrated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-50">
        <PageLoader label="กำลังตรวจสอบสิทธิ์..." />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-ink-50">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      </div>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-950/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full animate-fade-in">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className={cn("mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6 lg:px-8")}>
          {/* keyed on route so each page gets a fresh enter animation */}
          <div key={pathname} className="animate-slide-up">
            {children}
          </div>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
