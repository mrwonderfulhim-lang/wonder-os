import { NextResponse } from "next/server";
import { badRequest, readJsonBody, serverError } from "@/lib/http";
import { callCoachModel, sanitizeClientHistory } from "@/lib/coach";
import {
  buildGuestCompanionSystemPrompt,
  type CompanionMessage,
} from "@/lib/wondrissa";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The public companion — Wondrissa's embed (owner's ruling, Dec 29,
 * 2026 — item 5 of the six Wondrissa builds).
 *
 * POST /api/wondrissa/guest-chat { message, history? } — one exchange
 * with Wondrissa for a visitor who is NOT a member, served to the
 * embed page at /embed/wondrissa (and, through
 * public/wondrissa-embed.js, to any page that carries the widget —
 * the Square store, landing pages).
 *
 * PUBLIC-SAFETY SHAPE, deliberately:
 *   - No auth, and NO member data is read or written: no Supabase
 *     access at all in this route. The conversation is stateless —
 *     the client carries the session history and sends it back.
 *   - The same persona and the same hard boundaries (coaching not
 *     therapy, the 988 crisis override) as the member room, plus an
 *     honest guest framing (see buildGuestCompanionSystemPrompt).
 *   - Abuse brakes: per-IP in-memory rate limit (best-effort —
 *     serverless instances do not share memory, so this is a brake,
 *     not a wall), a 2,000-character message cap, and history
 *     truncated to the last 12 sanitized exchanges.
 */

const GUEST_HISTORY_LIMIT = 12;
const GUEST_MESSAGE_LIMIT = 2000;
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

const hits = new Map<string, number[]>();

function rateLimited(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter(
    (at) => now - at < RATE_LIMIT_WINDOW_MS,
  );
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT_MAX;
}

export async function POST(request: Request) {
  try {
    if (rateLimited(request)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "I need a moment to rest. Please try again in a few minutes.",
        },
        { status: 429 },
      );
    }

    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");
    const message =
      typeof body.message === "string"
        ? body.message.trim().slice(0, GUEST_MESSAGE_LIMIT)
        : "";
    if (!message) return badRequest("A non-empty message is required");

    const history = sanitizeClientHistory(body.history).slice(
      -GUEST_HISTORY_LIMIT,
    ) as CompanionMessage[];
    const exchange: CompanionMessage[] = [
      ...history,
      { role: "user", content: message },
    ];

    const reply = await callCoachModel(
      buildGuestCompanionSystemPrompt(),
      exchange,
    );

    return NextResponse.json({ ok: true, reply });
  } catch (error) {
    return serverError(error);
  }
}
