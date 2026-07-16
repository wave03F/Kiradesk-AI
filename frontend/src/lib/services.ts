import { api } from "./api";
import type {
  AuthResponse,
  AuditEntry,
  CannedResponse,
  CategoryCount,
  Comment as TicketComment,
  ClassifyResult,
  Conversation,
  CsatSummary,
  SimilarTicket,
  DashboardOverview,
  Knowledge,
  KnowledgeSource,
  KnowledgeUsage,
  NotificationItem,
  ResolutionByCategory,
  RoleDistribution,
  SendMessageResult,
  StatusCount,
  Ticket,
  TicketPriority,
  TicketStatus,
  TopProblem,
  TrendPoint,
  User,
  UserRole,
} from "./types";

/* ---------------------------------- Auth --------------------------------- */
export const authService = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }).then((r) => r.data),
  register: (payload: { email: string; password: string; name: string; departmentId?: string }) =>
    api.post<AuthResponse>("/auth/register", payload).then((r) => r.data),
  me: () => api.get<User>("/auth/me").then((r) => r.data),
};

/* ---------------------------------- Users -------------------------------- */
export const usersService = {
  list: (search?: string) =>
    api.get<User[]>("/users", { params: { search } }).then((r) => r.data),
  get: (id: string) => api.get<User>(`/users/${id}`).then((r) => r.data),
  updateProfile: (payload: { name?: string; avatarUrl?: string }) =>
    api.patch<User>("/users/profile/me", payload).then((r) => r.data),
  updateRole: (id: string, role: UserRole) =>
    api.patch<User>(`/users/${id}/role`, { role }).then((r) => r.data),
  setActive: (id: string, isActive: boolean) =>
    api.patch<User>(`/users/${id}/active`, { isActive }).then((r) => r.data),
};

/* ---------------------------------- Roles -------------------------------- */
export const rolesService = {
  list: () => api.get<{ role: UserRole; label: string }[]>("/roles").then((r) => r.data),
  distribution: () =>
    api.get<RoleDistribution[]>("/roles/distribution").then((r) => r.data),
};

/* ----------------------------------- AI ---------------------------------- */
export const aiService = {
  provider: () => api.get<{ provider: string }>("/ai/provider").then((r) => r.data),
  ask: (question: string) =>
    api.post<{ answer: string }>("/ai/ask", { question }).then((r) => r.data),
  summarize: (text: string) =>
    api.post<{ result: string }>("/ai/summarize", { text }).then((r) => r.data),
  translate: (text: string, target?: string) =>
    api.post<{ result: string }>("/ai/translate", { text, target }).then((r) => r.data),
  sop: (text: string) =>
    api.post<{ result: string }>("/ai/sop", { text }).then((r) => r.data),
  faq: (text: string) =>
    api.post<{ result: string }>("/ai/faq", { text }).then((r) => r.data),
  classify: (text: string) =>
    api.post<ClassifyResult>("/ai/classify", { text }).then((r) => r.data),
};

/* ---------------------------------- Chat --------------------------------- */
export const chatService = {
  conversations: () =>
    api.get<Conversation[]>("/chat/conversations").then((r) => r.data),
  conversation: (id: string) =>
    api.get<Conversation>(`/chat/conversations/${id}`).then((r) => r.data),
  deleteConversation: (id: string) =>
    api.delete(`/chat/conversations/${id}`).then((r) => r.data),
  send: (payload: { conversationId?: string; message: string; useKnowledge?: boolean }) =>
    api.post<SendMessageResult>("/chat/message", payload).then((r) => r.data),
  escalate: (conversationId: string) =>
    api.post<Ticket>(`/chat/conversations/${conversationId}/escalate`).then((r) => r.data),
};

