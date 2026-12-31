import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import { resolveUserRole } from "@/lib/portal";
import {
  applyAvatarFromHistory,
  applyMemberAvatarFromHistory,
  authenticateMember,
  findAvatarTarget,
  MEMBER_AVATAR_TARGET_ID,
} from "@/lib/avatarBuilder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/avatar-builder/apply { targetId, url } — put an earlier
 * generation back on (the history strip's click-to-apply). The URL
 * must already exist in that target's history; nothing new is
 * generated or uploaded here, and applying never costs a credit.
 *
 * House targets (agents + personal) are OWNER ONLY — a member token
 * gets a 403. "my-avatar" applies one of the member's OWN history
 * entries and writes it to their profile (profiles.avatar_url), so
 * the portrait follows them across Wonder OS.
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
    if (!targetId) return badRequest("A valid targetId is required");

    const url = stringField(body, "url");
    if (!url) return badRequest("A history image url is required");

    if (targetId === MEMBER_AVATAR_TARGET_ID) {
      const state = await applyMemberAvatarFromHistory(
        auth.admin,
        auth.user.id,
        url,
      );
      return NextResponse.json({
        ok: true,
        targetId: MEMBER_AVATAR_TARGET_ID,
        state,
      });
    }

    const target = findAvatarTarget(targetId);
    if (!target) return badRequest("A valid targetId is required");

    const role = await resolveUserRole(auth.admin, auth.user);
    if (role !== "admin") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Agent portraits belong to the house — members build their own avatar in My Avatar mode.",
        },
        { status: 403 },
      );
    }

    const state = await applyAvatarFromHistory(auth.admin, target, url);
    return NextResponse.json({ ok: true, targetId: target.id, state });
  } catch (error) {
    return serverError(error);
  }
}
