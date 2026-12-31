import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError, stringField } from "@/lib/http";
import { resolveUserRole } from "@/lib/portal";
import {
  authenticateMember,
  findAvatarTarget,
  generateAvatarImage,
  parseAspectFromPrompt,
  recordAvatarGeneration,
  recordMemberAvatarGeneration,
  MEMBER_AVATAR_TARGET_ID,
  SUPPORTED_ASPECTS,
} from "@/lib/avatarBuilder";
import {
  applyAvatarCredit,
  getAvatarCreditState,
} from "@/lib/avatarCredits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST /api/avatar-builder/generate { targetId, prompt, aspectRatio? }
 *
 * Two modes (owner's client-product ruling, Dec 31, 2026):
 *
 * - House targets (the 22 agents + the owner's personal target) —
 *   OWNER ONLY. A member token asking for one gets a 403. Generation
 *   is unlimited for the owner: ONE image from the OpenRouter image
 *   model, uploaded under avatars/<target>/, recorded in the manifest
 *   and applied to the agent's card.
 * - "my-avatar" — the member's own portrait. Costs ONE avatar credit
 *   for ordinary members (the owner and comped 'avatar-unlimited'
 *   accounts never spend). The credit is spent ONLY after the image
 *   has been generated, stored and applied — a failed generation
 *   (provider refusal, upload error, anything) never deducts. At
 *   zero credits the request is refused before the provider is
 *   called, with a `no_credits` code the builder turns into the buy
 *   panel. Until migration 202602080025 switches the credit ledger
 *   on, member generation is refused with an honest setup notice.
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
    if (!targetId) return badRequest("A valid targetId is required");
    const isMemberMode = targetId === MEMBER_AVATAR_TARGET_ID;
    const target = isMemberMode ? undefined : findAvatarTarget(targetId);
    if (!isMemberMode && !target) {
      return badRequest("A valid targetId is required");
    }

    if (!isMemberMode) {
      const role = await resolveUserRole(auth.admin, auth.user);
      if (role !== "admin") {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Agent portraits belong to the house — members build their own avatar in My Avatar mode.",
          },
          { status: 403 },
        );
      }
    }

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

    if (!isMemberMode) {
      const image = await generateAvatarImage(parsed.prompt, requestedAspect);
      const { url, state } = await recordAvatarGeneration(
        auth.admin,
        target!,
        image,
        parsed.prompt,
        requestedAspect,
      );
      return NextResponse.json({
        ok: true,
        url,
        aspectRatio: requestedAspect,
        targetId: target!.id,
        state,
      });
    }

    // ---- My Avatar mode: the credit gate runs BEFORE the provider.
    const credits = await getAvatarCreditState(auth.admin, auth.user);
    if (!credits.unlimited) {
      if (!credits.available) {
        return NextResponse.json(
          {
            ok: false,
            code: "credits_not_live",
            error:
              "Avatar credits are still being switched on — generation opens the moment the credits ledger goes live. Nothing was charged.",
          },
          { status: 503 },
        );
      }
      if ((credits.balance ?? 0) < 1) {
        return NextResponse.json(
          {
            ok: false,
            code: "no_credits",
            error:
              "You're out of avatar credits — grab a pack and they'll land on this account automatically after checkout.",
          },
          { status: 402 },
        );
      }
    }

    const image = await generateAvatarImage(parsed.prompt, requestedAspect);
    const { url, state } = await recordMemberAvatarGeneration(
      auth.admin,
      auth.user.id,
      image,
      parsed.prompt,
      requestedAspect,
    );

    // The portrait exists and is live on the member's profile — only
    // NOW does the credit move. If the ledger write itself fails, the
    // member keeps the portrait (never punish a paid generation for a
    // bookkeeping error) and the miss is logged for reconciliation.
    let balance = credits.balance;
    if (!credits.unlimited) {
      try {
        balance = await applyAvatarCredit(
          auth.admin,
          auth.user.id,
          -1,
          "spend",
          `generate:${url}`,
        );
      } catch (spendError) {
        console.error(
          "avatar credit spend failed after successful generation",
          auth.user.id,
          spendError,
        );
      }
    }

    return NextResponse.json({
      ok: true,
      url,
      aspectRatio: requestedAspect,
      targetId: MEMBER_AVATAR_TARGET_ID,
      state,
      credits: { ...credits, balance },
    });
  } catch (error) {
    return serverError(error);
  }
}
