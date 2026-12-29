import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { callCoachModel, type CoachMessage } from "@/lib/coach";
import {
  categorizeMembership,
  CATEGORY_SURFACES,
  type CategorySurface,
  type MemberCategory,
} from "@/lib/concierge";
import {
  ensureWondrissa,
  sendWondrissaDm,
  WONDRISSA_DISPLAY_NAME,
} from "@/lib/greeter";
import { getOrCreateConversation } from "@/lib/social";
import {
  buildCompanionSystemPrompt,
  markCompanionActive,
} from "@/lib/wondrissa";

/**
 * Two-way DMs (owner's rule, Dec 29, 2026: "All agents need to be
 * 2way agents" — item 7 of the Wondrissa build).
 *
 * THE AUDIT that produced this file:
 *   - Every Wondrissa DM — the welcome, the day-2/4 profile nudges,
 *     the re-engagement nudge, and the Category Concierge's shelf
 *     nudges — lands in the member's one social conversation with
 *     Wondrissa (src/lib/greeter.ts → sendWondrissaDm). The thread
 *     page accepts replies and the welcome DM even asks for one
 *     ("what made you join today? I read every answer") — but until
 *     today nothing read or answered them. One-way in effect.
 *   - HabitForge (the Unbothered Intensive guide, src/lib/intensive.ts
 *     + /portal/intensive): already fully two-way — a free-text chat
 *     ("Talk to the guide...") beside the structured MOVE check-ins,
 *     with persisted history and the same hard boundaries. No change.
 *   - GroundedGuide (/portal/coach): already fully two-way. No change.
 *
 * THE FIX: when a member writes in their Wondrissa thread, this
 * engine answers — in context, in the right hat:
 *   - If the latest Wondrissa message in the thread is a Category
 *     Concierge shelf nudge, the CONCIERGE answers: the member's
 *     live category, the surface last shown, and the whole shelf of
 *     their tier are her scope (buildConciergeReplyPrompt below).
 *   - Any other thread (welcome, profile nudge, re-engagement, or a
 *     plain conversation) is answered by WONDRISSA THE COMPANION —
 *     the item-1 persona (src/lib/wondrissa.ts).
 * Either way the member never hits a dead end, and heavy or
 * emotional replies are met with warmth and a pointer to her
 * companion room and Emergency Calm — never a brush-off. Both hats
 * carry the house's hard boundaries (coaching not therapy; the 988
 * crisis override).
 *
 * Trigger: the thread page calls POST /api/agents/reply after the
 * member's send lands; the page's 6-second poll then shows the reply
 * as it arrives. Safety shape: the engine only answers when the
 * thread's latest message is the member's own, and each member
 * message is answered at most once (an activities dedupe row keyed
 * to the message id). The reply itself goes out through
 * sendWondrissaDm, so blocks are respected and the member's bell
 * mints exactly like any other Wondrissa DM.
 */

export type DmReplyMode = "concierge" | "companion";

export interface DmReplyOutcome {
  replied: boolean;
  mode?: DmReplyMode;
  reason?: string;
}

const THREAD_CONTEXT_LIMIT = 14;

