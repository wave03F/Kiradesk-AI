"use client";

import { useState } from "react";
import { Bot, FileText, TicketPlus, ChevronDown, ChevronUp } from "lucide-react";
import type { Message } from "@/lib/types";
import { Avatar } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

export function MessageBubble({
  message,
  onCreateTicket,
}: {
  message: Message;
  onCreateTicket?: (content: string) => void;
}) {
  const { user } = useAuth();
  const [showSources, setShowSources] = useState(false);
  const isUser = message.role === "USER";
  const sources = message.sources ?? [];

  return (
    <div className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}>
      {isUser ? (
        <Avatar name={user?.name} src={user?.avatarUrl} size={34} />
      ) : (
        <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
          <Bot className="h-[18px] w-[18px]" />
        </div>
      )}

      <div className={cn("flex max-w-[78%] flex-col gap-2", isUser ? "items-end" : "items-start")}>
        <div
          className={cn(
            "whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "rounded-tr-sm bg-brand-500 text-white"
              : "rounded-tl-sm border border-ink-200 bg-paper text-ink-800",
          )}
        >
          {message.content}
        </div>

        {!isUser && sources.length > 0 && (
          <div className="w-full">
            <button
              onClick={() => setShowSources((v) => !v)}
              className="flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-ink-700"
            >
              <FileText className="h-3.5 w-3.5" />
              อ้างอิงจากฐานความรู้ ({sources.length})
              {showSources ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showSources && (
              <div className="mt-2 space-y-2">
                {sources.map((s, i) => (
                  <div key={s.id || i} className="rounded-xl border border-ink-200 bg-ink-50 px-3 py-2">
                    {s.title && <p className="text-xs font-semibold text-ink-700">{s.title}</p>}
                    <p className="mt-0.5 line-clamp-3 text-xs text-ink-500">{s.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!isUser && onCreateTicket && (
          <button
            onClick={() => onCreateTicket(message.content)}
            className="flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            <TicketPlus className="h-3.5 w-3.5" />
            เปิด Ticket จากคำตอบนี้
          </button>
        )}
      </div>
    </div>
  );
}
