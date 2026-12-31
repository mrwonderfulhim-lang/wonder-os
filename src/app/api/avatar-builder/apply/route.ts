import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import {
  applyAvatarFromHistory,
  authenticateMember,
  findAvatarTarget,
} from "@/lib/avatarBuilder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/avatar-builder/apply { targetId, url } — put one of the
 * target's earlier generations back on the card (the history strip's
 * click-to-apply). The URL must already exist in that target's
 * history; nothing new is generated or uploaded here.
 */
export async function POST(request: Request) {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }
  try {
    const auth = await authenticateMember(request);
    if ("error" in auth) return auth.error;

    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");

    const targetId = stringField(body, "targetId");
    const target = targetId ? findAvatarTarget(targetId) : undefined;
    if (!target) return badRequest("A valid targetId is required");

    const url = stringField(body, "url");
    if (!url) return badRequest("A history image url is required");

    const state = await applyAvatarFromHistory(auth.admin, target, url);
    return NextResponse.json({ ok: true, targetId: target.id, state });
  } catch (error) {
    return serverError(error);
  }
}
