import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import {
  authenticateMember,
  parseAspectFromPrompt,
  refineAvatarPrompt,
} from "@/lib/avatarBuilder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/avatar-builder/refine { prompt } — the spec's "Refine
 * Prompt" button, server-side: a chat model rewrites the prompt to be
 * more descriptive and cinematic (no new subjects/styles, no --ar
 * parameters in the output — the client re-appends the chosen aspect).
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
    const rawPrompt = stringField(body, "prompt");
    if (!rawPrompt) return badRequest("A non-empty prompt is required");
    // Parameters are stripped before refining (the spec's system prompt
    // forbids them in the output; the client re-appends the aspect).
    const { prompt } = parseAspectFromPrompt(rawPrompt.slice(0, 2000));
    if (!prompt) return badRequest("A non-empty prompt is required");

    const refined = await refineAvatarPrompt(prompt);
    return NextResponse.json({ ok: true, refined });
  } catch (error) {
    return serverError(error);
  }
}
