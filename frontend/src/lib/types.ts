// Shared types mirroring the KiraDesk NestJS backend contracts.

export type UserRole = "ADMIN" | "AGENT" | "USER";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "PENDING" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type MessageRole = "USER" | "ASSISTANT" | "SYSTEM";

export interface Department {
  id: string;
  name: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string | null;
  isActive: boolean;
  departmentId?: string | null;
  department?: Department | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface KnowledgeSource {
  id: string;
  knowledgeId?: string;
  title?: string;
  content: string;
  score?: number;
}

export interface Knowledge {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  sourceType: string;
  sourceUrl?: string | null;
  fileKey?: string | null;
  authorId?: string | null;
  author?: Pick<User, "id" | "name"> | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { chunks: number };
}

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  sources?: KnowledgeSource[] | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages?: Message[];
  _count?: { messages: number };
}

export interface SendMessageResult {
  conversationId: string;
  message: Message;
}

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string;
  author?: Pick<User, "id" | "name" | "role">;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface TicketHistoryEntry {
  id: string;
  field: string;
  oldValue?: string | null;
  newValue?: string | null;
  changedBy?: string | null;
  createdAt: string;
}

export interface Ticket {
  id: string;
  code: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  aiSummary?: string | null;
  aiSuggestion?: string | null;
  requesterId: string;
  requester?: Pick<User, "id" | "name" | "email">;
  assigneeId?: string | null;
  assignee?: Pick<User, "id" | "name"> | null;
  departmentId?: string | null;
  department?: Department | null;
  conversationId?: string | null;
  slaDueAt?: string | null;
  firstResponseAt?: string | null;
  escalated?: boolean;
  csatRating?: number | null;
  csatComment?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  comments?: Comment[];
  history?: TicketHistoryEntry[];
}

export interface SimilarTicket {
  id: string;
  code: string;
  title: string;
  status: TicketStatus;
  category: string;
  similarity: number;
}

export interface CannedResponse {
  id: string;
  title: string;
  body: string;
  category: string;
  shortcut?: string | null;
  createdById?: string | null;
  createdBy?: Pick<User, "id" | "name"> | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardOverview {
  ticketsToday: number;
  openTickets: number;
  resolvedTickets: number;
  avgResolveHours: number;
  totalKnowledge: number;
  totalUsers: number;
  aiAccuracy: number | null;
  userSatisfaction: number | null;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface TopProblem {
  category: string;
  priority: TicketPriority;
  count: number;
}

export interface StatusCount {
  status: TicketStatus;
  count: number;
}

export interface TrendPoint {
  date: string;
  count: number;
}

export interface KnowledgeUsage {
  title: string;
  count: number;
}

export interface ResolutionByCategory {
  category: string;
  avgHours: number;
  total: number;
}

export interface CsatSummary {
  average: number | null;
  responses: number;
  satisfaction: number | null;
  distribution: { rating: number; count: number }[];
}

export interface RoleDistribution {
  role: UserRole;
  count: number;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  userId?: string | null;
  user?: Pick<User, "id" | "name"> | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ClassifyResult {
  category: string;
  priority: TicketPriority;
  summary?: string;
}
