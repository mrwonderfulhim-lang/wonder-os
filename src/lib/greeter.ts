import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getOrCreateConversation } from "@/lib/social";
import { sendPushToUser } from "@/lib/push";
import { hasResendEnv, sendReengagementEmail } from "@/lib/email";
import { categorizeMembership, pickNextSurface } from "@/lib/concierge";

/**
 * Wondrissa, the Greeter (activated Dec 18, 2026, at the owner's request;
 * "goes active" upgrade approved Dec 25, 2026).
 *
 * Wondrissa is Wonder OS's face — agent-01 in config/agents.json. Her
 * live jobs:
 *
 *   1. A welcome post in the main Community feed for every new member
 *      (authored by Wondrissa, a dedicated system auth user whose
 *      profile display name is "Wondrissa", so the feed byline reads
 *      "Wondrissa" — never the anonymous "A fellow traveler").
 *   2. A personal welcome DM through the social messaging system
 *      (migration 015), pointing at three first steps: finish your
 *      profile, do today's check-in/practice, look around (Music room,
 *      Never Lost masterclass on /portal/live). When the profile is
 *      incomplete the DM names exactly what is missing and where to
 *      tap — the start of her profile-completion guide.
 *   3. Profile nudges on day 2 and day 4 after signup while the profile
 *      is still incomplete — one DM each, naming only what is still
 *      missing. The moment the profile is complete, nudging stops.
 *   4. Daily agent rounds (POST/GET /api/agents/rounds, ops-key/cron
 *      only): greet anyone the signup hook missed, send due profile
 *      nudges, and send a gentle re-engagement DM to members with no
 *      check-in in 3+ days (at most one per member per 7 days).
 *   5. A portal welcome card on the new member's /portal home for
 *      their first 7 days (rendered by the portal page itself; see
 *      src/app/portal/page.tsx).
 *
 * Every DM also mints a 'message' notification (migration 018) so the
 * member's bell lights up. If that insert fails — e.g. migration 018
 * has not been applied yet — the DM still lands and the failure is
 * logged as a `notification_failed` activity row instead of breaking
 * the greeting.
 *
 * Dec 26, 2026 upgrade: profile nudges and re-engagement DMs are also
 * mirrored to the member's subscribed devices as Web Push (migration
 * 020, src/lib/push.ts), and a re-engagement DM also sends its email
 * twin via Resend (src/lib/email.ts) once the owner's key is set.
 * Both mirrors fire only in the same moment — and under the same
 * dedupe rows — as the DM itself, so a member is never contacted
 * twice in one window; both fail soft and never break a round.
 *
 * Idempotency: every action is deduped by an `activities` row (agent
 * "Wondrissa", a per-action name, detail "user:<uuid>"), so re-running
 * the welcome route or the daily rounds never double-messages a
 * member.
 *
 * Every round of work also refreshes Wondrissa's row in the Mission
 * Control `agents` table (status active + heartbeat), so her presence
 * in the dashboard reflects the real work she is doing.
 */

export const WONDRISSA_EMAIL = "wondrissa@wonder-os.test";
export const WONDRISSA_DISPLAY_NAME = "Wondrissa";
export const WONDRISSA_TASK =
  "Greeter — welcomes new members (community post + personal DM), guides profile completion (day 2/4 nudges), runs daily re-engagement rounds";

/** The exact community welcome post Wondrissa leaves for each new member. */
export const WELCOME_POST_BODY =
  "Welcome to The Wonderful YOU 🙏 A new traveler just walked in and " +
  "started their Heart Reset™. Family, drop a word of encouragement " +
  "below — somebody's Day 1 starts today. You were never lost. Only " +
  "forgotten. Remember who you are. — Wondrissa ✨";

/** Greetings only fire while an account is this young (ms). */
export const GREETER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Hard cap on outbound DMs per rounds run. */
export const ROUNDS_DM_CAP = 50;

/**
 * Find Wondrissa's system user, creating her on first use. Her password is
 * generated in memory at creation time and never stored, returned, or
 * logged — she never signs in through the UI; the service role posts as
 * her. The self-signup trigger gives her a profiles row (role "client");
 * we set its display_name so community bylines read "Wondrissa".
 */
