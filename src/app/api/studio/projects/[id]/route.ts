import { NextResponse } from "next/server";
import { badRequest, readJsonBody, serverError } from "@/lib/http";
import { loadProject } from "@/lib/studio";
import { guardStudio } from "@/lib/studioGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function textOrNull(value: unknown, max: number): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  return value.slice(0, max);
}

/** GET /api/studio/projects/:id — one full project (cast, scenes, lines). */
export async function GET(request: Request, context: RouteContext) {
  try {
    const guard = await guardStudio(request, {
      requireAccess: true,
      requireAvailable: true,
    });
    if ("error" in guard) return guard.error;
    const { id } = await context.params;
    const project = await loadProject(guard.admin, id, guard.user.id);
    if (!project) {
      return NextResponse.json(
        { ok: false, error: "Project not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true, project, credits: guard.credits });
  } catch (error) {
    return serverError(error);
  }
}

/**
 * PATCH /api/studio/projects/:id — the member's free edits:
 * { title?, writtenBy?, scenes?: [{id, title?, setting?, description?,
 *   imagePrompt?}], lines?: [{id, text?, characterId?}],
 *   characters?: [{id, name?, description?, voiceId?}] }
 *
 * Media honesty rules: editing a line's text clears its generated
 * voice (the words no longer match) and its scene's segment;
 * editing the title or byline clears the finished cut (the end
 * card carries both). Nothing here ever costs a credit.
 */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    const guard = await guardStudio(request, {
      requireAccess: true,
      requireAvailable: true,
    });
    if ("error" in guard) return guard.error;
    const { id } = await context.params;
    const existing = await loadProject(guard.admin, id, guard.user.id);
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Project not found" },
        { status: 404 },
      );
    }
    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");

    const admin = guard.admin;
    const userId = guard.user.id;
    let finalStale = false;

    const projectUpdates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    const title = textOrNull(body.title, 120);
    if (title !== undefined) {
      projectUpdates.title = title ?? "Untitled episode";
      if (title !== existing.title) finalStale = true;
    }
    const writtenBy = textOrNull(body.writtenBy, 60);
    if (writtenBy !== undefined) {
      projectUpdates.written_by = writtenBy;
      if (writtenBy !== existing.written_by) finalStale = true;
    }
    if (Object.keys(projectUpdates).length > 1 || finalStale) {
      const { error } = await admin
        .from("studio_projects")
        .update(projectUpdates)
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw new Error(`Failed to save project: ${error.message}`);
    }

    if (Array.isArray(body.scenes)) {
      for (const entry of body.scenes.slice(0, 20)) {
        if (!isRecord(entry) || typeof entry.id !== "string") continue;
        const scene = existing.scenes.find((s) => s.id === entry.id);
        if (!scene) continue;
        const updates: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        const sceneTitle = textOrNull(entry.title, 80);
        if (sceneTitle !== undefined) updates.title = sceneTitle;
        const setting = textOrNull(entry.setting, 200);
        if (setting !== undefined) updates.setting = setting;
        const description = textOrNull(entry.description, 600);
        if (description !== undefined) updates.description = description;
        const imagePrompt = textOrNull(entry.imagePrompt, 600);
        if (imagePrompt !== undefined) updates.image_prompt = imagePrompt;
        const { error } = await admin
          .from("studio_scenes")
          .update(updates)
          .eq("id", scene.id)
          .eq("user_id", userId);
        if (error) throw new Error(`Failed to save scene: ${error.message}`);
      }
    }

    if (Array.isArray(body.lines)) {
      for (const entry of body.lines.slice(0, 40)) {
        if (!isRecord(entry) || typeof entry.id !== "string") continue;
        const line = existing.scenes
          .flatMap((s) => s.lines.map((l) => ({ scene: s, line: l })))
          .find((pair) => pair.line.id === entry.id);
        if (!line) continue;
        const updates: Record<string, unknown> = {};
        const text = textOrNull(entry.text, 220);
        if (text !== undefined && text !== line.line.text) {
          updates.text = text ?? line.line.text;
          // The recorded voice no longer speaks these words.
          updates.audio_url = null;
          updates.duration_sec = null;
          updates.cost_usd = null;
          await admin
            .from("studio_scenes")
            .update({ segment_url: null })
            .eq("id", line.scene.id)
            .eq("user_id", userId);
          finalStale = true;
        }
        if (entry.characterId !== undefined) {
          const characterId =
            typeof entry.characterId === "string" ? entry.characterId : null;
          const character = characterId
            ? existing.characters.find((c) => c.id === characterId)
            : undefined;
          updates.character_id = character ? character.id : null;
          updates.speaker = character ? character.name : line.line.speaker;
          updates.voice_id = null;
        }
        if (Object.keys(updates).length > 0) {
          const { error } = await admin
            .from("studio_lines")
            .update(updates)
            .eq("id", line.line.id)
            .eq("user_id", userId);
          if (error) throw new Error(`Failed to save line: ${error.message}`);
        }
      }
    }

    if (Array.isArray(body.characters)) {
      for (const entry of body.characters.slice(0, 12)) {
        if (!isRecord(entry) || typeof entry.id !== "string") continue;
        const character = existing.characters.find((c) => c.id === entry.id);
        if (!character) continue;
        const updates: Record<string, unknown> = {};
        const name = textOrNull(entry.name, 60);
        if (name !== undefined && name) updates.name = name;
        const description = textOrNull(entry.description, 400);
        if (description !== undefined) updates.description = description;
        if (Object.keys(updates).length > 0) {
          const { error } = await admin
            .from("studio_characters")
            .update(updates)
            .eq("id", character.id)
            .eq("user_id", userId);
          if (error) {
            throw new Error(`Failed to save character: ${error.message}`);
          }
        }
      }
    }

    if (finalStale && existing.final_video_url) {
      await admin
        .from("studio_projects")
        .update({
          final_video_url: null,
          final_poster_url: null,
          runtime_sec: null,
          status: "generating",
        })
        .eq("id", id)
        .eq("user_id", userId);
    }

    const project = await loadProject(admin, id, userId);
    return NextResponse.json({ ok: true, project, credits: guard.credits });
  } catch (error) {
    return serverError(error);
  }
}

/** DELETE /api/studio/projects/:id — remove the project and its rows. */
export async function DELETE(request: Request, context: RouteContext) {
  try {
    const guard = await guardStudio(request, {
      requireAccess: true,
      requireAvailable: true,
    });
    if ("error" in guard) return guard.error;
    const { id } = await context.params;
    const { error } = await guard.admin
      .from("studio_projects")
      .delete()
      .eq("id", id)
      .eq("user_id", guard.user.id);
    if (error) throw new Error(`Failed to delete project: ${error.message}`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
