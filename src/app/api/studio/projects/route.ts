import { NextResponse } from "next/server";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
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
 * POST /api/studio/projects { premise? | script?, title? }
 *
 * Create a project and draft its episode in one call. Drafting is
 * FREE (the plan's rule) — the member reads and edits the whole
 * episode before a single credit can move. If the script desk
 * fails, the empty project is removed and the provider's error is
 * surfaced; nothing is charged either way.
 */
export async function POST(request: Request) {
  try {
    const guard = await guardStudio(request, {
      requireAccess: true,
      requireAvailable: true,
    });
    if ("error" in guard) return guard.error;

    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");
    const premise = stringField(body, "premise")?.slice(0, 1000);
    const script = stringField(body, "script")?.slice(0, 6000);
    if (!premise && !script) {
      return badRequest("Give the Studio a premise or paste a script");
    }

    // Byline default: the member's profile display name, else the
    // front of their email. Editable per project.
    let writtenBy: string | null = null;
    try {
      const { data } = await guard.admin
        .from("profiles")
        .select("display_name")
        .eq("id", guard.user.id)
        .maybeSingle();
      const displayName = (data as { display_name?: unknown } | null)
        ?.display_name;
      writtenBy =
        typeof displayName === "string" && displayName.trim()
          ? displayName.trim().slice(0, 60)
          : (guard.user.email?.split("@")[0] ?? null);
    } catch {
      writtenBy = guard.user.email?.split("@")[0] ?? null;
    }

    const { data: project, error } = await guard.admin
      .from("studio_projects")
      .insert({
        user_id: guard.user.id,
        title: stringField(body, "title")?.slice(0, 120) ?? "Untitled episode",
        premise: premise ?? null,
        source_script: script ?? null,
        written_by: writtenBy,
        status: "draft",
      })
      .select("id")
      .single();
    if (error || !project) {
      throw new Error(`Failed to create project: ${error?.message}`);
    }
    const projectId = (project as { id: string }).id;

    try {
      const { draft, costUsd } = await draftStudioScript({
        premise,
        script,
      });
      await replaceProjectDraft(
        guard.admin,
        guard.user.id,
        projectId,
        draft,
        costUsd,
      );
    } catch (draftError) {
      await guard.admin
        .from("studio_projects")
        .delete()
        .eq("id", projectId)
        .eq("user_id", guard.user.id);
      throw draftError;
    }

    const full = await loadProject(guard.admin, projectId, guard.user.id);
    return NextResponse.json({ ok: true, project: full });
  } catch (error) {
    return serverError(error);
  }
}
