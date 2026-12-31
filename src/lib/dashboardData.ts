"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { MUTATED_EVENT } from "@/lib/apiClient";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import type {
  ActionLogEntry,
  Activity,
  Agent,
  BuildQueueItem,
  Lead,
  Metric,
  RevenueEntry,
  Task,
} from "@/lib/types";

/*
 * Live dashboard reads.
 *
 * Primary path: Supabase Realtime (postgres_changes) triggers a refetch.
 * Fallbacks, both always on: a 15s poll and an immediate refetch after any
 * UI mutation. That keeps the dashboard correct even before the Realtime
 * publication is enabled on a fresh Supabase project.
 */

type Row = Record<string, unknown>;

function str(row: Row, key: string, fallback = ""): string {
  const value = row[key];
  return typeof value === "string" ? value : fallback;
}

function optStr(row: Row, key: string): string | undefined {
  const value = row[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function num(row: Row, key: string, fallback = 0): number {
  const value = row[key];
  return typeof value === "number" ? value : fallback;
}

function optNum(row: Row, key: string): number | undefined {
  const value = row[key];
  return typeof value === "number" ? value : undefined;
}

function bool(row: Row, key: string): boolean {
  return row[key] === true;
}

/** ISO timestamp column -> epoch ms (the shape the template UI expects). */
function ts(row: Row, key: string): number {
  const value = row[key];
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return typeof value === "number" ? value : 0;
}

function optTs(row: Row, key: string): number | undefined {
  const value = ts(row, key);
  return value > 0 ? value : undefined;
}

export function mapAgent(row: Row): Agent {
  return {
    id: str(row, "id"),
    name: str(row, "name"),
    role: str(row, "role"),
    emoji: str(row, "emoji", "🤖"),
    avatarUrl: optStr(row, "avatar_url"),
    color: str(row, "color", "#10b981"),
    tier: str(row, "tier", "core") as Agent["tier"],
    status: str(row, "status", "idle") as Agent["status"],
    currentTask: str(row, "current_task"),
    lastSeen: ts(row, "last_seen"),
    lastHeartbeat: optTs(row, "last_heartbeat"),
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
  };
}

export function mapTask(row: Row): Task {
  return {
    id: str(row, "id"),
    title: str(row, "title"),
    description: str(row, "description"),
    status: str(row, "status", "inbox") as Task["status"],
    assignee: str(row, "assignee"),
    priority: str(row, "priority", "P1") as Task["priority"],
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
  };
}

export function mapActivity(row: Row): Activity {
  return {
    id: str(row, "id"),
    agent: str(row, "agent"),
    action: str(row, "action"),
    detail: optStr(row, "detail"),
    timestamp: ts(row, "occurred_at"),
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
  };
}

export function mapMetric(row: Row): Metric {
  return {
    id: str(row, "id"),
    key: str(row, "key"),
    value: num(row, "value"),
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
  };
}

export function mapRevenue(row: Row): RevenueEntry {
  const metadata = row["metadata"];
  return {
    id: str(row, "id"),
    date: str(row, "date"),
    amount: num(row, "amount"),
    product: str(row, "product"),
    source: str(row, "source"),
    stripePaymentId: optStr(row, "stripe_payment_id"),
    metadata:
      metadata !== null && typeof metadata === "object" && !Array.isArray(metadata)
        ? (metadata as RevenueEntry["metadata"])
        : undefined,
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
  };
}

export function mapBuildQueueItem(row: Row): BuildQueueItem {
  return {
    id: str(row, "id"),
    sourceId: str(row, "source_id"),
    title: str(row, "title"),
    description: str(row, "description"),
    priority: str(row, "priority", "P1") as BuildQueueItem["priority"],
    status: str(row, "status", "queued") as BuildQueueItem["status"],
    sortOrder: num(row, "sort_order"),
    sourceSection: optStr(row, "source_section"),
    priorityOverridden: bool(row, "priority_overridden"),
    statusOverridden: bool(row, "status_overridden"),
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
  };
}

export function mapLead(row: Row): Lead {
  return {
    id: str(row, "id"),
    name: str(row, "name"),
    company: optStr(row, "company"),
    email: optStr(row, "email"),
    phone: optStr(row, "phone"),
    source: str(row, "source", "other") as Lead["source"],
    status: str(row, "status", "new") as Lead["status"],
    lastContact: optTs(row, "last_contact_at"),
    nextAction: optStr(row, "next_action"),
    nextActionDate: optTs(row, "next_action_at"),
    notes: optStr(row, "notes"),
    value: optNum(row, "value"),
    assignee: optStr(row, "assignee"),
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
  };
}

export function mapActionLog(row: Row): ActionLogEntry {
  const autoVerify = row["auto_verify"];
  return {
    id: str(row, "id"),
    agent: str(row, "agent"),
    action: str(row, "action"),
    prediction: optStr(row, "prediction"),
    category: str(row, "category", "other") as ActionLogEntry["category"],
    status: str(row, "status", "pending") as ActionLogEntry["status"],
    outcome: optStr(row, "outcome"),
    lessonsLearned: optStr(row, "lessons_learned"),
    createdAt: ts(row, "created_at"),
    updatedAt: ts(row, "updated_at"),
    verifiedAt: optTs(row, "verified_at"),
    autoVerify:
      autoVerify !== null && typeof autoVerify === "object" && !Array.isArray(autoVerify)
        ? (autoVerify as ActionLogEntry["autoVerify"])
        : undefined,
  };
}

interface LiveTableOptions<T> {
  orderBy: string;
  ascending?: boolean;
  limit?: number;
  map: (row: Row) => T;
}

/**
 * Subscribe to one dashboard table. Returns undefined while the first load
 * is in flight (the template's loading state), then the mapped rows.
 */
export function useLiveTable<T>(
  table: string,
  options: LiveTableOptions<T>,
): T[] | undefined {
  const [rows, setRows] = useState<T[] | undefined>(undefined);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);
  const channelSuffix = useId().replace(/[^a-zA-Z0-9]/g, "");

  const refetch = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setRows([]);
      return;
    }
    const { orderBy, ascending = true, limit, map } = optionsRef.current;
    let query = supabase.from(table).select("*").order(orderBy, { ascending });
    if (limit !== undefined) query = query.limit(limit);
    const { data, error } = await query;
    if (error) {
      console.error(`Failed to load ${table}:`, error.message);
      setRows((previous) => previous ?? []);
      return;
    }
    setRows(((data ?? []) as Row[]).map(map));
  }, [table]);

  useEffect(() => {
    queueMicrotask(() => void refetch());

    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      ?.channel(`live-${table}-${channelSuffix}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => void refetch(),
      )
      .subscribe();

    const poll = setInterval(() => void refetch(), 15_000);
    const onMutated = () => void refetch();
    window.addEventListener(MUTATED_EVENT, onMutated);

    return () => {
      clearInterval(poll);
      window.removeEventListener(MUTATED_EVENT, onMutated);
      if (supabase && channel) void supabase.removeChannel(channel);
    };
  }, [table, channelSuffix, refetch]);

  return rows;
}

export function useAgents(): Agent[] | undefined {
  return useLiveTable("agents", { orderBy: "created_at", map: mapAgent });
}

/** Slug the Avatar Builder uses for a target (mirrors avatarBuilder.ts). */
export function avatarTargetIdForName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The Avatar Builder's public manifest (app-media/avatars/manifest.json):
 * target id -> current portrait URL. The dashboard merges this over the
 * agents table so a freshly generated portrait lands on the agent's card
 * without waiting for the agents.avatar_url column (migration
 * 202602080024). Fails silently to {} — cards fall back to emoji.
 */
export function useAvatarManifest(): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      const { data } = supabase.storage
        .from("app-media")
        .getPublicUrl("avatars/manifest.json");
      if (!data?.publicUrl) return;
      try {
        const response = await fetch(`${data.publicUrl}?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const parsed = (await response.json()) as Record<
          string,
          { currentUrl?: unknown }
        >;
        if (cancelled || !parsed || typeof parsed !== "object") return;
        const next: Record<string, string> = {};
        for (const [key, value] of Object.entries(parsed)) {
          if (typeof value?.currentUrl === "string" && value.currentUrl) {
            next[key] = value.currentUrl;
          }
        }
        if (!cancelled) setUrls(next);
      } catch {
        // Manifest missing (no avatars yet) or unreadable — emoji stays.
      }
    }
    void load();
    const poll = setInterval(() => void load(), 30_000);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, []);

  return urls;
}