export async function ensureWondrissa(
  admin: SupabaseClient,
): Promise<{ id: string }> {
  const { data: list, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listError) throw new Error(listError.message);

  let wondrissa = list.users.find((u) => u.email === WONDRISSA_EMAIL) ?? null;

  if (!wondrissa) {
    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email: WONDRISSA_EMAIL,
        password: randomBytes(32).toString("hex"),
        email_confirm: true,
        user_metadata: {
          display_name: WONDRISSA_DISPLAY_NAME,
          system_agent: "wondrissa",
        },
      });
    if (createError) throw new Error(createError.message);
    wondrissa = created.user;
  }

  // Make sure her community byline reads "Wondrissa" (idempotent).
  const { error: profileError } = await admin
    .from("profiles")
    .update({ display_name: WONDRISSA_DISPLAY_NAME })
    .eq("id", wondrissa.id)
    .is("display_name", null);
  if (profileError) throw new Error(profileError.message);

  return { id: wondrissa.id };
}

/** Refresh Wondrissa's Mission Control presence after real work. */
async function touchWondrissaAgentRow(admin: SupabaseClient): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await admin
    .from("agents")
    .update({
      status: "active",
      current_task: WONDRISSA_TASK,
      last_seen: now,
      last_heartbeat: now,
    })
    .eq("name", WONDRISSA_DISPLAY_NAME);
  if (error) throw new Error(error.message);
}

async function hasActivity(
  admin: SupabaseClient,
  action: string,
  userId: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from("activities")
    .select("id")
    .eq("agent", WONDRISSA_DISPLAY_NAME)
    .eq("action", action)
    .eq("detail", `user:${userId}`)
    .limit(1);
  if (error) throw new Error(error.message);
  return Boolean(data && data.length > 0);
}

async function logActivity(
  admin: SupabaseClient,
  action: string,
  detail: string,
): Promise<void> {
  const { error } = await admin.from("activities").insert({
    agent: WONDRISSA_DISPLAY_NAME,
    action,
    detail,
  });
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------ profiles

export interface ProfileCompleteness {
  complete: boolean;
  /** Human labels for what is missing, e.g. "a profile photo". */
  missing: string[];
}

interface ProfileFields {
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
}

/**
 * Profile completeness from the real member profile fields (migration
 * 015): a display name, an avatar, and a bio. Location is optional
 * flavour and never required.
 */
export function assessProfile(fields: ProfileFields): ProfileCompleteness {
  const missing: string[] = [];
  if (!fields.display_name?.trim()) missing.push("your display name");
  if (!fields.avatar_url?.trim()) missing.push("a profile photo");
  if (!fields.bio?.trim()) missing.push("a short bio");
  return { complete: missing.length === 0, missing };
}

async function fetchProfileFields(
  admin: SupabaseClient,
  userId: string,
): Promise<ProfileFields | null> {
  const { data, error } = await admin
    .from("profiles")
    .select("display_name, avatar_url, bio")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ProfileFields | null) ?? null;
}

/** "a profile photo and a short bio" / "your display name, a profile photo and a short bio". */
function missingSentence(missing: string[]): string {
  if (missing.length <= 1) return missing.join("");
  if (missing.length === 2) return `${missing[0]} and ${missing[1]}`;
  return `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`;
}

// ----------------------------------------------------------------- DMs

export interface DmOutcome {
  sent: boolean;
  reason?: string;
  messageId?: string;
  notificationMinted?: boolean;
}

/**
 * Send one DM from Wondrissa through the existing social messaging
 * system and mint the matching 'message' notification. Callers own the
 * dedupe (activities) check; this helper only refuses blocked pairs.
 * Notification failure never fails the DM — it is logged instead, so
 * the flow works before and after migration 018 is applied.
 */
export async function sendWondrissaDm(
  admin: SupabaseClient,
  wondrissaId: string,
  recipientId: string,
  body: string,
): Promise<DmOutcome> {
  if (recipientId === wondrissaId) {
    return { sent: false, reason: "wondrissa_herself" };
  }

  // Respect blocks in either direction, exactly like the client rules.
  const { data: blockRows, error: blockError } = await admin
    .from("blocks")
    .select("blocker_id")
    .or(
      `and(blocker_id.eq.${wondrissaId},blocked_id.eq.${recipientId}),` +
        `and(blocker_id.eq.${recipientId},blocked_id.eq.${wondrissaId})`,
    )
    .limit(1);
  if (blockError) throw new Error(blockError.message);
  if (blockRows && blockRows.length > 0) {
    return { sent: false, reason: "blocked_pair" };
  }

  const conversation = await getOrCreateConversation(
    admin,
    wondrissaId,
    recipientId,
  );
  if (!conversation) {
    throw new Error("Could not open a conversation for Wondrissa's DM");
  }

  const { data: message, error: messageError } = await admin
    .from("messages")
    .insert({
      conversation_id: conversation.id,
      sender_id: wondrissaId,
      body,
    })
    .select("id")
    .single();
  if (messageError) throw new Error(messageError.message);

  let notificationMinted = true;
  const { error: notificationError } = await admin
    .from("notifications")
    .insert({
      user_id: recipientId,
      type: "message",
      actor_id: wondrissaId,
      ref_id: message.id as string,
    });
  if (notificationError) {
    notificationMinted = false;
    // Never break the greeting over the bell: record it for Mission
    // Control (this is the visible symptom if migration 018, which
    // allows the 'message' notification type, is not applied yet).
    await logActivity(
      admin,
      "notification_failed",
      `user:${recipientId} error:${notificationError.message.slice(0, 200)}`,
    );
  }

  return {
    sent: true,
    messageId: message.id as string,
    notificationMinted,
  };
}

