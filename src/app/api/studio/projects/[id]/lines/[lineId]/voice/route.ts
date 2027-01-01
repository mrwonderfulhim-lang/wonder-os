import { NextResponse } from "next/server";
import { serverError } from "@/lib/http";
import {
  STUDIO_COSTS,
  STUDIO_NARRATOR_VOICE_ID,
  StudioVoiceNotConfiguredError,
  addProjectCost,
  addProjectCredits,
  creditGateError,
  generateStudioVoiceLine,
  getAvatarCreditState,
  loadProject,
  spendStudioCredits,
  studioProjectPrefix,
  studioUpload,
  voiceConfigured,
} from "@/lib/studio";
import { guardStudio } from "@/lib/studioGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST /api/studio/projects/:id/lines/:lineId/voice
 *
 * Voice one line in its character's locked voice — 1 Avatar
 * Credit, deducted ONLY after the audio is generated and stored.
 * If the Studio's ElevenLabs key is not configured in the
 * deployment, the route refuses with voice_not_configured BEFORE
 * any credit moves (the plan's fail-closed rule).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; lineId: string }> },
) {
  try {
    const guard = await guardStudio(request, {
      requireAccess: true,
      requireAvailable: true,
    });
    if ("error" in guard) return guard.error;
    const { id, lineId } = await context.params;
    const admin = guard.admin;
    const userId = guard.user.id;

    const project = await loadProject(admin, id, userId);
    if (!project) {
      return NextResponse.json(
        { ok: false, error: "Project not found" },
        { status: 404 },
      );
    }
    let found:
      | {
          scene: (typeof project.scenes)[number];
          line: (typeof project.scenes)[number]["lines"][number];
        }
      | undefined;
    for (const scene of project.scenes) {
      const line = scene.lines.find((l) => l.id === lineId);
      if (line) {
        found = { scene, line };
        break;
      }
    }
    if (!found) {
      return NextResponse.json(
        { ok: false, error: "Line not found" },
        { status: 404 },
      );
    }
    const { scene, line } = found;

    const character = line.character_id
      ? project.characters.find((c) => c.id === line.character_id)
      : undefined;
    const voiceId =
      line.voice_id ?? character?.voice_id ?? STUDIO_NARRATOR_VOICE_ID;

    // Fail closed before credits are even considered: if voices
    // are not configured in this deployment, say so plainly.
    if (!voiceConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          code: "voice_not_configured",
          error:
            "Studio voices are not switched on in this deployment yet — nothing was charged. Stills, scripts and casting all work; the owner enables voices by setting the Studio's ElevenLabs key.",
        },
        { status: 503 },
      );
    }
    const gate = creditGateError(guard.credits, STUDIO_COSTS.voiceLine);
    if (gate) {
      return NextResponse.json(
        { ok: false, code: gate.code, error: gate.error },
        { status: gate.status },
      );
    }

    let generated;
    try {
      generated = await generateStudioVoiceLine({
        text: line.text,
        voiceId,
      });
    } catch (error) {
      if (error instanceof StudioVoiceNotConfiguredError) {
        return NextResponse.json(
          {
            ok: false,
            code: "voice_not_configured",
            error:
              "Studio voices are not switched on in this deployment yet — nothing was charged. Stills, scripts and casting all work; the owner enables voices by setting the Studio's ElevenLabs key.",
          },
          { status: 503 },
        );
      }
      throw error;
    }

    const audioUrl = await studioUpload(
      admin,
      `${studioProjectPrefix(userId, id)}/lines/${line.id}.mp3`,
      generated.audio,
      "audio/mpeg",
    );
    const { error: updateError } = await admin
      .from("studio_lines")
      .update({
        audio_url: audioUrl,
        duration_sec: generated.durationSec,
        cost_usd: generated.costUsdEstimate,
        voice_id: voiceId,
      })
      .eq("id", line.id)
      .eq("user_id", userId);
    if (updateError) {
      throw new Error(`Failed to save voice line: ${updateError.message}`);
    }
    // Captions/timing changed — the scene's segment must rebuild.
    await admin
      .from("studio_scenes")
      .update({ segment_url: null })
      .eq("id", scene.id)
      .eq("user_id", userId);

    await addProjectCost(admin, id, generated.costUsdEstimate);
    await spendStudioCredits(
      admin,
      guard.user,
      guard.credits,
      STUDIO_COSTS.voiceLine,
      `studio:line:${line.id}`,
    );
    await addProjectCredits(admin, id, STUDIO_COSTS.voiceLine);
    const credits = await getAvatarCreditState(admin, guard.user);

    const updated = await loadProject(admin, id, userId);
    return NextResponse.json({
      ok: true,
      project: updated,
      credits,
      chargedCredits: STUDIO_COSTS.voiceLine,
      durationSec: generated.durationSec,
    });
  } catch (error) {
    return serverError(error);
  }
}
