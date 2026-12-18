import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Wondrissa, the Greeter (activated Dec 18, 2026, at the owner's request).
 *
 * Wondrissa is Wonder OS's face — agent-01 in config/agents.json. Her first
 * live job: welcome every new member the moment they sign up.
 *
 *   1. A welcome post in the main Community feed, authored by Wondrissa
 *      (she is a dedicated system auth user whose profile display name is
 *      "Wondrissa", so the feed byline reads "Wondrissa" — never the
 *      anonymous "A fellow traveler" — and the community page styles her
 *      posts distinctly).
 *   2. A personal welcome card on the new member's /portal home for their
 *      first 7 days (rendered by the portal page itself; see
 *      src/app/portal/page.tsx).
 *
 * There is no SQL/DDL path available to the app at runtime, so the greeting
 * fires from POST /api/greeter/welcome, which the signup page calls the
 * moment a signup returns a session, and the portal re-calls on load while
 * an account is under 7 days old as a safety net. The route is idempotent:
 * an `activities` row (agent "Wondrissa", action "member_welcomed",
 * detail "user:<uuid>") is the dedupe record, so a member is greeted
 * exactly once no matter how many times the route is called.
 *
 * Every successful greeting also refreshes Wondrissa's row in the Mission
 * Control `agents` table (status active + heartbeat), so her presence in
 * the dashboard reflects the real work she is doing.
 */

export const WONDRISSA_EMAIL = "wondrissa@wonder-os.test";
export const WONDRISSA_DISPLAY_NAME = "Wondrissa";
export const WONDRISSA_TASK =
  "Greeter — welcomes every new member on signup (community welcome post + portal welcome card)";

/** The exact community welcome post Wondrissa leaves for each new member. */
export const WELCOME_POST_BODY =
  "Welcome to The Wonderful YOU 🙏 A new traveler just walked in and " +
  "started their Heart Reset™. Family, drop a word of encouragement " +
  "below — somebody's Day 1 starts today. You were never lost. Only " +
  "forgotten. Remember who you are. — Wondrissa ✨";

/** Greetings only fire while an account is this young (ms). */
export const GREETER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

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

export interface WelcomeOutcome {
  welcomed: boolean;
  reason?: string;
  postId?: string;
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

  // Dedupe: one greeting per member, recorded in Mission Control activity.
  const dedupeDetail = `user:${user.id}`;
  const { data: prior, error: priorError } = await admin
    .from("activities")
    .select("id")
    .eq("agent", WONDRISSA_DISPLAY_NAME)
    .eq("action", "member_welcomed")
    .eq("detail", dedupeDetail)
    .limit(1);
  if (priorError) throw new Error(priorError.message);
  if (prior && prior.length > 0) {
    return { welcomed: false, reason: "already_welcomed" };
  }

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

  const { error: activityError } = await admin.from("activities").insert({
    agent: WONDRISSA_DISPLAY_NAME,
    action: "member_welcomed",
    detail: dedupeDetail,
  });
  if (activityError) throw new Error(activityError.message);

  // Keep Wondrissa's Mission Control presence truthful: she is active and
  // this is her current job.
  const now = new Date().toISOString();
  const { error: agentError } = await admin
    .from("agents")
    .update({
      status: "active",
      current_task: WONDRISSA_TASK,
      last_seen: now,
      last_heartbeat: now,
    })
    .eq("name", WONDRISSA_DISPLAY_NAME);
  if (agentError) throw new Error(agentError.message);

  return { welcomed: true, postId: post.id as string };
}
