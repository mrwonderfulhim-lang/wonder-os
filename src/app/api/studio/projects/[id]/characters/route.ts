import { NextResponse } from "next/server";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import {
  STUDIO_PRESETS,
  STUDIO_VOICES,
  addProjectCost,
  generateStudioImage,
  loadProject,
  studioProjectPrefix,
  studioUpload,
  studioVoiceName,
} from "@/lib/studio";
import { guardStudio } from "@/lib/studioGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST /api/studio/projects/:id/characters — cast management, all
 * FREE (casting never moves credits; the plan's rule):
 *
 *   { action: "add-preset", presetKey }     — cast a house preset;
 *     its locked reference and default voice come with it.
 *   { action: "add-custom", name, description } — cast a character
 *     described in words. NO photos of real people (Phase 1 rule).
 *   { action: "generate-reference", characterId } — generate and
 *     LOCK a custom character's reference portrait (free).
 *   { action: "set-voice", characterId, voiceId } — pick the
 *     character's voice from the shelf; it locks for the project.
 *   { action: "remove", characterId }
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
    const existing = await loadProject(admin, id, userId);
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Project not found" },
        { status: 404 },
      );
    }
    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");
    const action = stringField(body, "action");

    if (action === "add-preset") {
      const preset = STUDIO_PRESETS.find(
        (p) => p.key === stringField(body, "presetKey"),
      );
      if (!preset) return badRequest("Unknown preset");
      if (existing.characters.some((c) => c.preset_key === preset.key)) {
        return badRequest(`${preset.name} is already in this cast`);
      }
      const { error } = await admin.from("studio_characters").insert({
        project_id: id,
        user_id: userId,
        name: preset.name,
        kind: "preset",
        preset_key: preset.key,
        description: preset.blurb,
        voice_id: preset.defaultVoiceId,
        voice_name: studioVoiceName(preset.defaultVoiceId),
        reference_url: preset.referencePath,
        sort_order: existing.characters.length,
      });
      if (error) throw new Error(`Failed to add preset: ${error.message}`);
    } else if (action === "add-custom") {
      const name = stringField(body, "name")?.slice(0, 60);
      const description = stringField(body, "description")?.slice(0, 400);
      if (!name || !description) {
        return badRequest("A custom character needs a name and a description");
      }
      if (existing.characters.length >= 6) {
        return badRequest("This episode's cast is full (6 characters)");
      }
      const { error } = await admin.from("studio_characters").insert({
        project_id: id,
        user_id: userId,
        name,
        kind: "custom",
        description,
        sort_order: existing.characters.length,
      });
      if (error) throw new Error(`Failed to add character: ${error.message}`);
    } else if (action === "generate-reference") {
      const characterId = stringField(body, "characterId");
      const character = existing.characters.find((c) => c.id === characterId);
      if (!character) return badRequest("Unknown character");
      if (character.kind === "preset") {
        return badRequest("Preset portraits are already locked");
      }
      const prompt =
        "Documentary-realism cinematic casting portrait of " +
        `${character.description ?? character.name}. Head and shoulders, ` +
        "looking into the camera, calm and grounded, photoreal, sharp " +
        "focus, deep indigo backdrop, soft key light, deep shadows with " +
        "warm gold highlights, the Wonder palette of crimson, indigo, " +
        "plum and gold.";
      const { image, costUsd } = await generateStudioImage({
        prompt,
        aspectRatio: "4:5",
      });
      const extension = image.contentType.includes("jpeg")
        ? "jpg"
        : image.contentType.includes("webp")
          ? "webp"
          : "png";
      const url = await studioUpload(
        admin,
        `${studioProjectPrefix(userId, id)}/refs/${character.id}.${extension}`,
        image.bytes,
        image.contentType,
      );
      const { error } = await admin
        .from("studio_characters")
        .update({ reference_url: url })
        .eq("id", character.id)
        .eq("user_id", userId);
      if (error) {
        throw new Error(`Failed to lock reference: ${error.message}`);
      }
      if (costUsd) {
        await addProjectCost(admin, id, costUsd);
      }
    } else if (action === "set-voice") {
      const characterId = stringField(body, "characterId");
      const voiceId = stringField(body, "voiceId");
      const character = existing.characters.find((c) => c.id === characterId);
      if (!character) return badRequest("Unknown character");
      const voice = STUDIO_VOICES.find((v) => v.id === voiceId);
      if (!voice) return badRequest("Unknown voice");
      const { error } = await admin
        .from("studio_characters")
        .update({ voice_id: voice.id, voice_name: voice.name })
        .eq("id", character.id)
        .eq("user_id", userId);
      if (error) throw new Error(`Failed to set voice: ${error.message}`);
      // Lines already voiced with another voice keep their audio —
      // the lock applies to new generations; re-voice a line to
      // change it (each re-voice is a normal paid generation).
    } else if (action === "remove") {
      const characterId = stringField(body, "characterId");
      const character = existing.characters.find((c) => c.id === characterId);
      if (!character) return badRequest("Unknown character");
      const { error } = await admin
        .from("studio_characters")
        .delete()
        .eq("id", character.id)
        .eq("user_id", userId);
      if (error) throw new Error(`Failed to remove: ${error.message}`);
    } else {
      return badRequest("Unknown action");
    }

    const project = await loadProject(admin, id, userId);
    return NextResponse.json({ ok: true, project, credits: guard.credits });
  } catch (error) {
    return serverError(error);
  }
}