// --------------------------------------------------------- message copy

function welcomeDmBody(completeness: ProfileCompleteness): string {
  const profileStep = completeness.complete
    ? "1. Your profile is already looking like you — thank you for that."
    : `1. Finish your profile — still missing: ${missingSentence(completeness.missing)}. ` +
      "Tap My Profile in the portal menu; two minutes and the family can really see you.";
  return (
    "Welcome to The Wonderful YOU 🙏 I'm Wondrissa — I keep an eye on " +
    "this house so nobody walks the first days alone.\n\n" +
    "Three first steps, whenever you're ready:\n" +
    `${profileStep}\n` +
    "2. Do today's check-in and practice in the portal — Day 1 counts.\n" +
    "3. Look around — the Music room is open, and the Never Lost " +
    "masterclass is waiting on the Live page.\n\n" +
    "One thing before you go — reply right here and tell me: what " +
    "made you join today? I read every answer, and it shapes what " +
    "we build next in this house.\n\n" +
    "You were never lost. Only forgotten. Remember who you are. " +
    "— Wondrissa ✨"
  );
}

function profileNudgeBody(
  day: 2 | 4,
  completeness: ProfileCompleteness,
): string {
  const missing = missingSentence(completeness.missing);
  if (day === 2) {
    return (
      "Day 2, and I'm glad you're here 🙏 Your profile is almost " +
      `you — still missing: ${missing}. Two minutes in My Profile ` +
      "(portal menu) and the family can really see you. Small steps " +
      "count here. — Wondrissa ✨"
    );
  }
  return (
    "Checking in on you 🙏 Still missing from your profile: " +
    `${missing}. No pressure and no rush — when you're ready, ` +
    "My Profile in the portal menu is where it happens. I'm here " +
    "either way. — Wondrissa ✨"
  );
}

const REENGAGEMENT_DM_BODY =
  "It's been a few quiet days — that's alright 🙏 Your next step is " +
  "still right where you left it: today's practice in the portal, one " +
  "check-in, one breath. Come back when you're ready; the door stays " +
  "open. — Wondrissa ✨";

// ------------------------------------------------------------- welcoming

export interface WelcomeOutcome {
  welcomed: boolean;
  reason?: string;
  postId?: string;
  dmSent?: boolean;
}

/**
 * The personal welcome DM. Deduped by an activities row
 * ("member_dm_welcomed") so it fires exactly once per member. The DM
 * doubles as the first step of the profile-completion guide: it names
 * exactly what the profile is still missing.
 */
export async function dmWelcomeMember(
  admin: SupabaseClient,
  wondrissaId: string,
  userId: string,
): Promise<DmOutcome> {
  if (await hasActivity(admin, "member_dm_welcomed", userId)) {
    return { sent: false, reason: "already_dm_welcomed" };
  }
  const fields = await fetchProfileFields(admin, userId);
  const completeness = assessProfile(
    fields ?? { display_name: null, avatar_url: null, bio: null },
  );
  const outcome = await sendWondrissaDm(
    admin,
    wondrissaId,
    userId,
    welcomeDmBody(completeness),
  );
  if (outcome.sent) {
    await logActivity(admin, "member_dm_welcomed", `user:${userId}`);
  }
  return outcome;
}

/**
 * Greet one newly signed-up member as Wondrissa. Idempotent and safe to
 * call repeatedly: returns welcomed:false with a reason whenever the
 * greeting does not apply (admin, Wondrissa herself, account older than
 * the greeter window, or already greeted).
 */
