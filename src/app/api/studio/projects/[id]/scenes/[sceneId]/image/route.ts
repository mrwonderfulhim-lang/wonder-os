import { NextResponse } from "next/server";
import { serverError } from "@/lib/http";
import {
  STUDIO_COSTS,
  addProjectCost,
  addProjectCredits,
  appOrigin,
  creditGateError,
  fetchReferenceDataUri,
  generateStudioImage,
  getAvatarCreditState,
  loadProject,
  spendStudioCredits,
  studioProjectPrefix,
  studioUpload,
} from "@/lib/studio";
import { guardStudio } from "@/lib/studioGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST /api/studio/projects/:id/scenes/:sceneId/image
 *
 * Generate (or redo) one scene's still — 1 Avatar Credit, shown to
 * the member before they tap, deducted ONLY after the image is
 * generated and stored. A redo of a scene QC failed is FREE (the
 * plan's promise: a failed generation never costs the member).
 * The cast's locked reference portraits ride along as image
 * inputs so the same faces hold across scenes — the Seer method.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; sceneId: string }> },
) {
  try {
    const guard = await guardStudio(request, {
      requireAccess: true,
      requireAvailable: true,
    });
    if ("error" in guard) return guard.error;
    const { id, sceneId } = await context.params;
    const admin = guard.admin;
    const userId = guard.user.id;

    const project = await loadProject(admin, id, userId);
    if (!project) {
      return NextResponse.json(
        { ok: false, error: "Project not found" },
        { status: 404 },
      );
    }
    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) {
      return NextResponse.json(
        { ok: false, error: "Scene not found" },
        { status: 404 },
      );
    }

    const free = scene.qc_failed;
    const cost = free ? 0 : STUDIO_COSTS.sceneImage;
    if (cost > 0) {
      const gate = creditGateError(guard.credits, cost);
      if (gate) {
        return NextResponse.json(
          { ok: false, code: gate.code, error: gate.error },
          { status: gate.status },
        );
      }
    }

    // Who is in this scene? Characters named in the image prompt,
    // plus anyone who speaks in it. Their locked portraits anchor
    // identity; scenes with no locked cast generate free-standing.
    const promptText = (
      scene.image_prompt ??
      scene.description ??
      ""
    ).toLowerCase();
    const speakers = new Set(
      scene.lines.map((l) => l.character_id).filter(Boolean),
    );
    const castInScene = project.characters.filter((character) => {
      if (!character.reference_url) return false;
      return (
        promptText.includes(character.name.toLowerCase()) ||
        speakers.has(character.id)
      );
    });
    const references: string[] = [];
    for (const character of castInScene.slice(0, 3)) {
      const referenceUrl = character.reference_url as string;
      const absolute = referenceUrl.startsWith("/")
        ? `${appOrigin()}${referenceUrl}`
        : referenceUrl;
      const uri = await fetchReferenceDataUri(absolute);
      if (uri) references.push(uri);
    }

    const identityClause =
      references.length > 0
        ? " The people shown in the reference images are the cast of this " +
          "film: the same people appear in this scene — keep each " +
          "referenced person's face, hair and build exactly; they are " +
          "the same individuals, not lookalikes."
        : "";
    const prompt =
      "Vertical 9:16 photoreal cinematic film still, documentary " +
      `realism. ${scene.image_prompt ?? scene.description ?? scene.title ?? ""}` +
      identityClause +
      " Deep shadows, warm gold highlights, the Wonder palette of " +
      "crimson, indigo, plum and gold. No text, no captions, no " +
      "watermarks, no logos.";

    const { image, costUsd } = await generateStudioImage({
      prompt,
      aspectRatio: "9:16",
      referenceDataUris: references,
    });
    const extension = image.contentType.includes("jpeg")
      ? "jpg"
      : image.contentType.includes("webp")
        ? "webp"
        : "png";
    const imageUrl = await studioUpload(
      admin,
      `${studioProjectPrefix(userId, id)}/scenes/${scene.id}.${extension}`,
      image.bytes,
      image.contentType,
    );

    const { error } = await admin
      .from("studio_scenes")
      .update({
        image_url: imageUrl,
        image_cost_usd: costUsd,
        qc_failed: false,
        segment_url: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", scene.id)
      .eq("user_id", userId);
    if (error) throw new Error(`Failed to save still: ${error.message}`);

    if (costUsd) await addProjectCost(admin, id, costUsd);

    let credits = guard.credits;
    if (cost > 0) {
      await spendStudioCredits(
        admin,
        guard.user,
        guard.credits,
        cost,
        `studio:scene:${scene.id}`,
      );
      await addProjectCredits(admin, id, cost);
      credits = await getAvatarCreditState(admin, guard.user);
    }

    const updated = await loadProject(admin, id, userId);
    return NextResponse.json({
      ok: true,
      project: updated,
      credits,
      chargedCredits: cost,
      imageCostUsd: costUsd,
    });
  } catch (error) {
    return serverError(error);
  }
}
