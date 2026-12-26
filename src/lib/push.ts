import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Web Push for Wonder OS (upgrade approved Dec 26, 2026).
 *
 * Self-hosted Web Push protocol with VAPID keys held only in Vercel
 * env (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT) — no
 * push provider account, no per-message cost. Members opt in from
 * My Profile ("Reminders from Wondrissa"); subscriptions live in
 * public.push_subscriptions (migration 020).
 *
 * Every function here fails soft:
 * - No VAPID env → sends are a logged no-op; the subscribe route
 *   reports `configured: false` and the profile toggle stays off.
 * - Migration 020 not applied yet → storage errors are reported as
 *   `storageReady: false`, never thrown into the caller's flow.
 * - A push endpoint the push service reports gone (404/410) has its
 *   row deleted, so dead devices prune themselves.
 *
 * Wondrissa's rounds call sendPushToUser alongside her DMs (see
 * src/lib/greeter.ts); a push failure never fails a DM or a round.
 */

const TABLE = "push_subscriptions";

export interface PushSubscriptionKeys {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export function getVapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}

export function hasVapidEnv(): boolean {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT,
  );
}

// web-push is a CommonJS module with no default export; a static
// import of it resolves to undefined under webpack's ESM interop and
// breaks route module loading. It is therefore loaded lazily, on
// first send, via a dynamic import (Node's CJS interop puts the real
// API on .default), and next.config.ts keeps it external.
type WebPushModule = typeof import("web-push");

let cachedWp: WebPushModule | null = null;
let vapidConfigured = false;

async function loadWebPush(): Promise<WebPushModule | null> {
  if (!hasVapidEnv()) return null;
  if (!cachedWp) {
    try {
      const mod = (await import("web-push")) as unknown as {
        default?: WebPushModule;
      } & WebPushModule;
      cachedWp = mod.default ?? mod;
    } catch {
      return null;
    }
  }
  if (!vapidConfigured) {
    cachedWp.setVapidDetails(
      process.env.VAPID_SUBJECT as string,
      process.env.VAPID_PUBLIC_KEY as string,
      process.env.VAPID_PRIVATE_KEY as string,
    );
    vapidConfigured = true;
  }
  return cachedWp;
}

/** True when the error looks like "relation does not exist" (migration 020 pending). */
function isMissingTableError(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    /push_subscriptions/.test(error.message ?? "") &&
      /does not exist|not find|schema cache/i.test(error.message ?? "")
  );
}

export interface SubscriptionState {
  storageReady: boolean;
  count: number;
}

/** How many devices this member has subscribed (0 + storageReady:false pre-migration). */
export async function countUserSubscriptions(
  admin: SupabaseClient,
  userId: string,
): Promise<SubscriptionState> {
  // A plain select, not a HEAD count: PostgREST answers a HEAD on a
  // missing table without surfacing the PGRST205 error to supabase-js,
  // which would falsely report storage ready before migration 020.
  // A member holds a handful of device rows at most, so counting the
  // returned ids is exact.
  const { data, error } = await admin
    .from(TABLE)
    .select("id")
    .eq("user_id", userId);
  if (error) {
    if (isMissingTableError(error)) return { storageReady: false, count: 0 };
    throw new Error(error.message);
  }
  return { storageReady: true, count: data?.length ?? 0 };
}

export type SaveSubscriptionResult =
  | { saved: true }
  | { saved: false; reason: "storage_not_ready" };

/**
 * Insert or refresh one device subscription for a member. Keyed on the
 * endpoint (globally unique), so re-subscribing the same browser
 * refreshes its keys and owner instead of duplicating rows.
 */
export async function saveSubscription(
  admin: SupabaseClient,
  userId: string,
  sub: PushSubscriptionKeys,
  userAgent: string | null,
): Promise<SaveSubscriptionResult> {
  const { error } = await admin.from(TABLE).upsert(
    {
      user_id: userId,
      endpoint: sub.endpoint,
      p256dh: sub.p256dh,
      auth: sub.auth,
      user_agent: userAgent,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" },
  );
  if (error) {
    if (isMissingTableError(error)) {
      return { saved: false, reason: "storage_not_ready" };
    }
    throw new Error(error.message);
  }
  return { saved: true };
}

/** Remove one of the member's own subscriptions (scoped to their id). */
export async function removeSubscription(
  admin: SupabaseClient,
  userId: string,
  endpoint: string,
): Promise<SaveSubscriptionResult> {
  const { error } = await admin
    .from(TABLE)
    .delete()
    .eq("user_id", userId)
    .eq("endpoint", endpoint);
  if (error) {
    if (isMissingTableError(error)) {
      return { saved: false, reason: "storage_not_ready" };
    }
    throw new Error(error.message);
  }
  return { saved: true };
}

export interface PushPayload {
  title: string;
  body: string;
  /** Same-origin path opened when the notification is tapped. */
  url: string;
}

export interface PushSendOutcome {
  /** Devices a send was attempted on (0 = no subscription / not configured). */
  attempted: number;
  sent: number;
  failed: number;
  /** Rows deleted because the push service reported them gone. */
  pruned: number;
  reason?: string;
}

/**
 * Send one push to every device a member has subscribed. Graceful
 * no-op when VAPID is unconfigured, the member never subscribed, or
 * the table is not there yet — Wondrissa's DM always lands regardless.
 */
export async function sendPushToUser(
  admin: SupabaseClient,
  userId: string,
  payload: PushPayload,
): Promise<PushSendOutcome> {
  const base: PushSendOutcome = { attempted: 0, sent: 0, failed: 0, pruned: 0 };
  const wp = await loadWebPush();
  if (!wp) {
    return { ...base, reason: "vapid_not_configured" };
  }

  const { data: rows, error } = await admin
    .from(TABLE)
    .select("endpoint, p256dh, auth")
    .eq("user_id", userId);
  if (error) {
    if (isMissingTableError(error)) {
      return { ...base, reason: "storage_not_ready" };
    }
    throw new Error(error.message);
  }
  if (!rows || rows.length === 0) {
    return { ...base, reason: "no_subscriptions" };
  }

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url,
    icon: "/icons/icon-192.png",
  });

  let sent = 0;
  let failed = 0;
  let pruned = 0;
  for (const row of rows as PushSubscriptionKeys[]) {
    try {
      await wp.sendNotification(
        {
          endpoint: row.endpoint,
          keys: { p256dh: row.p256dh, auth: row.auth },
        },
        body,
      );
      sent += 1;
    } catch (sendError) {
      const statusCode = (sendError as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        // The browser dropped this subscription — prune the row.
        const { error: deleteError } = await admin
          .from(TABLE)
          .delete()
          .eq("endpoint", row.endpoint);
        if (!deleteError) pruned += 1;
      } else {
        failed += 1;
      }
    }
  }

  return { attempted: rows.length, sent, failed, pruned };
}
