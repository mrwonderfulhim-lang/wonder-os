import { NextResponse } from "next/server";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { serverError } from "@/lib/http";
import { answerMemberDm } from "@/lib/agentReply";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/agents/reply — the two-way DM trigger (owner's rule,
 * Dec 29, 2026: "All agents need to be 2way agents" — item 7).
 *
 * Called by the message thread page right after a member's send
 * lands in their conversation with Wondrissa. The request carries
 * the member's own Supabase access token; the token is verified
 * against Supabase Auth, and the reply engine (src/lib/agentReply.ts)
 * derives everything else server-side from the member↔Wondrissa pair
 * — which thread, whether the latest message is the member's and
 * unanswered, and which hat answers (Category Concierge if the
 * thread's latest nudge was a shelf nudge; Wondrissa the Companion
 * otherwise). No client-supplied conversation or persona is trusted.
 * Safe to call redundantly: unanswered-latest-message + per-message
 * dedupe make repeat calls no-ops.
 */
export async function POST(request: Request) {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }

  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Missing Authorization: Bearer <access token>" },
      { status: 401 },
    );
  }

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      return NextResponse.json(
        { ok: false, error: "Invalid or expired access token" },
        { status: 401 },
      );
    }
    const outcome = await answerMemberDm(admin, data.user);
    return NextResponse.json({ ok: true, ...outcome });
  } catch (error) {
    return serverError(error);
  }
}
