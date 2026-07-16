"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { API_URL } from "@/lib/api";
import { getAccessToken, useAuthStore } from "@/store/auth";
import { toast } from "@/components/ui/toast";

interface NotificationPayload {
  id: string;
  title: string;
  body?: string | null;
  type?: string;
}

// The socket server lives at the API origin (without the "/api" prefix).
const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

/**
 * Opens an authenticated realtime connection and keeps React Query caches in
 * sync as server-side events arrive (notifications, ticket updates, SLA
 * escalations). Mounted once from the app shell.
 */
export function useRealtime() {
  const qc = useQueryClient();
  const token = useAuthStore((s) => s.accessToken);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token: getAccessToken() ?? token },
      transports: ["websocket"],
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on("notification", (n: NotificationPayload) => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.info(n.title);
    });

    socket.on("notification:count", () => {
      qc.invalidateQueries({ queryKey: ["notifications", "unread"] });
    });

    const refreshTickets = (payload?: { ticketId?: string }) => {
      qc.invalidateQueries({ queryKey: ["tickets"] });
      if (payload?.ticketId) {
        qc.invalidateQueries({ queryKey: ["ticket", payload.ticketId] });
      }
    };

    socket.on("ticket:updated", refreshTickets);
    socket.on("ticket:comment", (p: { ticketId: string }) => refreshTickets(p));
    socket.on("ticket:escalated", (p: { code?: string }) => {
      qc.invalidateQueries({ queryKey: ["tickets"] });
      if (p?.code) toast.error(`Ticket ${p.code} เกิน SLA แล้ว`);
    });

    return () => {
      socket.off();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, qc]);

  return socketRef;
}
