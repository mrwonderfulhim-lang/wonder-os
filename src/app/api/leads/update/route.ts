import { NextResponse } from "next/server";
import { requireMissionControlApiKey } from "@/lib/apiAuth";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import { leadPayload } from "@/lib/leadFields";
import { getSupabaseAdmin } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/leads/update {id, ...fields} — update a lead (agent-facing). */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const id = stringField(body, "id");
  if (!id) return badRequest("id is required");

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("leads")
      .update(leadPayload(body, "update"))
      .eq("id", id)
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Lead not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
