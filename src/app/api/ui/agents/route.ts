import { NextResponse } from "next/server";
import {
  badRequest,
  enumField,
  readJsonBody,
  serverError,
  stringField,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { AgentStatus, AgentTier } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// TODO(auth): gate UI mutation routes behind Supabase Auth (admin role)
// before any public deploy. Until then this dashboard is local/trusted only.
const STATUSES: readonly AgentStatus[] = ["idle", "active", "sleeping", "error"];
const TIERS: readonly AgentTier[] = ["wild5", "core", "specialist"];

/** POST /api/ui/agents — create an agent from Settings/Onboarding. */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const name = stringField(body, "name");
  const role = stringField(body, "role");
  const emoji = stringField(body, "emoji");
  if (!name || !role || !emoji) {
    return badRequest("name, role, and emoji are required");
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: lookupError } = await supabase
      .from("agents")
      .select("id")
      .eq("name", name)
      .maybeSingle();
    if (lookupError) throw new Error(lookupError.message);
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "Agent already exists" },
        { status: 409 },
      );
    }

    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("agents")
      .insert({
        name,
        role,
        emoji,
        color: stringField(body, "color") ?? "#10b981",
        tier: enumField(body, "tier", TIERS) ?? "core",
        status: enumField(body, "status", STATUSES) ?? "idle",
        current_task: stringField(body, "currentTask") ?? "Waiting for assignment",
        last_seen: now,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    return serverError(error);
  }
}

/** PATCH /api/ui/agents {id, name, role, emoji, color} */
export async function PATCH(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const id = stringField(body, "id");
  const name = stringField(body, "name");
  const role = stringField(body, "role");
  const emoji = stringField(body, "emoji");
  if (!id || !name || !role || !emoji) {
    return badRequest("id, name, role, and emoji are required");
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("agents")
      .update({
        name,
        role,
        emoji,
        color: stringField(body, "color") ?? "#10b981",
      })
      .eq("id", id)
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Agent not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}

/** DELETE /api/ui/agents {id} */
export async function DELETE(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const id = stringField(body, "id");
  if (!id) return badRequest("id is required");

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("agents").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
