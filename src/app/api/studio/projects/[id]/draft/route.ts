import { NextResponse } from "next/server";
import { readJsonBody, serverError, stringField } from "@/lib/http";
import {
  draftStudioScript,
  loadProject,
  replaceProjectDraft,
} from "@/lib/studio";
import { guardStudio } from "@/lib/studioGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST /api/studio/projects/:id/draft { premise? | script? }
 *
 * Re-draft the episode's blocks from a new premise/script (or the
 * project's stored source). FREE — drafting never moves credits.
 * The old cast/scenes/lines are replaced; generated media from the
 * previous draft is discarded with them.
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
    const existing = await loadProject(guard.admin, id, guard.user.id);
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Project not found" },
        { status: 404 },
      );
    }
    const body = await readJsonBody(request);
    const premise =
      stringField(body ?? {}, "premise")?.slice(0, 1000) ??
      existing.premise ??
      undefined;
    const script =
      stringField(body ?? {}, "script")?.slice(0, 6000) ??
      existing.source_script ??
      undefined;
    if (!premise && !script) {
      return NextResponse.json(
        { ok: false, error: "Give the Studio a premise or paste a script" },
        { status: 400 },
      );
    }

    const { draft, costUsd } = await draftStudioScript({ premise, script });
    await guard.admin
      .from("studio_projects")
      .update({
        premise: premise ?? null,
        source_script: script ?? null,
      })
      .eq("id", id)
      .eq("user_id", guard.user.id);
    await replaceProjectDraft(guard.admin, guard.user.id, id, draft, costUsd);
    const project = await loadProject(guard.admin, id, guard.user.id);
    return NextResponse.json({ ok: true, project, credits: guard.credits });
  } catch (error) {
    return serverError(error);
  }
}