export async function welcomeNewMember(
  admin: SupabaseClient,
  user: User,
): Promise<WelcomeOutcome> {
  const wondrissa = await ensureWondrissa(admin);

  if (user.id === wondrissa.id) {
    return { welcomed: false, reason: "wondrissa_herself" };
  }

  // Only portal clients are greeted — never the admin/owner account.
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(profileError.message);
  if (!profile || profile.role !== "client") {
    return { welcomed: false, reason: "not_a_client" };
  }

  const ageMs = Date.now() - new Date(user.created_at).getTime();
  if (!Number.isFinite(ageMs) || ageMs > GREETER_WINDOW_MS) {
    return { welcomed: false, reason: "outside_greeter_window" };
  }

  // Dedupe: one community greeting per member, recorded in Mission
  // Control activity. The DM below has its own dedupe row, so a member
  // greeted before the DM existed still receives exactly one DM.
  const dedupeDetail = `user:${user.id}`;
  let postId: string | undefined;
  let posted = false;
  if (!(await hasActivity(admin, "member_welcomed", user.id))) {
    const { data: post, error: postError } = await admin
      .from("community_posts")
      .insert({
        author_id: wondrissa.id,
        channel: "general",
        body: WELCOME_POST_BODY,
      })
      .select("id")
      .single();
    if (postError) throw new Error(postError.message);
    postId = post.id as string;
    posted = true;
    await logActivity(admin, "member_welcomed", dedupeDetail);
  }

  const dm = await dmWelcomeMember(admin, wondrissa.id, user.id);

  if (posted || dm.sent) {
    await touchWondrissaAgentRow(admin);
  }

  if (!posted && !dm.sent) {
    return { welcomed: false, reason: "already_welcomed", dmSent: false };
  }
  return { welcomed: posted, postId, dmSent: dm.sent };
}

// ------------------------------------------------------- profile nudges

export interface NudgeOutcome {
  sent: boolean;
  reason?: string;
  /** Web Push mirror results for this nudge (Dec 26, 2026 upgrade). */
  pushSent?: number;
  pushFailed?: number;
  /** Re-engagement email twin result (Dec 26, 2026 upgrade). */
  emailSent?: boolean;
}

/**
 * One profile-completion nudge (day 2 or day 4). Fires only while the
 * profile is still incomplete and only once per member per nudge —
 * the activities row is the dedupe record. The day-4 nudge is bounded
 * to the first 10 days so a long-quiet incomplete profile is picked up
 * by the re-engagement flow instead of a stale "day 4" message.
 */
export async function maybeProfileNudge(
  admin: SupabaseClient,
  wondrissaId: string,
  userId: string,
  signupAt: Date,
  now: Date,
): Promise<NudgeOutcome> {
  const ageMs = now.getTime() - signupAt.getTime();
  const actionFor = (day: 2 | 4) =>
    day === 2 ? "profile_nudge_day2" : "profile_nudge_day4";

  let day: 2 | 4 | null = null;
  if (ageMs >= 2 * DAY_MS && ageMs < 4 * DAY_MS) day = 2;
  else if (ageMs >= 4 * DAY_MS && ageMs <= 10 * DAY_MS) day = 4;
  if (day === null) return { sent: false, reason: "not_due" };

  if (await hasActivity(admin, actionFor(day), userId)) {
    return { sent: false, reason: "already_nudged" };
  }

  const fields = await fetchProfileFields(admin, userId);
  const completeness = assessProfile(
    fields ?? { display_name: null, avatar_url: null, bio: null },
  );
  if (completeness.complete) {
    return { sent: false, reason: "profile_complete" };
  }

  const outcome = await sendWondrissaDm(
    admin,
    wondrissaId,
    userId,
    profileNudgeBody(day, completeness),
  );
  if (!outcome.sent) return { sent: false, reason: outcome.reason };
  await logActivity(admin, actionFor(day), `user:${userId}`);

  // Web Push mirror (Dec 26, 2026): same moment, same dedupe row —
  // the DM above is the contact; the push only makes it visible on
  // the member's lock screen. No subscription = a silent no-op.
  const push = await sendPushToUser(admin, userId, {
    title: "Wondrissa",
    body:
      day === 2
        ? `Day 2 — your profile is almost you. Still missing: ${missingSentence(completeness.missing)}.`
        : `Checking in on you — still missing from your profile: ${missingSentence(completeness.missing)}.`,
    url: "/portal/profile",
  }).catch(() => null);
  return {
    sent: true,
    pushSent: push?.sent ?? 0,
    pushFailed: push?.failed ?? 0,
  };
}

