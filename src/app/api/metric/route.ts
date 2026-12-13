import { NextResponse } from "next/server";
import { requireMissionControlApiKey } from "@/lib/apiAuth";
import {
  badRequest,
  numberField,
  readJsonBody,
  serverError,
  stringField,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/metric {name, value, agent?}
 * Sets the metric to `value`. Also accepts the template's older shape
 * {key, value} or {key, increment} to add to the current value.
 */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const key = stringField(body, "name") ?? stringField(body, "key");
  if (!key) return badRequest("name is required");
  const value = numberField(body, "value");
  const increment = numberField(body, "increment");
  if (value === undefined && increment === undefined) {
    return badRequest("value (or increment) is required");
  }

  try {
    const supabase = getSupabaseAdmin();
    let nextValue = value;
    if (nextValue === undefined) {
      const { data: existing, error: lookupError } = await supabase
        .from("metrics")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      if (lookupError) throw new Error(lookupError.message);
      nextValue = (existing?.value ?? 0) + (increment ?? 1);
    }

    const { error } = await supabase
      .from("metrics")
      .upsert({ key, value: nextValue }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, key, value: nextValue });
  } catch (error) {
    return serverError(error);
  }
}
