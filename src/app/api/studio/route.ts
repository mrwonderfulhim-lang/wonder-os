import { NextResponse } from "next/server";
import { serverError } from "@/lib/http";
import { AVATAR_CREDIT_PACKS } from "@/lib/avatarCredits";
import {
  STUDIO_COSTS,
  STUDIO_PRESETS,
  STUDIO_VOICES,
  listProjects,
  voiceConfigured,
} from "@/lib/studio";
import { guardStudio } from "@/lib/studioGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/studio — the Studio home payload: setup state, the
 * member's access (Retention gate), their credit state, their
 * projects, the house cast, the voice shelf and the locked prices.
 * Reads never refuse: a locked or not-yet-live Studio renders its
 * honest state from this payload.
 */
export async function GET(request: Request) {
  try {
    const guard = await guardStudio(request);
    if ("error" in guard) return guard.error;

    const projects = guard.available
      ? await listProjects(guard.admin, guard.user.id)
      : [];

    return NextResponse.json({
      ok: true,
      available: guard.available,
      access: guard.access,
      credits: guard.credits,
      voiceConfigured: voiceConfigured(),
      costs: STUDIO_COSTS,
      packs: AVATAR_CREDIT_PACKS,
      presets: STUDIO_PRESETS,
      voices: STUDIO_VOICES,
      projects,
    });
  } catch (error) {
    return serverError(error);
  }
}
