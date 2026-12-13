import { NextResponse } from "next/server";
import { requireOpsAccess } from "@/lib/apiAuth";
import { serverError } from "@/lib/http";
import { runOpsHeartbeat } from "@/lib/opsKernel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET|POST /api/ops/heartbeat
 * Runs one ops-kernel heartbeat (triggers + queued steps) against Supabase.
 * Vercel Cron calls GET with Authorization: Bearer <CRON_SECRET> when
 * CRON_SECRET is set; agents may call POST with x-api-key.
 * Needs the ops migrations applied.
 */
async function handle(request: Request) {
  const denied = requireOpsAccess(request);
  if (denied) return denied;
  try {
    const summary = await runOpsHeartbeat();
    return NextResponse.json(summary, { status: summary.ok ? 200 : 503 });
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