/* -------------------------------- Knowledge ------------------------------- */
export const knowledgeService = {
  list: (params?: { search?: string; category?: string }) =>
    api.get<Knowledge[]>("/knowledge", { params }).then((r) => r.data),
  categories: () => api.get<CategoryCount[]>("/knowledge/categories").then((r) => r.data),
  search: (q: string) =>
    api.get<KnowledgeSource[]>("/knowledge/search", { params: { q } }).then((r) => r.data),
  get: (id: string) => api.get<Knowledge>(`/knowledge/${id}`).then((r) => r.data),
  create: (payload: { title: string; content: string; category?: string; tags?: string[] }) =>
    api.post<Knowledge>("/knowledge", payload).then((r) => r.data),
  update: (id: string, payload: Partial<Knowledge>) =>
    api.patch<Knowledge>(`/knowledge/${id}`, payload).then((r) => r.data),
  remove: (id: string) => api.delete(`/knowledge/${id}`).then((r) => r.data),
  uploadPdf: (file: File, meta: { title?: string; category?: string }) => {
    const form = new FormData();
    form.append("file", file);
    if (meta.title) form.append("title", meta.title);
    if (meta.category) form.append("category", meta.category);
    return api
      .post<Knowledge>("/knowledge/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
};

/* --------------------------------- Tickets -------------------------------- */
export const ticketService = {
  create: (payload: { title: string; description: string; autoClassify?: boolean }) =>
    api.post<Ticket>("/tickets", payload).then((r) => r.data),
  list: (params?: { status?: TicketStatus; priority?: TicketPriority; category?: string; mine?: string }) =>
    api.get<Ticket[]>("/tickets", { params }).then((r) => r.data),
  get: (id: string) => api.get<Ticket>(`/tickets/${id}`).then((r) => r.data),
  aiSuggest: (id: string) =>
    api.get<{ suggestion: string }>(`/tickets/${id}/ai-suggest`).then((r) => r.data),
  similar: (id: string) =>
    api.get<SimilarTicket[]>(`/tickets/${id}/similar`).then((r) => r.data),
  checkDuplicates: (payload: { title: string; description?: string }) =>
    api.post<SimilarTicket[]>("/tickets/check-duplicates", payload).then((r) => r.data),
  update: (
    id: string,
    payload: { status?: TicketStatus; priority?: TicketPriority; category?: string; assigneeId?: string },
  ) => api.patch<Ticket>(`/tickets/${id}`, payload).then((r) => r.data),
  addComment: (id: string, payload: { body: string; isInternal?: boolean }) =>
    api.post<TicketComment>(`/tickets/${id}/comments`, payload).then((r) => r.data),
  submitCsat: (id: string, payload: { rating: number; comment?: string }) =>
    api.post<{ rating: number; comment?: string }>(`/tickets/${id}/csat`, payload).then((r) => r.data),
};

/* ----------------------------- Canned responses -------------------------- */
export const cannedResponseService = {
  list: (params?: { search?: string; category?: string }) =>
    api.get<CannedResponse[]>("/canned-responses", { params }).then((r) => r.data),
  create: (payload: { title: string; body: string; category?: string; shortcut?: string }) =>
    api.post<CannedResponse>("/canned-responses", payload).then((r) => r.data),
  update: (id: string, payload: Partial<CannedResponse>) =>
    api.patch<CannedResponse>(`/canned-responses/${id}`, payload).then((r) => r.data),
  remove: (id: string) => api.delete(`/canned-responses/${id}`).then((r) => r.data),
};

/* -------------------------------- Dashboard ------------------------------- */
export const dashboardService = {
  overview: () => api.get<DashboardOverview>("/dashboard/overview").then((r) => r.data),
  topCategories: () =>
    api.get<CategoryCount[]>("/dashboard/top-categories").then((r) => r.data),
  topProblems: () => api.get<TopProblem[]>("/dashboard/top-problems").then((r) => r.data),
  statusBreakdown: () =>
    api.get<StatusCount[]>("/dashboard/status-breakdown").then((r) => r.data),
};

/* -------------------------------- Analytics ------------------------------- */
export const analyticsService = {
  ticketTrend: (days = 14) =>
    api.get<TrendPoint[]>("/analytics/ticket-trend", { params: { days } }).then((r) => r.data),
  knowledgeUsage: () =>
    api.get<KnowledgeUsage[]>("/analytics/knowledge-usage").then((r) => r.data),
  resolutionByCategory: () =>
    api.get<ResolutionByCategory[]>("/analytics/resolution-by-category").then((r) => r.data),
  csat: () => api.get<CsatSummary>("/analytics/csat").then((r) => r.data),
};

/* ------------------------------ Notifications ----------------------------- */
export const notificationService = {
  list: () => api.get<NotificationItem[]>("/notifications").then((r) => r.data),
  unreadCount: () =>
    api.get<{ count: number }>("/notifications/unread-count").then((r) => r.data),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch("/notifications/read-all").then((r) => r.data),
};

/* ---------------------------------- Audit -------------------------------- */
export const auditService = {
  list: (params?: { entity?: string; limit?: number }) =>
    api.get<AuditEntry[]>("/audit", { params }).then((r) => r.data),
};
