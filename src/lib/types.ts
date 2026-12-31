export type AgentTier = "wild5" | "core" | "specialist";
export type AgentStatus = "idle" | "active" | "sleeping" | "error";
export type TaskStatus = "inbox" | "in_progress" | "review" | "done" | "blocked";
export type Priority = "P0" | "P1" | "P2";
export type QueueStatus = "queued" | "in_progress" | "shipped";
export type LeadSource = "cold_outreach" | "inbound" | "referral" | "other";
export type LeadStatus =
  | "new"
  | "contacted"
  | "replied"
  | "meeting"
  | "proposal"
  | "won"
  | "lost"
  | "nurture";
export type ActionCategory = "outreach" | "content" | "code" | "research" | "other";
export type ActionStatus = "pending" | "success" | "failure" | "partial" | "unknown";

export interface Agent {
  id: string;
  name: string;
  role: string;
  emoji: string;
  /** Portrait from the Avatar Builder (app-media avatars/ manifest, or
   *  the agents.avatar_url column once migration 202602080024 lands).
   *  When set, the card shows the portrait instead of the emoji. */
  avatarUrl?: string;
  color: string;
  tier: AgentTier;
  status: AgentStatus;
  currentTask: string;
  lastSeen: number;
  lastHeartbeat?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  assignee: string;
  priority: Priority;
  createdAt: number;
  updatedAt: number;
}

export interface Activity {
  id: string;
  agent: string;
  action: string;
  detail?: string;
  timestamp: number;
  createdAt: number;
  updatedAt: number;
}

export interface Metric {
  id: string;
  key: string;
  value: number;
  createdAt: number;
  updatedAt: number;
}

export interface RevenueEntry {
  id: string;
  date: string;
  /** Amount in cents, matching the original template. */
  amount: number;
  product: string;
  source: string;
  stripePaymentId?: string;
  metadata?: {
    customer?: string;
    subscription?: string;
    currency?: string;
  };
  createdAt: number;
  updatedAt: number;
}

export interface BuildQueueItem {
  id: string;
  sourceId: string;
  title: string;
  description: string;
  priority: Priority;
  status: QueueStatus;
  sortOrder: number;
  sourceSection?: string;
  priorityOverridden: boolean;
  statusOverridden: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Lead {
  id: string;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  source: LeadSource;
  status: LeadStatus;
  lastContact?: number;
  nextAction?: string;
  nextActionDate?: number;
  notes?: string;
  /** Pipeline value in cents, matching the original template. */
  value?: number;
  assignee?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ActionLogEntry {
  id: string;
  agent: string;
  action: string;
  prediction?: string;
  category: ActionCategory;
  status: ActionStatus;
  outcome?: string;
  lessonsLearned?: string;
  createdAt: number;
  updatedAt: number;
  verifiedAt?: number;
  autoVerify?: {
    type: "email_reply" | "stripe_payment" | "twitter_engagement" | "manual";
    checkAfterMs: number;
  };
}
