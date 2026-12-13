import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseServer";

/**
 * End-of-Day Run data layer (see docs/END_OF_DAY_RUN.md).
 *
 * Real: today's activities (chronological), task counts by status, metrics,
 * agent heartbeat rollup, pending action-log verifications — all read live
 * from the Supabase dashboard tables.
 *
 * Stubbed by design: lessons (GREEN/YELLOW/RED), the decisions narrative,
 * and memory-save confirmations are written by the agent/human during the
 * run. The routes expose those slots; they never invent the narrative.
 */

export interface DaySummary {
  date: string;
  chronological: { at: string; agent: string; action: string; detail?: string }[];
  tasks: Record<string, number>;
  metrics: { key: string; value: number }[];
  agents: {
    total: number;
    byStatus: Record<string, number>;
    byTier: Record<string, number>;
    staleHeartbeats: string[];
  };
  pendingVerifications: number;
  lessons: { green: string[]; yellow: string[]; red: string[]; note: string };
  decisions: { items: string[]; note: string };
  memorySaveConfirmations: { item: string; confirmed: boolean }[];
  healthCheck: { system: string; status: "ok" | "warn" | "fail"; detail: string }[];
}

const STALE_HEARTBEAT_MS = 24 * 60 * 60 * 1000;

export async function buildDaySummary(): Promise<DaySummary> {
  const supabase = getSupabaseAdmin();
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const [activities, tasks, metrics, agents, pending] = await Promise.all([
    supabase
      .from("activities")
      .select("agent,action,detail,occurred_at")
      .gte("occurred_at", startOfDay.toISOString())
      .order("occurred_at", { ascending: true })
      .limit(200),
    supabase.from("tasks").select("status"),
    supabase.from("metrics").select("key,value").order("key"),
    supabase.from("agents").select("name,status,tier,last_heartbeat"),
    supabase
      .from("action_logs")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);
  for (const result of [activities, tasks, metrics, agents, pending]) {
    if (result.error) throw new Error(result.error.message);
  }

  const countBy = (rows: Record<string, unknown>[] | null, field: string) => {
    const counts: Record<string, number> = {};
    for (const row of rows ?? []) {
      const key = String(row[field] ?? "unknown");
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  };

  const agentRows = (agents.data ?? []) as Record<string, unknown>[];
  const staleHeartbeats = agentRows
    .filter((row) => {
      const heartbeat = row.last_heartbeat
        ? new Date(String(row.last_heartbeat)).getTime()
        : NaN;
      return Number.isNaN(heartbeat) || now.getTime() - heartbeat > STALE_HEARTBEAT_MS;
    })
    .map((row) => String(row.name));

  return {
    date: startOfDay.toISOString().slice(0, 10),
    chronological: ((activities.data ?? []) as Record<string, unknown>[]).map(
      (row) => ({
        at: String(row.occurred_at),
        agent: String(row.agent),
        action: String(row.action),
        detail: row.detail ? String(row.detail) : undefined,
      }),
    ),
    tasks: countBy(tasks.data as Record<string, unknown>[] | null, "status"),
    metrics: ((metrics.data ?? []) as Record<string, unknown>[]).map((row) => ({
      key: String(row.key),
      value: Number(row.value ?? 0),
    })),
    agents: {
      total: agentRows.length,
      byStatus: countBy(agentRows, "status"),
      byTier: countBy(agentRows, "tier"),
      staleHeartbeats,
    },
    pendingVerifications: pending.count ?? 0,
    lessons: {
      green: [],
      yellow: [],
      red: [],
      note: "Written by the agent during the End-of-Day Run; not auto-generated.",
    },
    decisions: {
      items: [],
      note: "Written by the agent during the End-of-Day Run; not auto-generated.",
    },
    memorySaveConfirmations: [
      "Long-term memory saved (store + tags named)",
      "Supabase memory bank updated (which one named)",
      "Obsidian Daily entry + People/Decisions/Lessons updated",
      "Mistakes logged to regressions.md",
      "State files updated (state.md, MEMORY.md Situation Room)",
      "Task queue closed out / re-prioritised",
    ].map((item) => ({ item, confirmed: false })),
    healthCheck: [
      {
        system: "Supabase dashboard tables",
        status: "ok",
        detail: "Reachable and readable at summary time",
      },
      {
        system: "Agent heartbeats",
        status: staleHeartbeats.length === 0 ? "ok" : "warn",
        detail:
          staleHeartbeats.length === 0
            ? "All agents heartbeated within 24h"
            : `${staleHeartbeats.length} agent(s) without a heartbeat in 24h`,
      },
      {
        system: "Pending verifications",
        status: (pending.count ?? 0) === 0 ? "ok" : "warn",
        detail: `${pending.count ?? 0} action(s) awaiting outcome verification`,
      },
      {
        system: "Memory sync (Supabase + Obsidian)",
        status: "warn",
        detail: "Confirmed by the agent during the run; not checked by this route",
      },
    ],
  };
}
