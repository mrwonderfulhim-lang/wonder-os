import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import {
  authenticateMember,
  findAvatarTarget,
  generateAvatarImage,
  parseAspectFromPrompt,
  recordAvatarGeneration,
  SUPPORTED_ASPECTS,
} from "@/lib/avatarBuilder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST /api/avatar-builder/generate { targetId, prompt, aspectRatio? }
 * — the spec's "Generate Avatar" button, server-side: ONE image from
 * the OpenRouter image model (429s retried with exponential backoff),
 * uploaded to the app-media bucket under avatars/<target>/, recorded
 * in the manifest history, and applied as the target's current
 * avatar — so the agent's dashboard card shows it immediately.
 *
 * The aspect comes from an explicit `aspectRatio` field, or from a
 * `--ar X:Y` parameter inside the prompt (the spec's behavior — the
 * parameter is stripped before the prompt is submitted).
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
    const target = targetId ? findAvatarTarget(targetId) : undefined;
    if (!target) return badRequest("A valid targetId is required");

    const rawPrompt = stringField(body, "prompt");
    if (!rawPrompt) return badRequest("A non-empty prompt is required");
    const parsed = parseAspectFromPrompt(rawPrompt.slice(0, 2000));
    if (!parsed.prompt) return badRequest("A non-empty prompt is required");

    const requestedAspect =
      stringField(body, "aspectRatio") ?? parsed.aspectRatio ?? "4:5";
    if (
      !(SUPPORTED_ASPECTS as readonly string[]).includes(requestedAspect)
    ) {
      return badRequest(`Unsupported aspect ratio: ${requestedAspect}`);
    }

    const image = await generateAvatarImage(parsed.prompt, requestedAspect);
    const { url, state } = await recordAvatarGeneration(
      auth.admin,
      target,
      image,
      parsed.prompt,
      requestedAspect,
    );
    return NextResponse.json({
      ok: true,
      url,
      aspectRatio: requestedAspect,
      targetId: target.id,
      state,
    });
  } catch (error) {
    return serverError(error);
  }
}