// ------------------------------------------------------------ re-engage

/**
 * One gentle re-engagement DM for a member with no check-in in 3+
 * days (or none ever, once the account is 3+ days old), at most once
 * per member per 7 days.
 */
export async function maybeReengagementNudge(
  admin: SupabaseClient,
  wondrissaId: string,
  userId: string,
  signupAt: Date,
  lastCheckinDate: string | null,
  now: Date,
  recipientEmail?: string | null,
): Promise<NudgeOutcome> {
  if (now.getTime() - signupAt.getTime() < 3 * DAY_MS) {
    return { sent: false, reason: "too_new" };
  }
  if (lastCheckinDate) {
    const last = new Date(`${lastCheckinDate}T00:00:00Z`).getTime();
    if (now.getTime() - last < 3 * DAY_MS) {
      return { sent: false, reason: "checked_in_recently" };
    }
  }

  // Spacing: at most one re-engagement per 7 days, and never within
  // 3 days of any other Wondrissa DM (welcome or profile nudge) — a
  // member working through onboarding nudges is not "gone quiet".
  const since = new Date(now.getTime() - 7 * DAY_MS).toISOString();
  const { data: contacts, error: contactsError } = await admin
    .from("activities")
    .select("action, created_at")
    .eq("agent", WONDRISSA_DISPLAY_NAME)
    .eq("detail", `user:${userId}`)
    .in("action", [
      "member_dm_welcomed",
      "profile_nudge_day2",
      "profile_nudge_day4",
      "reengagement_nudge",
    ])
    .gte("created_at", since);
  if (contactsError) throw new Error(contactsError.message);
  const threeDaysAgo = now.getTime() - 3 * DAY_MS;
  for (const contact of contacts ?? []) {
    if (contact.action === "reengagement_nudge") {
      return { sent: false, reason: "nudged_within_7_days" };
    }
    if (new Date(contact.created_at as string).getTime() >= threeDaysAgo) {
      return { sent: false, reason: "recently_contacted" };
    }
  }

  const outcome = await sendWondrissaDm(
    admin,
    wondrissaId,
    userId,
    REENGAGEMENT_DM_BODY,
  );
  if (!outcome.sent) return { sent: false, reason: outcome.reason };
  await logActivity(admin, "reengagement_nudge", `user:${userId}`);

  // Web Push mirror (Dec 26, 2026): same moment, same dedupe row as
  // the DM — never a second contact, just a lock-screen surface for
  // it. No subscription = a silent no-op.
  const push = await sendPushToUser(admin, userId, {
    title: "Wondrissa",
    body: "It's been a few quiet days — that's alright. Your next step is still right where you left it.",
    url: "/portal/messages",
  }).catch(() => null);

  // Email twin (Dec 26, 2026): fires only with this DM, under this
  // DM's 7-day dedupe window, and only once the owner's Resend key
  // exists — until then sendReengagementEmail is a configured no-op.
  // The extra `reengagement_email` check below is belt-and-braces so
  // the email can never outrun the DM's own spacing rule.
  let emailSent = false;
  if (recipientEmail && hasResendEnv()) {
    // Same 7-day window as the DM rule: no re-engagement email if one
    // already went out inside it (the DM gate above normally makes
    // this unreachable — it is a guard, not the primary dedupe).
    const windowStart = new Date(now.getTime() - 7 * DAY_MS).toISOString();
    const { data: recentEmails, error: recentEmailError } = await admin
      .from("activities")
      .select("id")
      .eq("agent", WONDRISSA_DISPLAY_NAME)
      .eq("action", "reengagement_email")
      .eq("detail", `user:${userId}`)
      .gte("created_at", windowStart)
      .limit(1);
    const alreadyEmailed =
      recentEmailError != null || Boolean(recentEmails && recentEmails.length > 0);
    if (!alreadyEmailed) {
      const email = await sendReengagementEmail(recipientEmail).catch(
        () => ({ sent: false, reason: "threw" }) as const,
      );
      if (email.sent) {
        emailSent = true;
        await logActivity(admin, "reengagement_email", `user:${userId}`);
      } else {
        await logActivity(
          admin,
          "reengagement_email_failed",
          `user:${userId} error:${(email.reason ?? "unknown").slice(0, 160)}`,
        );
      }
    }
  }

  return {
    sent: true,
    pushSent: push?.sent ?? 0,
    pushFailed: push?.failed ?? 0,
    emailSent,
  };
}

// -------------------------------------------------- category concierge

