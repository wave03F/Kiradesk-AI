"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Bot,
  Plus,
  Send,
  Sparkles,
  Trash2,
  MessageSquareText,
  Database,
  LifeBuoy,
} from "lucide-react";
import { chatService, aiService } from "@/lib/services";
import { apiError } from "@/lib/api";
import type { Conversation, Message } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Spinner, TypingDots } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { MessageBubble } from "./message-bubble";

const SUGGESTIONS = [
  "เครื่องพิมพ์ขึ้น Offline แก้ยังไง",
  "รีเซ็ตรหัสผ่าน Microsoft 365 อย่างไร",
  "เชื่อมต่อ VPN บริษัทไม่ได้ ทำอย่างไร",
  "Outlook ไม่ซิงค์อีเมล แก้ปัญหาเบื้องต้น",
];

export default function ChatPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Message[]>([]); // optimistic local messages
  const [input, setInput] = useState("");
  const [useKnowledge, setUseKnowledge] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [] } = useQuery({
    queryKey: ["conversations"],
    queryFn: chatService.conversations,
  });

  const { data: provider } = useQuery({
    queryKey: ["ai-provider"],
    queryFn: aiService.provider,
    staleTime: Infinity,
  });

  const { data: activeConversation, isFetching: loadingConversation } = useQuery({
    queryKey: ["conversation", activeId],
    queryFn: () => chatService.conversation(activeId as string),
    enabled: !!activeId,
  });

  // Base messages from the loaded conversation, plus any optimistic drafts
  // that haven't been persisted/refetched yet.
  const baseMessages: Message[] = activeId ? activeConversation?.messages ?? [] : [];
  const messages: Message[] = [...baseMessages, ...draft];

  const sendMutation = useMutation({
    mutationFn: chatService.send,
    onSuccess: async (res) => {
      qc.invalidateQueries({ queryKey: ["conversations"] });
      if (activeId) {
        // refetch the current conversation, then drop the optimistic draft
        await qc.invalidateQueries({ queryKey: ["conversation", activeId] });
        setDraft([]);
      } else {
        // switch to the newly created conversation and load it, then clear draft
        setActiveId(res.conversationId);
        await qc.invalidateQueries({ queryKey: ["conversation", res.conversationId] });
        setDraft([]);
      }
    },
    onError: (err) => {
      toast.error(apiError(err));
      // roll back the optimistic user message on failure
      setDraft((d) => d.slice(0, -1));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: chatService.deleteConversation,
    onSuccess: (_res, id) => {
      qc.invalidateQueries({ queryKey: ["conversations"] });
      if (activeId === id) {
        setActiveId(null);
        setDraft([]);
      }
      toast.success("ลบการสนทนาแล้ว");
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, sendMutation.isPending]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendMutation.isPending) return;

    // show the user's message immediately for both new and existing chats
    setDraft((d) => [
      ...d,
      {
        id: `tmp-${Date.now()}`,
        conversationId: activeId ?? "",
        role: "USER",
        content: trimmed,
        createdAt: new Date().toISOString(),
      },
    ]);
    sendMutation.mutate({
      conversationId: activeId ?? undefined,
      message: trimmed,
      useKnowledge,
    });
    setInput("");
  };

  const startNew = () => {
    setActiveId(null);
    setDraft([]);
    setInput("");
  };

  const createTicketFrom = (content: string) => {
    const params = new URLSearchParams({ description: content });
    router.push(`/tickets/new?${params.toString()}`);
  };

  const escalateMutation = useMutation({
    mutationFn: (conversationId: string) => chatService.escalate(conversationId),
    onSuccess: (ticket) => {
      toast.success(`สร้าง Ticket ${ticket.code} แล้ว`);
      router.push(`/tickets/${ticket.id}`);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Conversation list */}
      <div className="hidden w-72 shrink-0 flex-col overflow-hidden rounded-2xl border border-ink-200 bg-paper md:flex">
        <div className="p-3">
          <Button onClick={startNew} className="w-full">
            <Plus className="h-4 w-4" />
            การสนทนาใหม่
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {conversations.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-ink-400">ยังไม่มีการสนทนา</p>
          ) : (
            conversations.map((c: Conversation) => (
              <div
                key={c.id}
                onClick={() => {
                  setActiveId(c.id);
                  setDraft([]);
                }}
                className={cn(
                  "group flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 transition",
                  activeId === c.id ? "bg-brand-50" : "hover:bg-ink-50",
                )}
              >
                <MessageSquareText
                  className={cn(
                    "h-4 w-4 shrink-0",
                    activeId === c.id ? "text-brand-600" : "text-ink-400",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-sm font-medium",
                      activeId === c.id ? "text-brand-700" : "text-ink-700",
                    )}
                  >
                    {c.title}
                  </p>
                  <p className="truncate text-xs text-ink-400">{timeAgo(c.updatedAt)}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMutation.mutate(c.id);
                  }}
                  className="shrink-0 text-ink-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                  aria-label="ลบ"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-ink-200 bg-ink-50">
        <div className="flex items-center justify-between border-b border-ink-200 bg-paper px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-white">
              <Bot className="h-[18px] w-[18px]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink-900">ผู้ช่วย AI</p>
              <p className="text-xs text-ink-400">
                Provider: <span className="text-brand-600">{provider?.provider ?? "..."}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {activeId && messages.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => escalateMutation.mutate(activeId)}
                loading={escalateMutation.isPending}
              >
                <LifeBuoy className="h-4 w-4" />
                <span className="hidden sm:inline">แจ้งเป็น Ticket</span>
              </Button>
            )}
            <button
              onClick={startNew}
              className="rounded-lg p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-600 md:hidden"
              aria-label="การสนทนาใหม่"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto p-5">
          {messages.length === 0 && !loadingConversation ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-white">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-ink-900">สวัสดี ให้ช่วยอะไรดี?</h2>
              <p className="mt-1 max-w-sm text-sm text-ink-500">
                ถามปัญหา IT ได้เลย ผู้ช่วยจะค้นจากฐานความรู้และช่วยแนะนำวิธีแก้ไข
              </p>
              <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-xl border border-ink-200 bg-paper px-4 py-3 text-left text-sm text-ink-700 transition hover:border-brand-300 hover:bg-brand-50/50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((m) => (
                <MessageBubble key={m.id} message={m} onCreateTicket={createTicketFrom} />
              ))}
              {sendMutation.isPending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-brand-500 text-white">
                    <Bot className="h-[18px] w-[18px]" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-ink-200 bg-paper px-4 py-3 text-ink-400">
                    <TypingDots />
                    <span className="text-sm">กำลังคิด...</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-ink-200 bg-paper p-3">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="พิมพ์คำถามของคุณ... (Enter เพื่อส่ง, Shift+Enter ขึ้นบรรทัดใหม่)"
                className="max-h-32 w-full resize-none rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <Button
              onClick={() => send(input)}
              disabled={!input.trim() || sendMutation.isPending}
              className="h-11 px-4"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-2 flex items-center justify-between px-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-500">
              <input
                type="checkbox"
                checked={useKnowledge}
                onChange={(e) => setUseKnowledge(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-ink-300 text-brand-500 focus:ring-brand-400"
              />
              <Database className="h-3.5 w-3.5" />
              ใช้ฐานความรู้ (RAG)
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
