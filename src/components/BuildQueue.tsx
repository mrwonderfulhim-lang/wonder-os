"use client";

import { useCallback, useMemo, useState } from "react";
import { mutate } from "@/lib/apiClient";
import { useBuildQueue } from "@/lib/dashboardData";
import type { BuildQueueItem } from "@/lib/types";

type QueuePriority = "P0" | "P1" | "P2";
type QueueStatus = "queued" | "in_progress" | "shipped";
type SyncState = "idle" | "syncing" | "ready" | "error";

const statusStyles: Record<QueueStatus, string> = {
  queued: "text-slate-300 border-slate-400/30 bg-slate-500/10",
  in_progress: "text-amber-300 border-amber-400/30 bg-amber-500/10",
  shipped: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10",
};

const priorityStyles: Record<QueuePriority, string> = {
  P0: "text-red-300 border-red-400/30 bg-red-500/10",
  P1: "text-amber-300 border-amber-400/30 bg-amber-500/10",
  P2: "text-cyan-300 border-cyan-400/30 bg-cyan-500/10",
};

const priorityOrder: Record<QueuePriority, number> = { P0: 0, P1: 1, P2: 2 };
const statusOrder: Record<QueueStatus, number> = {
  queued: 0,
  in_progress: 1,
  shipped: 2,
};