/**
 * One category concierge DM (owner's ruling, Dec 27, 2026): for a
 * member with a complete profile, point at the next surface on their
 * category's shelf (lib/concierge.ts) that they have not been shown in
 * the last 21 days — Retention members hear about Retention rooms,
 * product owners about what they own and what is next, free explorers
 * about the free rooms — so their attention keeps moving through the
 * app instead of going quiet after onboarding.
 *
 * Spacing: at most one category nudge per member per 4 days, never
 * within 2 days of any other Wondrissa DM (welcome, profile nudge, or
 * re-engagement), and the 21-day shelf rotation means a surface is
 * never re-shown inside the window. Members with an incomplete
 * profile are skipped — the profile-nudge track owns them — and
 * members under 2 days old are skipped — the welcome track owns the
 * first days.
 */
export async function maybeCategoryNudge(
  admin: SupabaseClient,
  wondrissaId: string,
  userId: string,
  signupAt: Date,
  now: Date,
): Promise<NudgeOutcome> {
  if (now.getTime() - signupAt.getTime() < 2 * DAY_MS) {
    return { sent: false, reason: "too_new" };
  }

  const fields = await fetchProfileFields(admin, userId);
  const completeness = assessProfile(
    fields ?? { display_name: null, avatar_url: null, bio: null },
  );
  if (!completeness.complete) {
    return { sent: false, reason: "profile_incomplete" };
  }

  // The member's category, read off their live entitlements
  // (expires_at null = held for good; otherwise it must be future).
  const { data: entitlementRows, error: entitlementsError } = await admin
    .from("entitlements")
    .select("product_key, expires_at")
    .eq("user_id", userId);
  if (entitlementsError) throw new Error(entitlementsError.message);
  const liveKeys = (entitlementRows ?? [])
    .filter(
      (row) =>
        !row.expires_at ||
        new Date(row.expires_at as string).getTime() > now.getTime(),
    )
    .map((row) => row.product_key as string);
  const category = categorizeMembership(liveKeys);

  // History: every Wondrissa contact with this member in the last 21
  // days. Older rows carry detail exactly "user:<id>"; category rows
  // carry "user:<id> surface:<key> category:<cat>" — the LIKE prefix
  // matches both.
  const since = new Date(now.getTime() - 21 * DAY_MS).toISOString();
  const { data: contacts, error: contactsError } = await admin
    .from("activities")
    .select("action, detail, created_at")
    .eq("agent", WONDRISSA_DISPLAY_NAME)
    .like("detail", `user:${userId}%`)
    .gte("created_at", since);
  if (contactsError) throw new Error(contactsError.message);

  const shownKeys = new Set<string>();
  let onCooldown = false;
  let recentlyContacted = false;
  const fourDaysAgo = now.getTime() - 4 * DAY_MS;
  const twoDaysAgo = now.getTime() - 2 * DAY_MS;
  for (const contact of contacts ?? []) {
    const at = new Date(contact.created_at as string).getTime();
    if (contact.action === "category_nudge") {
      if (at >= fourDaysAgo) onCooldown = true;
      const match = /surface:(\S+)/.exec((contact.detail as string) ?? "");
      if (match) shownKeys.add(match[1]);
    } else if (
      contact.action === "member_dm_welcomed" ||
      contact.action === "profile_nudge_day2" ||
      contact.action === "profile_nudge_day4" ||
      contact.action === "reengagement_nudge"
    ) {
      if (at >= twoDaysAgo) recentlyContacted = true;
    }
  }
  if (onCooldown) return { sent: false, reason: "category_cooldown" };
  if (recentlyContacted) {
    return { sent: false, reason: "recently_contacted" };
  }

  const surface = pickNextSurface(category, shownKeys);
  if (!surface) return { sent: false, reason: "rotation_complete" };

  const outcome = await sendWondrissaDm(
    admin,
    wondrissaId,
    userId,
    surface.body,
  );
  if (!outcome.sent) return { sent: false, reason: outcome.reason };
  await logActivity(
    admin,
    "category_nudge",
    `user:${userId} surface:${surface.key} category:${category}`,
  );

  // Web Push mirror (Dec 26, 2026 pattern): same moment, same dedupe
  // row as the DM — the push only lands the member on the surface the
  // DM just pointed at. No subscription = a silent no-op.
  const push = await sendPushToUser(admin, userId, {
    title: "Wondrissa",
    body: surface.pushBody,
    url: surface.url,
  }).catch(() => null);

  return {
    sent: true,
    pushSent: push?.sent ?? 0,
    pushFailed: push?.failed ?? 0,
  };
}

