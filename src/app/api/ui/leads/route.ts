import { NextResponse } from "next/server";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import { leadPayload } from "@/lib/leadFields";
import { getSupabaseAdmin } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// TODO(auth): gate UI mutation routes behind Supabase Auth (admin role)
// before any public deploy. Until then this dashboard is local/trusted only.

/** POST /api/ui/leads — create a lead from the LeadTracker. */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  if (!stringField(body, "name")) return badRequest("name is required");

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("leads")
      .insert(leadPayload(body, "create"))
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    return serverError(error);
  }
}

/** PATCH /api/ui/leads {id, ...fields} */
export async function PATCH(request: Request) {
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
