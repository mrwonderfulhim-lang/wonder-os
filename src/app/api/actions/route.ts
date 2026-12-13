import { NextResponse } from "next/server";
import { requireMissionControlApiKey } from "@/lib/apiAuth";
import {
  badRequest,
  enumField,
  isRecord,
  readJsonBody,
  serverError,
  stringField,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { ActionCategory, ActionStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CATEGORIES: readonly ActionCategory[] = [
  "outreach",
  "content",
  "code",
  "research",
  "other",
];
const STATUSES: readonly ActionStatus[] = [
  "pending",
  "success",
  "failure",
  "partial",
  "unknown",
];

/** POST /api/actions {agent, action, category, ...} — log an action. */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const agent = stringField(body, "agent");
  const action = stringField(body, "action");
  const category = enumField(body, "category", CATEGORIES);
  if (!agent || !action || !category) {
    return badRequest("agent, action, and a valid category are required");
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("action_logs")
      .insert({
        agent,
        action,
        category,
        prediction: stringField(body, "prediction") ?? null,
        status: enumField(body, "status", STATUSES) ?? "pending",
        outcome: stringField(body, "outcome") ?? null,
        auto_verify: isRecord(body.autoVerify) ? body.autoVerify : null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    return serverError(error);
  }
}
