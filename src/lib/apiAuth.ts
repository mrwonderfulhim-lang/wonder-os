import "server-only";

import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

function secretsMatch(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(providedBuffer, expectedBuffer);
}

/**
 * Guard for agent-facing routes. Returns an error response when the request
 * must not proceed, or null when it may.
 *
 * Fails closed: if MISSION_CONTROL_API_KEY is unset the route returns 503
 * instead of running open.
 */
export function requireMissionControlApiKey(
  request: Request,
): NextResponse | null {
  const expected = process.env.MISSION_CONTROL_API_KEY;
  if (!expected) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "MISSION_CONTROL_API_KEY is not configured; agent API is disabled",
      },
      { status: 503 },
    );
  }
  const provided = request.headers.get("x-api-key");
  if (!provided || !secretsMatch(provided, expected)) {
    return NextResponse.json(
      { ok: false, error: "Invalid or missing x-api-key header" },
      { status: 401 },
    );
  }
  return null;
}

/**
 * Guard for ops routes, which Vercel Cron also calls. Accepts either the
 * agent API key (x-api-key) or Vercel Cron's Authorization: Bearer
 * <CRON_SECRET>. Fails closed when neither secret is configured.
 */
export function requireOpsAccess(request: Request): NextResponse | null {
  const apiKey = process.env.MISSION_CONTROL_API_KEY;
  const cronSecret = process.env.CRON_SECRET;
  if (!apiKey && !cronSecret) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Neither MISSION_CONTROL_API_KEY nor CRON_SECRET is configured; ops API is disabled",
      },
      { status: 503 },
    );
  }
  const providedKey = request.headers.get("x-api-key");
  if (apiKey && providedKey && secretsMatch(providedKey, apiKey)) return null;

  const authorization = request.headers.get("authorization");
  if (cronSecret && authorization?.startsWith("Bearer ")) {
    if (secretsMatch(authorization.slice("Bearer ".length), cronSecret)) {
      return null;
    }
  }
  return NextResponse.json(
    { ok: false, error: "Unauthorized" },
    { status: 401 },
  );
}
