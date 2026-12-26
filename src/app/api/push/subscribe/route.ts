import { NextResponse } from "next/server";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { serverError } from "@/lib/http";
import {
  countUserSubscriptions,
  getVapidPublicKey,
  hasVapidEnv,
  removeSubscription,
  saveSubscription,
} from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Web Push subscriptions (upgrade approved Dec 26, 2026).
 *
 * GET    /api/push/subscribe — { configured, publicKey, subscriptions,
 *          storageReady } for the signed-in member. The profile
 *          toggle uses it to learn the VAPID public key (the private
 *          key never leaves the server) and its current state.
 * POST   /api/push/subscribe — save this device's subscription
 *          ({ subscription: { endpoint, keys: { p256dh, auth } } }).
 * DELETE /api/push/subscribe — remove this device's subscription
 *          ({ endpoint }).
 *
 * Safety model (same pattern as /api/account/delete): the caller is
 * identified ONLY by their Supabase access token, verified server-
 * side; any user id in the body is ignored, so a member can only ever
 * touch their own subscriptions. Writes run with the service role.
 *
 * Fails soft before migration 020 is applied: GET reports
 * storageReady:false and POST/DELETE return 503 storage_not_ready
 * instead of crashing — the toggle simply stays unavailable until
 * the table exists, then works with no redeploy.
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

function storageNotReady() {
  return NextResponse.json(
    {
      ok: false,
      error: "storage_not_ready",
      message:
        "Push reminders are still being set up. Try again soon — no action needed from you.",
    },
    { status: 503 },
  );
}

export async function GET(request: Request) {
  const guard = envGuard();
  if (guard) return guard;
  try {
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    const { admin, user } = auth;
    const state = await countUserSubscriptions(admin, user.id);
    return NextResponse.json({
      ok: true,
      configured: hasVapidEnv(),
      publicKey: getVapidPublicKey(),
      subscriptions: state.count,
      storageReady: state.storageReady,
    });
  } catch (error) {
    return serverError(error);
  }
}

interface SubscribeBody {
  subscription?: {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
}

export async function POST(request: Request) {
  const guard = envGuard();
  if (guard) return guard;
  try {
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    const { admin, user } = auth;

    const body = (await request.json().catch(() => null)) as
      | SubscribeBody
      | null;
    const endpoint = body?.subscription?.endpoint;
    const p256dh = body?.subscription?.keys?.p256dh;
    const authKey = body?.subscription?.keys?.auth;
    if (
      typeof endpoint !== "string" ||
      !endpoint.startsWith("https://") ||
      typeof p256dh !== "string" ||
      p256dh.length === 0 ||
      typeof authKey !== "string" ||
      authKey.length === 0
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid push subscription" },
        { status: 400 },
      );
    }

    const result = await saveSubscription(
      admin,
      user.id,
      { endpoint, p256dh, auth: authKey },
      request.headers.get("user-agent"),
    );
    if (!result.saved) return storageNotReady();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: Request) {
  const guard = envGuard();
  if (guard) return guard;
  try {
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    const { admin, user } = auth;

    const body = (await request.json().catch(() => null)) as {
      endpoint?: unknown;
    } | null;
    const endpoint = body?.endpoint;
    if (typeof endpoint !== "string" || endpoint.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Missing endpoint" },
        { status: 400 },
      );
    }

    const result = await removeSubscription(admin, user.id, endpoint);
    if (!result.saved) return storageNotReady();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
