import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { serverError } from "@/lib/http";
import {
  authenticateMember,
  loadAvatarManifest,
  AVATAR_TARGETS,
} from "@/lib/avatarBuilder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/avatar-builder — the builder's state: the target roster
 * (22 agents + the owner's personal target, each with its default
 * prompt) and the avatar manifest (each target's current portrait and
 * generation history). Member-token authenticated, like every portal
 * API; provider keys never reach the client.
 */
export async function GET(request: Request) {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }
  try {
    const auth = await authenticateMember(request);
    if ("error" in auth) return auth.error;
    const manifest = await loadAvatarManifest(auth.admin);
    return NextResponse.json({ ok: true, targets: AVATAR_TARGETS, manifest });
  } catch (error) {
    return serverError(error);
  }
}