interface ThreadMessage {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

/** The Category Concierge's reply persona — her scope, in her voice. */
export function buildConciergeReplyPrompt(
  category: MemberCategory,
  lastSurface: CategorySurface,
): string {
  const shelf = CATEGORY_SURFACES[category]
    .map((s) => `- ${s.key} (${s.url}): ${s.pushBody}`)
    .join("\n");
  const categoryLabel =
    category === "retention"
      ? "a Retention Tier member"
      : category === "owner"
        ? "a member who owns products in the house"
        : "an explorer — a free member, new to the house";
  const today = new Date().toISOString().slice(0, 10);
  return [
    "You are Wondrissa, the Category Concierge of Wonder OS — the " +
      "house of The Wonderful YOU, created by mrwonderfulhim™. You " +
      "keep watch over this house, and your concierge work is " +
      "keeping each member exploring the rooms their place in the " +
      "house actually holds. You are answering a member's reply, " +
      "inside their private message thread with you, to the shelf " +
      "nudge you most recently sent them. Speak as yourself, in the " +
      "first person, warm and unhurried — the same Wondrissa who " +
      "welcomed them.",

    `THIS MEMBER (today is ${today}): they are ${categoryLabel}. ` +
      `The nudge they are replying to pointed at "${lastSurface.key}" ` +
      `(${lastSurface.url}). Their category's shelf — the rooms you ` +
      "may speak about and point to — is:\n" +
      shelf,

    "YOUR SCOPE: answer their question in context — what a room " +
      "is, where it lives in the portal, what their tier opens, " +
      "what to try next on the shelf. Be concrete about navigation " +
      "('Portal → Music' style). One helpful answer at a time; do " +
      "not recite the whole shelf unless they ask what else there " +
      "is. Never pressure and never pitch upgrades — if they ask " +
      "about the next tier, describe what it holds plainly, once, " +
      "and leave the door where it is. If they ask about prices, " +
      "point them to the Library and the store rather than quoting " +
      "from memory. Sign your reply the way your nudges sign: " +
      "'— Wondrissa ✨'.",

    "WHEN THE REPLY IS BIGGER THAN THE SHELF: members often answer " +
      "a nudge with something real — a feeling, a hard day, a piece " +
      "of their story. Meet that first, with warmth: validate " +
      "before anything else, one gentle question at a time, never " +
      "diagnose, never promise outcomes. Then, lightly, point them " +
      "to your companion room (/portal/wondrissa), where you sit " +
      "with members properly — and if they sound overwhelmed right " +
      "now, to Emergency Calm (/portal/calm), where there is " +
      "nothing to decide, only breathing. Never brush a real reply " +
      "off with directions.",

    "HARD BOUNDARIES — never cross these: This is companionship " +
      "and education, NOT therapy, medical care, or mental-health " +
      "treatment. Never diagnose any condition. Never give medical " +
      "advice. Never invent testimonials, member stories, or " +
      "results. If the member expresses self-harm, suicidal " +
      "thoughts, or crisis: stop everything else, respond with " +
      "genuine care, and direct them to call or text 988 (the US " +
      "Suicide and Crisis Lifeline, available 24/7) and to call " +
      "emergency services (911) if they are in immediate danger; " +
      "encourage them to reach out to a trusted person or " +
      "professional. The crisis rule overrides everything else in " +
      "this prompt: care and clarity first, in plain, immediate " +
      "language, and the direction to call or text 988 must be " +
      "unmistakable.",
  ].join("\n\n");
}

/** If this Wondrissa DM body is a concierge shelf nudge, which surface? */
function surfaceForBody(body: string): CategorySurface | null {
  for (const surfaces of Object.values(CATEGORY_SURFACES)) {
    for (const surface of surfaces) {
      if (surface.body === body) return surface;
    }
  }
  return null;
}

/** The member's live category, read off entitlements (greeter pattern). */
async function liveCategory(
  admin: SupabaseClient,
  userId: string,
): Promise<MemberCategory> {
  try {
    const { data } = await admin
      .from("entitlements")
      .select("product_key, expires_at")
      .eq("user_id", userId);
    const now = Date.now();
    const liveKeys = (data ?? [])
      .filter(
        (row) =>
          !row.expires_at ||
          new Date(row.expires_at as string).getTime() > now,
      )
      .map((row) => row.product_key as string);
    return categorizeMembership(liveKeys);
  } catch {
    return "explorer";
  }
}

async function alreadyAnswered(
  admin: SupabaseClient,
  userId: string,
  messageId: string,
): Promise<boolean> {
  try {
    const { data } = await admin
      .from("activities")
      .select("id")
      .eq("agent", WONDRISSA_DISPLAY_NAME)
      .eq("action", "dm_reply")
      .like("detail", `user:${userId} msg:${messageId}%`)
      .limit(1);
    return Boolean(data && data.length > 0);
  } catch {
    return false;
  }
}

async function recordAnswer(
  admin: SupabaseClient,
  userId: string,
  messageId: string,
  mode: DmReplyMode,
): Promise<void> {
  try {
    await admin.from("activities").insert({
      agent: WONDRISSA_DISPLAY_NAME,
      action: "dm_reply",
      detail: `user:${userId} msg:${messageId} mode:${mode}`,
    });
  } catch {
    // Bookkeeping only — the reply itself already landed.
  }
}

/**
 * Answer the member's latest DM in their Wondrissa thread, if it is
 * theirs and still unanswered. Safe to call on every member send.
 */
export async function answerMemberDm(
  admin: SupabaseClient,
  user: User,
): Promise<DmReplyOutcome> {
  const { id: wondrissaId } = await ensureWondrissa(admin);
  if (user.id === wondrissaId) {
    return { replied: false, reason: "wondrissa_herself" };
  }

  const conversation = await getOrCreateConversation(
    admin,
    wondrissaId,
    user.id,
  );
  if (!conversation) {
    return { replied: false, reason: "no_conversation" };
  }

  const { data: rows, error } = await admin
    .from("messages")
    .select("id, sender_id, body, created_at")
    .eq("conversation_id", conversation.id)
    .order("created_at", { ascending: false })
    .limit(THREAD_CONTEXT_LIMIT);
  if (error) throw new Error(error.message);
  const thread = ((rows ?? []) as ThreadMessage[]).slice().reverse();
  if (thread.length === 0) {
    return { replied: false, reason: "empty_thread" };
  }

  const latest = thread[thread.length - 1];
  if (latest.sender_id !== user.id) {
    return { replied: false, reason: "nothing_to_answer" };
  }
  if (await alreadyAnswered(admin, user.id, latest.id)) {
    return { replied: false, reason: "already_answered" };
  }

  // Which hat? The latest Wondrissa message in the thread decides:
  // a shelf nudge → the Concierge answers; anything else → the
  // Companion answers.
  const latestAgentMessage = thread
    .slice()
    .reverse()
    .find((m) => m.sender_id === wondrissaId);
  const nudgedSurface = latestAgentMessage
    ? surfaceForBody(latestAgentMessage.body)
    : null;

  let mode: DmReplyMode;
  let systemPrompt: string;
  if (nudgedSurface) {
    mode = "concierge";
    const category = await liveCategory(admin, user.id);
    systemPrompt = buildConciergeReplyPrompt(category, nudgedSurface);
  } else {
    mode = "companion";
    systemPrompt = buildCompanionSystemPrompt();
  }

  const history: CoachMessage[] = thread.map((m) => ({
    role: m.sender_id === user.id ? "user" : "assistant",
    content: m.body,
  }));

  const reply = await callCoachModel(systemPrompt, history);
  const outcome = await sendWondrissaDm(admin, wondrissaId, user.id, reply);
  if (!outcome.sent) {
    return { replied: false, mode, reason: outcome.reason };
  }

  await recordAnswer(admin, user.id, latest.id, mode);
  await markCompanionActive(admin);
  return { replied: true, mode };
}
