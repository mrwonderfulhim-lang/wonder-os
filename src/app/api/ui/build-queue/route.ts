import { NextResponse } from "next/server";
import {
  badRequest,
  enumField,
  readJsonBody,
  serverError,
  stringField,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { Priority, QueueStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// TODO(auth): gate UI mutation routes behind Supabase Auth (admin role)
// before any public deploy. Until then this dashboard is local/trusted only.
const PRIORITIES: readonly Priority[] = ["P0", "P1", "P2"];
const STATUSES: readonly QueueStatus[] = ["queued", "in_progress", "shipped"];

/**
 * PATCH /api/ui/build-queue {id, priority? | status?}
 * A manual priority/status change marks the field overridden so a later
 * markdown sync does not clobber it (template behavior).
 */
export async function PATCH(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const id = stringField(body, "id");
  const priority = enumField(body, "priority", PRIORITIES);
  const status = enumField(body, "status", STATUSES);
  if (!id || (priority === undefined && status === undefined)) {
    return badRequest("id and a valid priority or status are required");
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("build_queue_items")
      .update({
        ...(priority !== undefined
          ? { priority, priority_overridden: true }
          : {}),
        ...(status !== undefined ? { status, status_overridden: true } : {}),
      })
      .eq("id", id)
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Build queue item not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