// ---------------------------------------------------- first-20 promo

/**
 * First-20 promo (owner's ruling, Dec 27, 2026): the first 20
 * accounts that sign up AND complete their profile get every product
 * free, Retention Tier included. All of the rules — the cap, the
 * signup-date floor, the client/test-account exclusions, profile
 * completeness, idempotency — live in the claim_first20_promo()
 * database function (migration 021); this helper only fires it for
 * one member and reports whether a grant landed.
 *
 * Fails soft by design: before migration 021 is applied the RPC
 * errors, and an error here must never break a round — the promo
 * simply starts landing once the migration is in.
 */
export async function maybeGrantFirst20Promo(
  admin: SupabaseClient,
  userId: string,
): Promise<{ granted: boolean; status?: string }> {
  const { data, error } = await admin.rpc("claim_first20_promo", {
    p_user_id: userId,
  });
  if (error) return { granted: false, status: "unavailable" };
  return { granted: data === "granted", status: data as string };
}

// ---------------------------------------------------------------- rounds

export interface RoundsSummary {
  ok: true;
  membersConsidered: number;
  greeted: number;
  welcomeDms: number;
  profileNudges: number;
  reengagements: number;
  notificationsMinted: number;
  notificationsFailed: number;
  /** Web Push mirrors delivered / failed (Dec 26, 2026 upgrade). */
  pushesSent: number;
  pushesFailed: number;
  /** Re-engagement email twins delivered (Dec 26, 2026 upgrade). */
  emailsSent: number;
  /** First-20 promo grants landed this run (Dec 27, 2026). */
  promoGrants: number;
  /** Category concierge DMs sent this run (Dec 27, 2026). */
  categoryNudges: number;
  capped: boolean;
}

/**
 * Wondrissa's daily rounds. For every client member, in order:
 * land a First-20 promo grant if the member qualifies (migration
 * 021, no message involved), greet anyone the signup hook missed
 * (community post + welcome DM),
 * send a due day-2/day-4 profile nudge, then a due re-engagement DM,
 * then a category concierge DM for complete-profile members (the next
 * unexplored surface in their tier's shelf, lib/concierge.ts) —
 * at most one DM per member per run and ROUNDS_DM_CAP per run. A
 * summary row lands in activities ("rounds_completed") and Wondrissa's
 * agents-table row is refreshed, so Mission Control shows the work.
 *
 * `now` is injectable so ops can verify the day-based rules against a
 * simulated clock without waiting days (the route only accepts it
 * behind the ops key).
 */