export function BuildQueue() {
  const queueItems = useBuildQueue();

  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [syncMessage, setSyncMessage] = useState<string>("");
  const [selectedPriority, setSelectedPriority] = useState<"all" | QueuePriority>("all");
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  // The queue lives in Supabase now. "Sync" re-reads it through the API
  // route; external sources push updates via POST /api/build-queue
  // (x-api-key), which preserves manual priority/status overrides.
  const syncQueue = useCallback(async () => {
    setSyncState("syncing");
    setSyncMessage("");
    try {
      const response = await fetch("/api/build-queue", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Queue sync failed (${response.status})`);
      }
      const items = (await response.json()) as unknown[];
      setSyncState("ready");
      setSyncMessage(`Synced ${items.length} queue items from Supabase`);
    } catch (error) {
      console.error("Failed to sync build queue:", error);
      setSyncState("error");
      setSyncMessage("Unable to read build queue from Supabase");
    }
  }, []);

  const sortedItems = useMemo<BuildQueueItem[]>(() => {
    return [...(queueItems ?? [])].sort((a, b) => {
      const statusDiff = statusOrder[a.status] - statusOrder[b.status];
      if (statusDiff !== 0) return statusDiff;
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return a.sortOrder - b.sortOrder;
    });
  }, [queueItems]);

  const filteredItems = useMemo(() => {
    if (selectedPriority === "all") return sortedItems;
    return sortedItems.filter((item) => item.priority === selectedPriority);
  }, [sortedItems, selectedPriority]);

  const counts = {
    queued: sortedItems.filter((item) => item.status === "queued").length,
    inProgress: sortedItems.filter((item) => item.status === "in_progress").length,
    shipped: sortedItems.filter((item) => item.status === "shipped").length,
  };

  const lastUpdatedAt = sortedItems.reduce<number | null>(
    (latest, item) => (latest === null || item.updatedAt > latest ? item.updatedAt : latest),
    null,
  );
  const lastUpdatedLabel = lastUpdatedAt
    ? new Date(lastUpdatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : "--";

  const handlePriorityChange = async (itemId: string, priority: QueuePriority) => {
    setBusyItemId(itemId);
    try {
      await mutate("/api/ui/build-queue", "PATCH", { id: itemId, priority });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleStatusChange = async (itemId: string, status: QueueStatus) => {
    setBusyItemId(itemId);
    try {
      await mutate("/api/ui/build-queue", "PATCH", { id: itemId, status });
    } finally {
      setBusyItemId(null);
    }
  };

  if (queueItems === undefined && syncState !== "error") {
    return (
      <div className="space-y-3">
        <h2 className="font-mono text-sm text-emerald-500 tracking-widest uppercase">Build Queue</h2>
        <div className="text-[#525252] font-mono text-xs">Loading queue data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-sm text-emerald-500 tracking-widest uppercase">Build Queue</h2>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[#737373]">LAST SYNC {lastUpdatedLabel}</span>
          <button
            onClick={() => void syncQueue()}
            disabled={syncState === "syncing"}
            className="px-3 py-1 border border-[#2a2a2a] rounded font-mono text-xs text-[#b5b5b5] hover:text-white hover:border-[#525252] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {syncState === "syncing" ? "SYNCING..." : "SYNC NOW"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="border border-slate-400/20 bg-slate-500/5 rounded px-3 py-2">
          <div className="font-mono text-xs text-slate-300 uppercase">Queued</div>
          <div className="font-mono text-xl text-white">{counts.queued}</div>
        </div>
        <div className="border border-amber-400/20 bg-amber-500/5 rounded px-3 py-2">
          <div className="font-mono text-xs text-amber-300 uppercase">In Progress</div>
          <div className="font-mono text-xl text-white">{counts.inProgress}</div>
        </div>
        <div className="border border-emerald-400/20 bg-emerald-500/5 rounded px-3 py-2">
          <div className="font-mono text-xs text-emerald-300 uppercase">Shipped</div>
          <div className="font-mono text-xl text-white">{counts.shipped}</div>
        </div>
      </div>

      <div className="flex gap-1 p-1 bg-[#0c0c0c] border border-[#1e1e1e] rounded inline-flex">
        {(["all", "P0", "P1", "P2"] as const).map((priority) => (
          <button
            key={priority}
            onClick={() => setSelectedPriority(priority)}
            className={`px-3 py-1 font-mono text-xs uppercase tracking-wider rounded transition-colors ${
              selectedPriority === priority
                ? "bg-emerald-500/20 text-emerald-500 border border-emerald-500/30"
                : "text-[#737373] hover:text-white hover:bg-[#1e1e1e]"
            }`}
          >
            {priority === "all" ? "ALL" : priority}
          </button>
        ))}
      </div>

      <div className="space-y-2 max-h-[520px] overflow-auto pr-1">
        {filteredItems.map((item) => (
          <div key={item.id} className="border border-[#1e1e1e] rounded p-3 bg-[#0c0c0c]">
            <div className="flex items-start gap-2 mb-2">
              <span className={`px-2 py-0.5 rounded border font-mono text-xs uppercase ${statusStyles[item.status]}`}>
                {item.status.replace("_", " ")}
              </span>
              <span className={`px-2 py-0.5 rounded border font-mono text-xs ${priorityStyles[item.priority]}`}>
                {item.priority}
              </span>
              <div className="text-sm text-white font-medium leading-tight flex-1">{item.title}</div>
            </div>

            {item.description ? <p className="text-xs text-[#8a8a8a] mb-3">{item.description}</p> : null}

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-[#737373] font-mono">
                Priority
                <select
                  value={item.priority}
                  disabled={busyItemId === item.id}
                  onChange={(e) => void handlePriorityChange(item.id, e.target.value as QueuePriority)}
                  className="mt-1 w-full bg-[#151515] border border-[#2a2a2a] rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500/40"
                >
                  <option value="P0">P0</option>
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                </select>
              </label>

              <label className="text-xs text-[#737373] font-mono">
                Status
                <select
                  value={item.status}
                  disabled={busyItemId === item.id}
                  onChange={(e) => void handleStatusChange(item.id, e.target.value as QueueStatus)}
                  className="mt-1 w-full bg-[#151515] border border-[#2a2a2a] rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500/40"
                >
                  <option value="queued">Queued</option>
                  <option value="in_progress">In Progress</option>
                  <option value="shipped">Shipped</option>
                </select>
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="text-xs font-mono text-[#525252]">
        {syncMessage || "Queue stored in Supabase (build_queue_items)"}
      </div>
    </div>
  );
}
