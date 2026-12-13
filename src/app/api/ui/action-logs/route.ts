import { NextResponse } from "next/server";
import {
  badRequest,
  enumField,
  readJsonBody,
  serverError,
  stringField,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { ActionStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// TODO(auth): gate UI mutation routes behind Supabase Auth (admin role)
// before any public deploy. Until then this dashboard is local/trusted only.
const STATUSES: readonly ActionStatus[] = [
  "pending",
  "success",
  "failure",
  "partial",
  "unknown",
];

/** PATCH /api/ui/action-logs {id, status, outcome?, lessonsLearned?} */
export async function PATCH(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const id = stringField(body, "id");
  const status = enumField(body, "status", STATUSES);
  if (!id || !status) {
    return badRequest("id and a valid status are required");
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("action_logs")
      .update({
        status,
        verified_at: new Date().toISOString(),
        ...(stringField(body, "outcome") !== undefined
          ? { outcome: stringField(body, "outcome") }
          : {}),
        ...(stringField(body, "lessonsLearned") !== undefined
          ? { lessons_learned: stringField(body, "lessonsLearned") }
          : {}),
      })
      .eq("id", id)
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Action log not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
