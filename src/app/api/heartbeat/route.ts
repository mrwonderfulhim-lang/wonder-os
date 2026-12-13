import { NextResponse } from "next/server";
import { requireMissionControlApiKey } from "@/lib/apiAuth";
import {
  badRequest,
  enumField,
  readJsonBody,
  serverError,
  stringField,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { AgentStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES: readonly AgentStatus[] = ["idle", "active", "sleeping", "error"];

/** POST /api/heartbeat {name, status, currentTask?} — agent reports alive. */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const name = stringField(body, "name");
  const status = enumField(body, "status", STATUSES);
  if (!name || !status) {
    return badRequest("name and a valid status are required");
  }
  const currentTask = stringField(body, "currentTask");

  try {
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("agents")
      .update({
        status,
        last_seen: now,
        last_heartbeat: now,
        ...(currentTask !== undefined ? { current_task: currentTask } : {}),
      })
      .eq("name", name)
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      return NextResponse.json(
        { ok: false, error: `Unknown agent: ${name}` },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
