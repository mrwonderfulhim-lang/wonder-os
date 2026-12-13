import { NextResponse } from "next/server";
import { requireMissionControlApiKey } from "@/lib/apiAuth";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/activity {agent, action, detail?} — agent logs an activity. */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const agent = stringField(body, "agent");
  const action = stringField(body, "action");
  if (!agent || !action) return badRequest("agent and action are required");

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("activities").insert({
      agent,
      action,
      detail: stringField(body, "detail") ?? null,
    });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
