"use client";

import { create } from "zustand";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastKind = "success" | "error" | "info";

interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastState {
  toasts: Toast[];
  push: (kind: ToastKind, message: string) => void;
  dismiss: (id: number) => void;
}

const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (kind, message) =>
    set((s) => {
      const id = Date.now() + Math.random();
      setTimeout(() => {
        set((cur) => ({ toasts: cur.toasts.filter((t) => t.id !== id) }));
      }, 4000);
      return { toasts: [...s.toasts, { id, kind, message }] };
    }),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Imperative helper usable from anywhere. */
export const toast = {
  success: (m: string) => useToastStore.getState().push("success", m),
  error: (m: string) => useToastStore.getState().push("error", m),
  info: (m: string) => useToastStore.getState().push("info", m),
};

const icons = {
  success: <CheckCircle2 className="h-5 w-5 text-brand-500" />,
  error: <XCircle className="h-5 w-5 text-red-500" />,
  info: <Info className="h-5 w-5 text-ink-500" />,
};

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-xl border bg-paper px-4 py-3 shadow-pop animate-fade-in",
            t.kind === "error" ? "border-red-200" : "border-ink-200",
          )}
        >
          <div className="mt-0.5 shrink-0">{icons[t.kind]}</div>
          <p className="flex-1 text-sm text-ink-800">{t.message}</p>
          <button
            onClick={() => dismiss(t.id)}
            className="shrink-0 text-ink-400 hover:text-ink-600"
            aria-label="ปิด"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