export async function runAgentRounds(
  admin: SupabaseClient,
  now: Date = new Date(),
  opts?: { onlyUserId?: string },
): Promise<RoundsSummary> {
  const wondrissa = await ensureWondrissa(admin);
  const summary: RoundsSummary = {
    ok: true,
    membersConsidered: 0,
    greeted: 0,
    welcomeDms: 0,
    profileNudges: 0,
    reengagements: 0,
    notificationsMinted: 0,
    notificationsFailed: 0,
    pushesSent: 0,
    pushesFailed: 0,
    emailsSent: 0,
    promoGrants: 0,
    categoryNudges: 0,
    capped: false,
  };

  // Client roster (role lives on profiles; the service role reads all).
  const { data: profileRows, error: profilesError } = await admin
    .from("profiles")
    .select("id, role")
    .eq("role", "client");
  if (profilesError) throw new Error(profilesError.message);
  const clientIds = new Set(
    (profileRows ?? []).map((row) => row.id as string),
  );
  clientIds.delete(wondrissa.id);

  // Latest check-in per member, for the re-engagement rule.
  const { data: checkinRows, error: checkinError } = await admin
    .from("client_checkins")
    .select("user_id, checkin_date")
    .order("checkin_date", { ascending: false });
  if (checkinError) throw new Error(checkinError.message);
  const lastCheckinByUser = new Map<string, string>();
  for (const row of checkinRows ?? []) {
    const uid = row.user_id as string;
    if (!lastCheckinByUser.has(uid)) {
      lastCheckinByUser.set(uid, row.checkin_date as string);
    }
  }

  // Auth users carry the signup timestamp the day-based rules key off.
  const users: User[] = [];
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw new Error(error.message);
    users.push(...data.users);
    if (data.users.length < 200) break;
  }

  let outbound = 0;
  const notificationBaseline = await countNotificationFailures(admin);

  for (const user of users) {
    if (!clientIds.has(user.id)) continue;
    if (opts?.onlyUserId && user.id !== opts.onlyUserId) continue;
    summary.membersConsidered += 1;
    if (outbound >= ROUNDS_DM_CAP) {
      summary.capped = true;
      break;
    }
    const signupAt = new Date(user.created_at);
    let messagedThisRun = false;

    // (0) First-20 promo: if this member qualifies, the grant lands
    // here — no DM involved, so it never touches the outbound cap
    // and never waits on the messaging steps below.
    const promo = await maybeGrantFirst20Promo(admin, user.id).catch(
      () => ({ granted: false }) as { granted: boolean; status?: string },
    );
    if (promo.granted) summary.promoGrants += 1;

    // (a) Greet anyone the signup hook missed. welcomeNewMember keys
    // its window off the real clock; with a simulated `now` it simply
    // no-ops for brand-new accounts, which is the safe direction.
    const welcome = await welcomeNewMember(admin, user).catch(() => null);
    if (welcome?.welcomed) summary.greeted += 1;
    if (welcome?.dmSent) {
      summary.welcomeDms += 1;
      outbound += 1;
      messagedThisRun = true;
    }
    if (outbound >= ROUNDS_DM_CAP) {
      summary.capped = true;
      break;
    }

    // (b) Due profile nudges.
    if (!messagedThisRun) {
      const nudge = await maybeProfileNudge(
        admin,
        wondrissa.id,
        user.id,
        signupAt,
        now,
      ).catch(() => ({ sent: false }) as NudgeOutcome);
      if (nudge.sent) {
        summary.profileNudges += 1;
        summary.pushesSent += nudge.pushSent ?? 0;
        summary.pushesFailed += nudge.pushFailed ?? 0;
        outbound += 1;
        messagedThisRun = true;
      }
    }
    if (outbound >= ROUNDS_DM_CAP) {
      summary.capped = true;
      break;
    }

    // (c) Due re-engagement.
    if (!messagedThisRun) {
      const reengagement = await maybeReengagementNudge(
        admin,
        wondrissa.id,
        user.id,
        signupAt,
        lastCheckinByUser.get(user.id) ?? null,
        now,
        user.email ?? null,
      ).catch(() => ({ sent: false }) as NudgeOutcome);
      if (reengagement.sent) {
        summary.reengagements += 1;
        summary.pushesSent += reengagement.pushSent ?? 0;
        summary.pushesFailed += reengagement.pushFailed ?? 0;
        if (reengagement.emailSent) summary.emailsSent += 1;
        outbound += 1;
        messagedThisRun = true;
      }
    }

    // (d) Category concierge: keep complete-profile members exploring
    // the rooms of the app their category holds.
    if (!messagedThisRun) {
      const categoryNudge = await maybeCategoryNudge(
        admin,
        wondrissa.id,
        user.id,
        signupAt,
        now,
      ).catch(() => ({ sent: false }) as NudgeOutcome);
      if (categoryNudge.sent) {
        summary.categoryNudges += 1;
        summary.pushesSent += categoryNudge.pushSent ?? 0;
        summary.pushesFailed += categoryNudge.pushFailed ?? 0;
        outbound += 1;
      }
    }
  }

  const failuresAfter = await countNotificationFailures(admin);
  summary.notificationsFailed = Math.max(
    0,
    failuresAfter - notificationBaseline,
  );
  summary.notificationsMinted =
    summary.welcomeDms +
    summary.profileNudges +
    summary.reengagements +
    summary.categoryNudges -
    summary.notificationsFailed;

  await logActivity(
    admin,
    "rounds_completed",
    `considered:${summary.membersConsidered} greeted:${summary.greeted} ` +
      `welcome_dms:${summary.welcomeDms} profile_nudges:${summary.profileNudges} ` +
      `reengagements:${summary.reengagements} pushes:${summary.pushesSent} ` +
      `push_failed:${summary.pushesFailed} emails:${summary.emailsSent} ` +
      `promo_grants:${summary.promoGrants} category_nudges:${summary.categoryNudges} ` +
      `capped:${summary.capped}`,
  );
  await touchWondrissaAgentRow(admin);
  return summary;
}

async function countNotificationFailures(
  admin: SupabaseClient,
): Promise<number> {
  const { count, error } = await admin
    .from("activities")
    .select("id", { count: "exact", head: true })
    .eq("agent", WONDRISSA_DISPLAY_NAME)
    .eq("action", "notification_failed");
  if (error) throw new Error(error.message);
  return count ?? 0;
}
