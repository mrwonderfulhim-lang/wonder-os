import { NextResponse } from "next/server";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import {
  STUDIO_COSTS,
  addProjectCredits,
  creditGateError,
  getAvatarCreditState,
  loadProject,
  spendStudioCredits,
} from "@/lib/studio";
import { finalizeEpisode, renderSceneSegment } from "@/lib/studioAssemble";
import { guardStudio } from "@/lib/studioGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * POST /api/studio/projects/:id/assemble — two stages, matching
 * the serverless time budget (the Seer pipeline's staged design):
 *
 *   { stage: "segment", sceneId } — render one scene's captioned
 *     push-in segment. FREE: rendering is not a generation.
 *   { stage: "finalize" } — join the segments, lay the ambient
 *     bed, run the full QC sweep (frame distinctness/brightness,
 *     per-line audio windows, black-frame scan). The 2-credit
 *     assembly charge lands ONLY when QC passes; a failed sweep
 *     flags the failing scenes for a FREE redo and charges nothing.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const guard = await guardStudio(request, {
      requireAccess: true,
      requireAvailable: true,
    });
    if ("error" in guard) return guard.error;
    const { id } = await context.params;
    const admin = guard.admin;
    const userId = guard.user.id;
    const project = await loadProject(admin, id, userId);
    if (!project) {
      return NextResponse.json(
        { ok: false, error: "Project not found" },
        { status: 404 },
      );
    }
    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");
    const stage = stringField(body, "stage");

    if (stage === "segment") {
      const sceneId = stringField(body, "sceneId");
      const scene = project.scenes.find((s) => s.id === sceneId);
      if (!scene) return badRequest("Unknown scene");
      if (!scene.image_url) {
        return NextResponse.json(
          {
            ok: false,
            code: "scene_not_ready",
            error: "Generate this scene's still before rendering it.",
          },
          { status: 400 },
        );
      }
      const unvoiced = scene.lines.filter((l) => !l.audio_url);
      if (unvoiced.length > 0) {
        return NextResponse.json(
          {
            ok: false,
            code: "lines_unvoiced",
            error:
              "Every spoken line needs its voice before the scene can be rendered — the captions ride the voice timing.",
          },
          { status: 400 },
        );
      }
      const rendered = await renderSceneSegment(admin, userId, project, scene);
      const { error } = await admin
        .from("studio_scenes")
        .update({
          segment_url: rendered.segmentUrl,
          duration_sec: rendered.durationSec,
          updated_at: new Date().toISOString(),
        })
        .eq("id", scene.id)
        .eq("user_id", userId);
      if (error) throw new Error(`Failed to save segment: ${error.message}`);
      const updated = await loadProject(admin, id, userId);
      return NextResponse.json({
        ok: true,
        project: updated,
        credits: guard.credits,
        segment: rendered,
      });
    }

    if (stage === "finalize") {
      const missingStills = project.scenes.filter((s) => !s.image_url);
      if (missingStills.length > 0) {
        return NextResponse.json(
          {
            ok: false,
            code: "scenes_not_ready",
            error: `${missingStills.length} scene(s) still need their still generated.`,
          },
          { status: 400 },
        );
      }
      const missingSegments = project.scenes.filter((s) => !s.segment_url);
      if (missingSegments.length > 0) {
        return NextResponse.json(
          {
            ok: false,
            code: "segments_missing",
            error:
              "Render every scene first — the Studio joins finished segments into the episode.",
          },
          { status: 400 },
        );
      }
      const unvoicedCount = project.scenes.reduce(
        (sum, s) => sum + s.lines.filter((l) => !l.audio_url).length,
        0,
      );
      if (unvoicedCount > 0) {
        return NextResponse.json(
          {
            ok: false,
            code: "lines_unvoiced",
            error: `${unvoicedCount} line(s) still need their voice.`,
          },
          { status: 400 },
        );
      }
      // The price is shown before the tap; refuse early if the
      // member cannot cover it — the charge itself lands only on
      // a QC pass below.
      const gate = creditGateError(guard.credits, STUDIO_COSTS.assembly);
      if (gate) {
        return NextResponse.json(
          { ok: false, code: gate.code, error: gate.error },
          { status: gate.status },
        );
      }

      await admin
        .from("studio_projects")
        .update({ status: "assembling", assembly_error: null })
        .eq("id", id)
        .eq("user_id", userId);

      let outcome;
      try {
        outcome = await finalizeEpisode(admin, userId, project);
      } catch (assemblyError) {
        await admin
          .from("studio_projects")
          .update({
            status: "generating",
            assembly_error:
              assemblyError instanceof Error
                ? assemblyError.message.slice(0, 500)
                : "Assembly failed",
          })
          .eq("id", id)
          .eq("user_id", userId);
        throw assemblyError;
      }

      if (!outcome.qc.passed) {
        for (const sceneId of outcome.qc.failedSceneIds) {
          const detail = outcome.qc.scenes.find((s) => s.sceneId === sceneId);
          await admin
            .from("studio_scenes")
            .update({
              qc_failed: true,
              qc_detail: detail
                ? {
                    meanBrightness: detail.meanBrightness,
                    distinctFromPrevious: detail.distinctFromPrevious,
                    silentLineIds: detail.silentLineIds,
                    notes: outcome.qc.notes,
                  }
                : { notes: outcome.qc.notes },
            })
            .eq("id", sceneId)
            .eq("user_id", userId);
        }
        await admin
          .from("studio_projects")
          .update({
            status: "qc_failed",
            qc_report: {
              ...outcome.qc,
              diagnosticVideoUrl: outcome.videoUrl,
              checkedAt: new Date().toISOString(),
            },
          })
          .eq("id", id)
          .eq("user_id", userId);
        const updated = await loadProject(admin, id, userId);
        return NextResponse.json({
          ok: true,
          qcPassed: false,
          qc: outcome.qc,
          chargedCredits: 0,
          project: updated,
          credits: guard.credits,
        });
      }

      await admin
        .from("studio_projects")
        .update({
          status: "done",
          final_video_url: outcome.videoUrl,
          final_poster_url: outcome.posterUrl,
          runtime_sec: outcome.runtimeSec,
          qc_report: {
            ...outcome.qc,
            checkedAt: new Date().toISOString(),
          },
        })
        .eq("id", id)
        .eq("user_id", userId);
      await spendStudioCredits(
        admin,
        guard.user,
        guard.credits,
        STUDIO_COSTS.assembly,
        `studio:assembly:${id}`,
      );
      await addProjectCredits(admin, id, STUDIO_COSTS.assembly);
      const credits = await getAvatarCreditState(admin, guard.user);
      const updated = await loadProject(admin, id, userId);
      return NextResponse.json({
        ok: true,
        qcPassed: true,
        qc: outcome.qc,
        chargedCredits: STUDIO_COSTS.assembly,
        project: updated,
        credits,
      });
    }

    return badRequest("Unknown stage");
  } catch (error) {
    return serverError(error);
  }
}
