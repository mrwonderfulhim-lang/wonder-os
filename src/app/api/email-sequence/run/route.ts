import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { numberField, readJsonBody, serverError } from "@/lib/http";
import { runWelcomeSequence } from "@/lib/welcomeSequence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/email-sequence/run — send every due step of the Wonder
 * OS welcome sequence (owner's copy, Dec 31, 2026).
 *
 * Called daily by the order-watcher host cron. It is gated by a
 * dedicated shared secret, mirroring the avatar grant route:
 *
 * - Header: `x-email-sequence-secret: <EMAIL_SEQUENCE_SECRET>`.
 * - While EMAIL_SEQUENCE_SECRET is unset in the server env, the
 *   route FAILS CLOSED (503) — it sends nothing to anyone. Setting
 *   the env var (and giving the cron the same value) is the owner's
 *   switch-on step, alongside the Resend envs in src/lib/email.ts.
 *
 * Body (all optional): { cap } — max send attempts this run
 * (1..200, default 50). Each member receives at most one step per
 * run: the earliest due, unsent one. A step is recorded only when
 * the send is confirmed, so while Resend is unconfigured the run
 * reports the attempts as failures ("not_configured") and marks
 * nothing sent.
 *
 * Until migration 202602080027 is applied the sends table does not
 * exist and the route answers 503 with code
 * "welcome_sequence_not_live" — the cron treats that as "not armed
 * yet", never as a silent success.
 */
export async function POST(request: Request) {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }

  const secret = process.env.EMAIL_SEQUENCE_SECRET;
  if (!secret) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Welcome sequence is locked — EMAIL_SEQUENCE_SECRET is not set on the server.",
      },
      { status: 503 },
    );
  }
  const presented = request.headers.get("x-email-sequence-secret") ?? "";
  const expected = Buffer.from(secret);
  const given = Buffer.from(presented);
  if (
    given.length !== expected.length ||
    !timingSafeEqual(given, expected)
  ) {
    return NextResponse.json(
      { ok: false, error: "Invalid email sequence secret" },
      { status: 401 },
    );
  }

  try {
    const body = await readJsonBody(request);
    const cap = body ? numberField(body, "cap") : undefined;

    const admin = getSupabaseAdmin();
    const summary = await runWelcomeSequence(admin, { cap });

    if (!summary.ok) {
      return NextResponse.json(
        {
          ...summary,
          ok: false,
          code: summary.code,
          error:
            "Welcome sequence is not live yet — migration 202602080027 has not been applied. Nothing was sent.",
        },
        { status: 503 },
      );
    }

    return NextResponse.json({ ...summary, ok: true });
  } catch (error) {
    return serverError(error);
  }
}
