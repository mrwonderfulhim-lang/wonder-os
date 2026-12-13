import { NextResponse } from "next/server";
import { requireOpsAccess } from "@/lib/apiAuth";
import { serverError } from "@/lib/http";
import { buildDaySummary } from "@/lib/daySummary";
import { buildMorningBriefing, resolveSummaryFormat } from "@/lib/opsSummaries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/ops/briefing (?format=text for plain text)
 * Morning briefing: health/status rollup from the dashboard tables plus
 * the ops-kernel briefing when its migrations are applied. Requires x-api-key
 * (MISSION_CONTROL_API_KEY) or Vercel Cron's Bearer CRON_SECRET.
 * Needs the ops migrations applied.
 */
export async function GET(request: Request) {
  const denied = requireOpsAccess(request);
  if (denied) return denied;
  try {
    const day = await buildDaySummary();
    let ops = null;
    let opsNote: string | undefined;
    try {
      ops = await buildMorningBriefing();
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
      health: day.healthCheck,
      agents: day.agents,
      tasks: day.tasks,
      metrics: day.metrics,
      pendingVerifications: day.pendingVerifications,
      ops,
      ...(opsNote ? { opsNote } : {}),
    });
  } catch (error) {
    return serverError(error);
  }
}
