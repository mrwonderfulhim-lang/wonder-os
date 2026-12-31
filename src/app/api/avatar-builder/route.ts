import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { serverError } from "@/lib/http";
import { resolveUserRole } from "@/lib/portal";
import {
  authenticateMember,
  loadAvatarManifest,
  loadMemberAvatarState,
  loadProfileAvatarUrl,
  AVATAR_TARGETS,
} from "@/lib/avatarBuilder";
import {
  AVATAR_CREDIT_PACKS,
  MEMBER_AVATAR_PRESETS,
  getAvatarCreditState,
} from "@/lib/avatarCredits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/avatar-builder — the builder's state, shaped by who is
 * asking (owner's client-product ruling, Dec 31, 2026):
 *
 * - The owner (profiles.role = 'admin') gets the house view: the
 *   target roster (22 agents + his personal target) and the avatar
 *   manifest. Agent/personal generation is his alone and unlimited.
 * - A member gets ONLY their own "My Avatar" mode: their generation
 *   state, their current profile avatar, the style presets, their
 *   credit state, and the three credit packs. No agent targets are
 *   ever sent to a member.
 *
 * Member-token authenticated, like every portal API; provider keys
 * never reach the client.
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

    const role = await resolveUserRole(auth.admin, auth.user);
    const credits = await getAvatarCreditState(auth.admin, auth.user);

    if (role === "admin") {
      const manifest = await loadAvatarManifest(auth.admin);
      return NextResponse.json({
        ok: true,
        viewer: { role, unlimited: true },
        targets: AVATAR_TARGETS,
        manifest,
        credits,
        packs: AVATAR_CREDIT_PACKS,
      });
    }

    const [memberState, profileAvatarUrl] = await Promise.all([
      loadMemberAvatarState(auth.admin, auth.user.id),
      loadProfileAvatarUrl(auth.admin, auth.user.id),
    ]);
    return NextResponse.json({
      ok: true,
      viewer: { role, unlimited: credits.unlimited },
      targets: [],
      manifest: {},
      member: { state: memberState, profileAvatarUrl },
      presets: MEMBER_AVATAR_PRESETS,
      credits,
      packs: AVATAR_CREDIT_PACKS,
    });
  } catch (error) {
    return serverError(error);
  }
}