export function useTasks(): Task[] | undefined {
  return useLiveTable("tasks", { orderBy: "created_at", map: mapTask });
}

/** Latest 100 activities, oldest first so the feed reads top-to-bottom. */
export function useActivities(): Activity[] | undefined {
  const rows = useLiveTable("activities", {
    orderBy: "occurred_at",
    ascending: false,
    limit: 100,
    map: mapActivity,
  });
  return rows === undefined ? undefined : [...rows].reverse();
}

export function useMetrics(): Metric[] | undefined {
  return useLiveTable("metrics", { orderBy: "key", map: mapMetric });
}

export function useRevenue(): RevenueEntry[] | undefined {
  return useLiveTable("revenue", {
    orderBy: "date",
    ascending: false,
    limit: 1000,
    map: mapRevenue,
  });
}

export function useBuildQueue(): BuildQueueItem[] | undefined {
  return useLiveTable("build_queue_items", {
    orderBy: "sort_order",
    map: mapBuildQueueItem,
  });
}

export function useLeads(): Lead[] | undefined {
  return useLiveTable("leads", {
    orderBy: "created_at",
    ascending: false,
    map: mapLead,
  });
}

export function useActionLogs(): ActionLogEntry[] | undefined {
  return useLiveTable("action_logs", {
    orderBy: "created_at",
    ascending: false,
    limit: 200,
    map: mapActionLog,
  });
}
