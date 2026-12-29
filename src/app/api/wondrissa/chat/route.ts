import { NextResponse } from "next/server";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError } from "@/lib/http";
import { callCoachModel, sanitizeClientHistory } from "@/lib/coach";
import {
  buildCompanionSystemPrompt,
  loadCompanionHistory,
  markCompanionActive,
  saveCompanionMessage,
  COMPANION_HISTORY_LIMIT,
  type CompanionMessage,
} from "@/lib/wondrissa";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Wondrissa, the Companion (owner's ruling, Dec 29, 2026 — item 1 of
 * the six Wondrissa builds).
 *
 * GET  /api/wondrissa/chat — the member's persisted companion history
 *      (if the companion_messages table exists yet).
 * POST /api/wondrissa/chat { message, history? } — one companion
 *      exchange. The request carries the member's own Supabase access
 *      token (Authorization: Bearer <token>); the token is verified
 *      against Supabase Auth and OpenRouter is called server-side via
 *      the coach's transport — the API key never reaches the client.
 *      Both sides of the exchange are persisted (best-effort until
 *      migration 202602080022 is applied; until then the client
 *      carries the session history and sends it back as `history`).
 */

async function authenticate(request: Request) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (!token) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Missing Authorization: Bearer <access token>" },
        { status: 401 },
      ),
    };
  }
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Invalid or expired access token" },
        { status: 401 },
      ),
    };
  }
  return { admin, user: data.user };
}

function envGuard() {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }
  return null;
}

export async function GET(request: Request) {
  const guard = envGuard();
  if (guard) return guard;

  try {
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    const { admin, user } = auth;

    const history = await loadCompanionHistory(admin, user.id);
    return NextResponse.json({ ok: true, history });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const guard = envGuard();
  if (guard) return guard;

  try {
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    const { admin, user } = auth;

    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");
    const message =
      typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    if (!message) return badRequest("A non-empty message is required");

    // Prefer the member's persisted history; fall back to the history
    // the client carries for this session (used until the
    // companion_messages migration is applied).
    let history = await loadCompanionHistory(admin, user.id);
    if (history.length === 0) {
      history = sanitizeClientHistory(body.history) as CompanionMessage[];
    }
    const exchange: CompanionMessage[] = [
      ...history.slice(-(COMPANION_HISTORY_LIMIT - 1)),
      { role: "user", content: message },
    ];

    const reply = await callCoachModel(buildCompanionSystemPrompt(), exchange);

    await saveCompanionMessage(admin, user.id, {
      role: "user",
      content: message,
    });
    await saveCompanionMessage(admin, user.id, {
      role: "assistant",
      content: reply,
    });
    await markCompanionActive(admin);

    return NextResponse.json({ ok: true, reply });
  } catch (error) {
    return serverError(error);
  }
}
