import { NextResponse } from "next/server";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError } from "@/lib/http";
import {
  buildCoachSystemPrompt,
  callCoachModel,
  loadCoachHistory,
  loadMemberCoachContext,
  markCoachActive,
  sanitizeClientHistory,
  saveCoachMessage,
  COACH_HISTORY_LIMIT,
  type CoachMessage,
} from "@/lib/coach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GroundedGuide, the Wonder Coach (activated Dec 18, 2026).
 *
 * GET  /api/coach/chat — the member's persisted coach history (if the
 *      coach_messages table exists yet) plus their live coach context
 *      (phase, day, today's practice, checked-in status).
 * POST /api/coach/chat { message, history? } — one coaching exchange.
 *      The request carries the member's own Supabase access token
 *      (Authorization: Bearer <token>); the token is verified against
 *      Supabase Auth, the member's own portal state is loaded with the
 *      service role, and OpenRouter is called server-side — the API key
 *      never reaches the client. Both sides of the exchange are
 *      persisted (best-effort until migration 202602080009 is applied;
 *      until then the client carries the session history and sends it
 *      back as `history`).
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

    const [history, context] = await Promise.all([
      loadCoachHistory(admin, user.id),
      loadMemberCoachContext(admin, user),
    ]);
    return NextResponse.json({ ok: true, history, context });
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

    const context = await loadMemberCoachContext(admin, user);

    // Prefer the member's persisted history; fall back to the history
    // the client carries for this session (used until the
    // coach_messages migration is applied).
    let history = await loadCoachHistory(admin, user.id);
    if (history.length === 0) {
      history = sanitizeClientHistory(body.history);
    }
    const exchange: CoachMessage[] = [
      ...history.slice(-(COACH_HISTORY_LIMIT - 1)),
      { role: "user", content: message },
    ];

    const systemPrompt = buildCoachSystemPrompt(context);
    const reply = await callCoachModel(systemPrompt, exchange);

    await saveCoachMessage(admin, user.id, { role: "user", content: message });
    await saveCoachMessage(admin, user.id, {
      role: "assistant",
      content: reply,
    });
    await markCoachActive(admin);

    return NextResponse.json({ ok: true, reply, context });
  } catch (error) {
    return serverError(error);
  }
}
