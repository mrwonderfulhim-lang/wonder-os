import { NextResponse } from "next/server";
import { requireOpsAccess } from "@/lib/apiAuth";
import { serverError } from "@/lib/http";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { runAgentRounds } from "@/lib/greeter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET|POST /api/agents/rounds
 *
 * Wondrissa's daily rounds (approved Dec 25, 2026): greet members the
 * signup hook missed, send due day-2/day-4 profile-completion nudges,
 * and send gentle re-engagement DMs to members with no check-in in 3+
 * days. Fully deduped via activities rows — re-running never
 * double-messages anyone.
 *
 * Guarded exactly like /api/ops/briefing: x-api-key
 * (MISSION_CONTROL_API_KEY) or Vercel Cron's Bearer CRON_SECRET.
 * Wired as a daily Vercel cron in vercel.json.
 *
 * Ops-only testing aid: ?asOf=<ISO timestamp> simulates the clock for
 * the day-based eligibility rules so the nudge schedule can be
 * verified without waiting days. It never widens who can be messaged —
 * every send is still deduped and capped.
 */
async function handle(request: Request) {
  const denied = requireOpsAccess(request);
  if (denied) return denied;
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const asOfRaw = url.searchParams.get("asOf");
  let now = new Date();
  if (asOfRaw) {
    const parsed = new Date(asOfRaw);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json(
        { ok: false, error: "asOf must be a valid ISO timestamp" },
        { status: 400 },
      );
    }
    now = parsed;
  }

  try {
    const summary = await runAgentRounds(getSupabaseAdmin(), now);
    return NextResponse.json(summary);
  } catch (error) {
    return serverError(error);
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
