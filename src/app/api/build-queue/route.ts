import { NextResponse } from "next/server";
import { requireMissionControlApiKey } from "@/lib/apiAuth";
import {
  isRecord,
  readJsonBody,
  serverError,
  type JsonRecord,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { Priority, QueueStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface QueueSyncItem {
  sourceId: string;
  title: string;
  description: string;
  priority: Priority;
  status: QueueStatus;
  sortOrder: number;
  sourceSection?: string;
}

const PRIORITIES: readonly string[] = ["P0", "P1", "P2"];
const STATUSES: readonly string[] = ["queued", "in_progress", "shipped"];

function parseItem(value: unknown): QueueSyncItem | null {
  if (!isRecord(value)) return null;
  const { sourceId, title, description, priority, status, sortOrder, sourceSection } =
    value;
  if (
    typeof sourceId !== "string" ||
    typeof title !== "string" ||
    typeof priority !== "string" ||
    !PRIORITIES.includes(priority) ||
    typeof status !== "string" ||
    !STATUSES.includes(status)
  ) {
    return null;
  }
  return {
    sourceId,
    title,
    description: typeof description === "string" ? description : "",
    priority: priority as Priority,
    status: status as QueueStatus,
    sortOrder: typeof sortOrder === "number" ? sortOrder : 0,
    sourceSection: typeof sourceSection === "string" ? sourceSection : undefined,
  };
}

/**
 * GET /api/build-queue
 * Current build queue from Supabase, in the template's markdown-item shape.
 * (The template read a local build-queue.md; Wonder OS keeps the queue in
 * Supabase, so this is now a read of the table.)
 */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("build_queue_items")
      .select(
        "source_id,title,description,priority,status,sort_order,source_section",
      )
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    const items = (data ?? []).map((row: JsonRecord) => ({
      sourceId: row.source_id,
      title: row.title,
      description: row.description,
      priority: row.priority,
      status: row.status,
      sortOrder: row.sort_order,
      sourceSection: row.source_section ?? undefined,
    }));
    return NextResponse.json(items);
  } catch (error) {
    return serverError(error);
  }
}

/**
 * POST /api/build-queue {items: [...]}  (x-api-key required)
 * Sync the queue from an external source (e.g. a build-queue.md export):
 * upserts by sourceId, deletes rows missing from the payload, and preserves
 * manually overridden priority/status. Mirrors the template's
 * syncFromMarkdown mutation.
 */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  const rawItems = body?.items;
  if (!Array.isArray(rawItems)) {
    return NextResponse.json(
      { ok: false, error: "items array is required" },
      { status: 400 },
    );
  }
  const items = rawItems
    .map(parseItem)
    .filter((item): item is QueueSyncItem => item !== null);
  if (items.length !== rawItems.length) {
    return NextResponse.json(
      { ok: false, error: "One or more queue items are malformed" },
      { status: 400 },
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: lookupError } = await supabase
      .from("build_queue_items")
      .select("id,source_id,priority,status,priority_overridden,status_overridden");
    if (lookupError) throw new Error(lookupError.message);

    const incomingBySource = new Map(items.map((item) => [item.sourceId, item]));
    let upserted = 0;
    let removed = 0;

    for (const record of existing ?? []) {
      const incoming = incomingBySource.get(record.source_id as string);
      if (!incoming) {
        const { error } = await supabase
          .from("build_queue_items")
          .delete()
          .eq("id", record.id);
        if (error) throw new Error(error.message);
        removed += 1;
        continue;
      }
      const { error } = await supabase
        .from("build_queue_items")
        .update({
          title: incoming.title,
          description: incoming.description,
          priority: record.priority_overridden ? record.priority : incoming.priority,
          status: record.status_overridden ? record.status : incoming.status,
          sort_order: incoming.sortOrder,
          source_section: incoming.sourceSection ?? null,
        })
        .eq("id", record.id);
      if (error) throw new Error(error.message);
      incomingBySource.delete(incoming.sourceId);
      upserted += 1;
    }

    for (const incoming of incomingBySource.values()) {
      const { error } = await supabase.from("build_queue_items").insert({
        source_id: incoming.sourceId,
        title: incoming.title,
        description: incoming.description,
        priority: incoming.priority,
        status: incoming.status,
        sort_order: incoming.sortOrder,
        source_section: incoming.sourceSection ?? null,
        priority_overridden: false,
        status_overridden: false,
      });
      if (error) throw new Error(error.message);
      upserted += 1;
    }

    return NextResponse.json({ ok: true, upserted, removed });
  } catch (error) {
    return serverError(error);
  }
}
