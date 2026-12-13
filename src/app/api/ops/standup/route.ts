import { NextResponse } from "next/server";
import { requireOpsAccess } from "@/lib/apiAuth";
import { buildDaySummary } from "@/lib/daySummary";
import { serverError } from "@/lib/http";
import {
  buildStandupSummary,
  parseStandupWindowHours,
  resolveSummaryFormat,
} from "@/lib/opsSummaries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/ops/standup (?hours=24&format=text)
 * Standup / End-of-Day Run summary: today's chronological activities,
 * tasks, metrics, and health check from the dashboard tables, plus the
 * ops-kernel standup when its migrations are applied. Requires x-api-key
 * (MISSION_CONTROL_API_KEY) or Vercel Cron's Bearer CRON_SECRET.
 * Needs the ops migrations applied.
 */
export async function GET(request: Request) {
  const denied = requireOpsAccess(request);
  if (denied) return denied;
  try {
    const endOfDay = await buildDaySummary();
    let ops = null;
    let opsNote: string | undefined;
    try {
      ops = await buildStandupSummary(parseStandupWindowHours(request));
    } catch {
      opsNote = "Ops kernel unavailable (run the ops migrations to enable).";
    }
    if (resolveSummaryFormat(request) === "text" && ops) {
      return new Response(ops.text, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    return NextResponse.json({
      ok: true,
      endOfDay,
      ops,
      ...(opsNote ? { opsNote } : {}),
    });
  } catch (error) {
    return serverError(error);
  }
}
