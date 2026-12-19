import { NextResponse } from "next/server";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { badRequest, readJsonBody, serverError } from "@/lib/http";
import { sanitizeClientHistory, type CoachMessage } from "@/lib/coach";
import {
  buildIntensiveSystemPrompt,
  callIntensiveModel,
  intensiveWeek,
  loadIntensiveHistory,
  loadIntensiveProgress,
  markIntensiveActive,
  memberOwnsIntensive,
  nextStep,
  sanitizeClientProgress,
  saveIntensiveMessage,
  saveIntensiveProgress,
  INTENSIVE_HISTORY_LIMIT,
  type IntensiveProgress,
} from "@/lib/intensive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The Unbothered Intensive Guide (created Dec 19, 2026).
 *
 * GET  /api/intensive/chat — { owned, history, progress }: the
 *      member's entitlement state, persisted guide history, and
 *      4-week progress (intensive_progress; fails soft to defaults
 *      until migration 202602080016 is applied).
 * POST /api/intensive/chat — one of:
 *      { message, history?, progress? }  a guided exchange;
 *      { action: "advance", progress? }  complete the current step
 *          (teaching → assignments → check-in → next week; Week 4's
 *          check-in completes the Intensive);
 *      { action: "toggle_assignment", assignmentId, progress? }
 *          mark one of the book's MOVEs done / not done.
 *
 * Everything is gated by the `intensive-unbothered` entitlement —
 * non-owners get { ok: true, owned: false } and nothing else. The
 * request carries the member's own Supabase access token; OpenRouter
 * is called server-side via the coach's model helper, so the API key
 * never reaches the client. The operating agent is HabitForge (see
 * src/lib/intensive.ts); the voice in the room is mrwonderfulhim™.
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

/**
 * Resolve the member's progress: the persisted row wins; a
 * client-carried progress (pre-migration sessions) is used when the
 * table has nothing yet.
 */
async function resolveProgress(
  admin: Parameters<typeof loadIntensiveProgress>[0],
  userId: string,
  clientRaw: unknown,
): Promise<IntensiveProgress> {
  const stored = await loadIntensiveProgress(admin, userId);
  if (stored.startedAt || stored.completedAssignments.length > 0) {
    return stored;
  }
  return sanitizeClientProgress(clientRaw) ?? stored;
}

export async function GET(request: Request) {
  const guard = envGuard();
  if (guard) return guard;

  try {
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    const { admin, user } = auth;

    const owned = await memberOwnsIntensive(admin, user);
    if (!owned) {
      return NextResponse.json({ ok: true, owned: false });
    }
    const [history, progress] = await Promise.all([
      loadIntensiveHistory(admin, user.id),
      loadIntensiveProgress(admin, user.id),
    ]);
    return NextResponse.json({ ok: true, owned: true, history, progress });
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

    const owned = await memberOwnsIntensive(admin, user);
    if (!owned) {
      return NextResponse.json({ ok: true, owned: false });
    }

    const body = await readJsonBody(request);
    if (!body) return badRequest("JSON body required");

    /* ------------------------------------------------ step actions */
    if (body.action === "advance" || body.action === "toggle_assignment") {
      let progress = await resolveProgress(admin, user.id, body.progress);

      if (body.action === "toggle_assignment") {
        const assignmentId =
          typeof body.assignmentId === "string" ? body.assignmentId : "";
        const week = intensiveWeek(progress.currentWeek);
        if (!week.assignments.some((a) => a.id === assignmentId)) {
          return badRequest("Unknown assignment for the current week");
        }
        const has = progress.completedAssignments.includes(assignmentId);
        progress = {
          ...progress,
          startedAt: progress.startedAt ?? new Date().toISOString(),
          completedAssignments: has
            ? progress.completedAssignments.filter((id) => id !== assignmentId)
            : [...progress.completedAssignments, assignmentId],
        };
      } else {
        const advanced = nextStep(progress);
        if (!advanced) {
          return NextResponse.json({ ok: true, owned: true, progress });
        }
        progress = {
          ...advanced,
          startedAt: progress.startedAt ?? new Date().toISOString(),
        };
      }

      await saveIntensiveProgress(admin, user.id, progress);
      await markIntensiveActive(admin);
      return NextResponse.json({ ok: true, owned: true, progress });
    }

    /* ---------------------------------------------------- chat turn */
    const message =
      typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    if (!message) return badRequest("A non-empty message is required");

    const progress = await resolveProgress(admin, user.id, body.progress);
    const started: IntensiveProgress = {
      ...progress,
      startedAt: progress.startedAt ?? new Date().toISOString(),
    };
    if (!progress.startedAt) {
      await saveIntensiveProgress(admin, user.id, started);
    }

    let history = await loadIntensiveHistory(admin, user.id);
    if (history.length === 0) {
      history = sanitizeClientHistory(body.history);
    }
    const exchange: CoachMessage[] = [
      ...history.slice(-(INTENSIVE_HISTORY_LIMIT - 1)),
      { role: "user", content: message },
    ];

    const systemPrompt = buildIntensiveSystemPrompt(started);
    const reply = await callIntensiveModel(systemPrompt, exchange);

    await saveIntensiveMessage(admin, user.id, {
      role: "user",
      content: message,
    });
    await saveIntensiveMessage(admin, user.id, {
      role: "assistant",
      content: reply,
    });
    await markIntensiveActive(admin);

    return NextResponse.json({
      ok: true,
      owned: true,
      reply,
      progress: started,
    });
  } catch (error) {
    return serverError(error);
  }
}
