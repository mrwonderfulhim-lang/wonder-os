import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, numberField, readJsonBody, serverError, stringField } from "@/lib/http";
import {
  applyAvatarCredit,
  avatarCreditPackFor,
  findOrInviteAvatarUser,
} from "@/lib/avatarCredits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/avatar-builder/grant — credit a buyer's account after a
 * store purchase (owner's client-product ruling, Dec 31, 2026).
 *
 * This is the ONLY way avatar credits enter an account from outside
 * the app. It is called by the Square order watcher (which matches
 * the three credit packs in order emails) and by hand for Whop
 * orders, and it is gated by a dedicated shared secret:
 *
 * - Header: `x-avatar-grant-secret: <AVATAR_GRANT_SECRET>`.
 * - While AVATAR_GRANT_SECRET is unset in the server env, the route
 *   FAILS CLOSED (503) — it grants nothing, invites nobody, exactly
 *   like the locked Square webhook. Setting the env var (and giving
 *   the watcher the same value) is the owner's switch-on step.
 *
 * Body: { email, packKey?, credits?, orderRef?, source? }
 * - packKey names one of the three packs and fixes the amount
 *   server-side (a caller can never inflate a pack).
 * - credits (1..1000) is for manual/comp grants without a pack.
 * The buyer is resolved by checkout email — an existing member, or a
 * fresh invite whose account already holds the credits when they set
 * their password. The movement lands in the ledger as kind
 * 'purchase' (pack) or 'grant' (manual), ref = the order reference.
 *
 * Until migration 202602080025 is applied the ledger is not live and
 * the route answers 503 — the watcher treats that as ALERT + hold,
 * never as a silent success.
 */
export async function POST(request: Request) {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }

  const secret = process.env.AVATAR_GRANT_SECRET;
  if (!secret) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Avatar credit granting is locked — AVATAR_GRANT_SECRET is not set on the server.",
      },
      { status: 503 },
    );
  }
  const presented = request.headers.get("x-avatar-grant-secret") ?? "";
  const expected = Buffer.from(secret);
  const given = Buffer.from(presented);
  if (
    given.length !== expected.length ||
    !timingSafeEqual(given, expected)
  ) {
    return NextResponse.json(
      { ok: false, error: "Invalid grant secret" },
      { status: 401 },
    );
  }

  try {
    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");

    const email = stringField(body, "email")?.toLowerCase();
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return badRequest("A valid buyer email is required");
    }

    const packKey = stringField(body, "packKey");
    const pack = packKey ? avatarCreditPackFor(packKey) : undefined;
    if (packKey && !pack) {
      return badRequest(`Unknown avatar credit pack: ${packKey}`);
    }

    let credits = pack?.credits;
    if (credits === undefined) {
      const manual = numberField(body, "credits");
      if (
        manual === undefined ||
        !Number.isInteger(manual) ||
        manual < 1 ||
        manual > 1000
      ) {
        return badRequest(
          "Provide a packKey or a credits amount between 1 and 1000",
        );
      }
      credits = manual;
    }

    const orderRef = stringField(body, "orderRef") ?? null;
    const source = stringField(body, "source") ?? (pack ? "square" : "manual");
    const kind = pack ? "purchase" : "grant";
    const ref =
      orderRef ?? (pack ? `${source}:${pack.key}` : `${source}:manual`);

    const admin = getSupabaseAdmin();

    const user = await findOrInviteAvatarUser(admin, email);
    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          error: `Could not resolve or invite an account for ${email}`,
        },
        { status: 502 },
      );
    }

    let balance: number;
    try {
      balance = await applyAvatarCredit(admin, user.id, credits, kind, ref);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "credit grant failed";
      // The ledger tables/function are missing until migration
      // 202602080025 is applied — say so plainly so the caller holds
      // the order instead of believing it landed.
      const notLive =
        message.includes("apply_avatar_credit") ||
        message.includes("avatar_credit");
      return NextResponse.json(
        {
          ok: false,
          code: notLive ? "credits_not_live" : "grant_failed",
          error: notLive
            ? "Avatar credits are not live yet — migration 202602080025 has not been applied. Hold the order; do not treat this as granted."
            : message,
        },
        { status: notLive ? 503 : 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      userId: user.id,
      email,
      granted: credits,
      packKey: pack?.key ?? null,
      balance,
    });
  } catch (error) {
    return serverError(error);
  }
}
