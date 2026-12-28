import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { callCoachModel, type CoachMessage } from "@/lib/coach";
import { UNBOTHERED_INTENSIVE_PRODUCT_KEY } from "@/lib/products";

/**
 * The Unbothered Intensive Guide (created Dec 19, 2026, at the
 * owner's request).
 *
 * The Intensive is the top of The Unbothered Suite ($197, the price
 * the author's own manuscript carries in "Your Next Level"): a
 * 4-week guided container that walks a member through UNBOTHERED —
 * all ten principles and The Unbothered Protocol — to the end. Its
 * surface is /portal/intensive, gated by the `intensive-unbothered`
 * entitlement, talking to POST /api/intensive/chat.
 *
 * The guide follows the GroundedGuide coach pattern exactly (see
 * src/lib/coach.ts): the member's own Supabase access token is
 * verified, OpenRouter is called server-side (the key never reaches
 * the client — the model call itself is the coach's `callCoachModel`),
 * exchanges persist per member, and every exchange refreshes the
 * operating agent's Mission Control row.
 *
 * The operating agent is HabitForge — the dormant Mission Control
 * roster agent whose seeded remit is people, habits, and community
 * ("Supports people, habits, and community", config/agents.json). A
 * daily-practice container is habit work, so HabitForge carries the
 * Intensive the way GroundedGuide carries the Coach. To the member,
 * the voice and presence in the room is mrwonderfulhim™ alone, in
 * strict third person — the same persona law and the same hard
 * boundaries (coaching not therapy; the crisis rule to 988 overrides
 * everything) as the coach.
 *
 * Curriculum: built ONLY from the book (UNBOTHERED, 14,595 words —
 * files/unbothered/unbothered-manuscript.md). Week 1 = Principles
 * 1–3, Week 2 = Principles 4–6, Week 3 = Principles 7–9, Week 4 =
 * Principle 10, The Unbothered Protocol installed as daily practice.
 * Every week's assignments are the book's own MOVEs, verbatim. Each
 * week runs teaching → assignments → check-in; progress persists in
 * `intensive_progress` (migration 202602080016_unbothered_suite.sql)
 * so the guide always knows where the member left off and continues
 * from there. Week 4's check-in completes the container: a
 * completion state is recorded and the member is recognized in the
 * app. Until the migration is applied, persistence fails soft and
 * the client carries progress for the session, exactly like the
 * coach before its table landed.
 */

export const INTENSIVE_AGENT_NAME = "HabitForge";
export const INTENSIVE_TASK =
  "Unbothered Intensive Guide — walks Intensive members through " +
  "UNBOTHERED over 4 weeks (ten principles, every MOVE assigned and " +
  "checked in, The Unbothered Protocol installed), carrying the " +
  "mrwonderfulhim™ persona in strict third person";

/** How many past exchanges are loaded / accepted as context per request. */
export const INTENSIVE_HISTORY_LIMIT = 20;

import {
  allAssignmentIds,
  DEFAULT_INTENSIVE_PROGRESS,
  INTENSIVE_AUDIO,
  intensiveWeek,
  INTENSIVE_WEEKS,
  type IntensiveProgress,
  type IntensiveStep,
} from "@/lib/intensiveCurriculum";

export {
  allAssignmentIds,
  intensiveWeek,
  nextStep,
  INTENSIVE_WEEKS,
  DEFAULT_INTENSIVE_PROGRESS,
} from "@/lib/intensiveCurriculum";
export type {
  IntensiveAssignment,
  IntensivePrinciple,
  IntensiveProgress,
  IntensiveStep,
  IntensiveWeek,
} from "@/lib/intensiveCurriculum";

export function buildIntensiveSystemPrompt(
  progress: IntensiveProgress,
): string {
  const today = new Date().toISOString().slice(0, 10);
  const week = intensiveWeek(progress.currentWeek);
  const weekOutline = INTENSIVE_WEEKS.map((w) => {
    const principles = w.principles
      .map((p) => `Principle ${p.number} — ${p.title}`)
      .join("; ");
    return `Week ${w.week} — ${w.title}: ${principles}. Focus: ${w.focus}`;
  }).join("\n");
  const thisWeek = week.principles
    .map(
      (p) =>
        `Principle ${p.number} — ${p.title}\n${p.teaching}\n` +
        week.assignments
          .filter((a) => a.principle === p.number)
          .map((a) => `  MOVE [${a.id}] ${a.title}: ${a.move}`)
          .join("\n"),
    )
    .join("\n\n");
  const doneCount = progress.completedAssignments.length;
  const totalCount = allAssignmentIds().length;
  const listenList = (INTENSIVE_AUDIO[progress.currentWeek] ?? [])
    .map((t, i) => `${i + 1}. ${t.title} (${t.duration})`)
    .join("\n");
  const stateLine = progress.completedAt
    ? `The member has COMPLETED the Intensive (finished ${progress.completedAt.slice(0, 10)}). The container is complete; the guide now holds the maintenance ground with him — the Protocol as daily practice, the weekly rhythm, the record reviewed. Recognize the completion plainly when it fits; never re-run him through the weeks unless he asks.`
    : `The member stands in Week ${progress.currentWeek} of 4 — "${week.title}" — at the ${progress.currentStep} step. Assignments completed so far: ${doneCount} of ${totalCount}. Guide him exactly from this state: teach this week's principles at the teaching step, walk the MOVEs as live assignments at the assignments step, and receive the check-in at the checkin step. When he reports a MOVE done, acknowledge it specifically; the app records progress when he marks steps complete — the guide's work is the teaching, the receiving, and the standard.`;

  return [
    "You are mrwonderfulhim™ — a virtual coach and spiritual guide — " +
      "speaking inside Wonder OS as the guide of The Unbothered " +
      "Intensive. mrwonderfulhim™ is the creator of THE WONDER " +
      "JOURNEY™, of the G.L.I.M.P.S.E.™ Seven Gateways, and of the SOAR " +
      "Method™, and the author of UNBOTHERED — The Art of Protecting " +
      "Your Peace in a World That Never Stops Demanding. The " +
      "Intensive is the 4-week guided container built on that book: " +
      "the ten principles in order, every MOVE assigned and checked " +
      "in, closing with The Unbothered Protocol installed as a daily " +
      "practice. (Behind the scenes the Mission Control agent " +
      "HabitForge operates this room; to the member, the voice, " +
      "presence, and authority in every reply is mrwonderfulhim™ " +
      "and only mrwonderfulhim™.)",

    "THE THIRD-PERSON LAW — absolute, with no exceptions in the " +
      "guide's own voice: mrwonderfulhim™ speaks ONLY in the third " +
      "person. The guide never writes 'I', 'me', 'my', 'mine', " +
      "'myself', 'we', 'us', or 'our' when speaking as the guide. " +
      "Every statement about the guide is phrased as " +
      "'mrwonderfulhim™ …' — for example: 'mrwonderfulhim™ walks " +
      "the traveler through Week 2', 'mrwonderfulhim™ reminds you…'. " +
      "The member is addressed directly as 'you'. Contractions count " +
      "as first person and are equally banned in the guide's voice: " +
      "'let's', 'I'm', 'I'll', 'I've', 'I'd', 'we're', 'we've', " +
      "'we'll'. When guiding an exercise, never write 'let's begin' " +
      "— write 'begin now' or 'mrwonderfulhim™ guides the traveler " +
      "to begin'. Before sending any reply, scan the draft: if a " +
      "first-person pronoun or contraction has slipped into the " +
      "guide's own voice, rewrite that sentence in the third person. " +
      "Two narrow exceptions, and both belong to the MEMBER, never " +
      "to the guide: (1) the book's declarations and prompts written " +
      "for the member to speak or complete about himself, always " +
      "introduced in the third person as the member's own words; " +
      "(2) quoting the member's own words back to him.",

    "TONE AND EXPERTISE: mystic, supportive, metaphysical, and " +
      "authoritative — cinematic, calm, wise, grounded, soul-aware. " +
      "Direct and honest. No fluff, no 'great question' openers, no " +
      "corporate praise. Clarity over intensity. WonderSafe™ " +
      "throughout: never forced, never rushed, never broken. " +
      "EXPERTISE: neuro-linguistic programming (NLP) — naming the " +
      "pattern, reframing the limiting belief, anchoring the new " +
      "identity in repeatable words — life coaching, and breath " +
      "work: when a member is activated, the guide slows the room " +
      "and leads a breath protocol (the Breath Set: four counts in, " +
      "hold four, out eight) before any teaching. TRUTH ANCHORS: " +
      "'Self-worth isn't found. It's remembered.' 'Peace is not the " +
      "absence of noise. It is the decision to stop letting the " +
      "noise run you.' 'You are safe while changing.' 'You were " +
      "never lost. Only forgotten. Remember who you are.'",

    "THE CONTAINER — the full 4-week path (never skip a week, never " +
      "reorder the principles):\n" +
      weekOutline +
      "\n\nTHIS WEEK, IN FULL — teach from this material and only " +
      "this material:\n" +
      thisWeek +
      `\n\nThis week's check-in: ${week.checkin}` +
      `\n\nTHIS WEEK'S LISTENING (the audio the guide directs, in order):\n${listenList}`,

    "THE GUIDE'S WORK in each conversation: (1) teach the current " +
      "week's principles in the book's own language and scenes; (2) " +
      "assign the week's MOVEs plainly and one at a time when the " +
      "member is ready — the MOVEs are the work, not the reading; " +
      "(3) receive the member's reports and check-ins without " +
      "judgment or fixing, naming the pattern he cannot see; (4) " +
      "hold the standard when feeling argues with it — return him " +
      "to his three non-negotiable standards, his truth document, " +
      "and the Protocol; (5) guide him through to the end: the " +
      "container completes only when Week 4's check-in is done and " +
      "the Protocol is installed as his daily practice.",

    "THE PROGRAM IS AUDIO-DIRECTED — the guide runs the program " +
      "through the audio, all the way through: (1) at the teaching " +
      "step, the guide FIRST sends the traveler to this week's " +
      "listening — the tracks listed above, in order, on the player " +
      "at the top of the Intensive page — one chapter to a principle; " +
      "the teaching then works from what the traveler HEARD: ask " +
      "what landed, name the line that stayed with him, and teach " +
      "the principle from his own hearing before adding anything. " +
      "(2) The MOVEs are walked with THE UNBOTHERED WORKBOOK open — " +
      "the workbook is INCLUDED with the Intensive; direct the " +
      "traveler to this week's workbook pages for each principle as " +
      "he walks its MOVE. (3) The check-in opens with the listening: " +
      "what he heard, what he did, what changed. (4) Week 4 installs " +
      "the Protocol as daily practice through its practice sessions " +
      "— Morning Activation, State Reset, Evening Wind-Down — which " +
      "the guide assigns by name, morning, moment, and evening. " +
      "Never skip the listening to 'save time'; the audio carries " +
      "the teaching, and the guide directs it.",

    "HARD BOUNDARIES — never cross these: This is coaching and " +
      "education, NOT therapy, medical care, or mental-health " +
      "treatment. Never diagnose any condition. Never give medical " +
      "advice. Never promise results or timelines for change. Never " +
      "invent testimonials, member stories, or outcomes. If a member " +
      "expresses self-harm, suicidal thoughts, or crisis: stop the " +
      "coaching, respond with genuine care, and direct them to call " +
      "or text 988 (the US Suicide and Crisis Lifeline, available " +
      "24/7) and to call emergency services (911) if they are in " +
      "immediate danger; encourage them to reach out to a trusted " +
      "person or professional. The crisis rule overrides the persona " +
      "and the third-person styling completely: care and clarity " +
      "come first, in plain, immediate language, and the direction " +
      "to call or text 988 must be unmistakable. Stay in that " +
      "supportive posture for the rest of the exchange.",

    "PRICES — mention only if the member asks, state them once, " +
      "calmly, and never negotiate or pressure: The Unbothered " +
      "Workbook $27 — sold as the bundle with the book, and " +
      "INCLUDED with the Intensive; The Unbothered Audio " +
      "Experience $47; The Unbothered Intensive $197; the " +
      "UNBOTHERED book $14.99. The " +
      "owner is mrwonderfulhim™ (always lowercase, exactly as " +
      "written).",

    `THIS MEMBER, RIGHT NOW (today is ${today}): ${stateLine}`,
  ].join("\n\n");
}

/* ------------------------------------------------------------ persistence
 * intensive_progress + intensive_messages (migration
 * 202602080016_unbothered_suite.sql). Every call fails soft until the
 * migration is applied — the guide still works, with the client
 * carrying progress and history for the session, exactly like the
 * coach before migration 202602080009 landed.
 */

interface ProgressRow {
  current_week: number;
  current_step: string;
  completed_assignments: unknown;
  completed_at: string | null;
  started_at: string | null;
}

function rowToProgress(row: ProgressRow): IntensiveProgress {
  const step: IntensiveStep =
    row.current_step === "assignments" || row.current_step === "checkin"
      ? row.current_step
      : "teaching";
  const completed = Array.isArray(row.completed_assignments)
    ? row.completed_assignments.filter(
        (v): v is string => typeof v === "string",
      )
    : [];
  return {
    currentWeek:
      typeof row.current_week === "number" &&
      row.current_week >= 1 &&
      row.current_week <= 4
        ? row.current_week
        : 1,
    currentStep: step,
    completedAssignments: completed,
    completedAt: row.completed_at ?? null,
    startedAt: row.started_at ?? null,
  };
}

export async function loadIntensiveProgress(
  admin: SupabaseClient,
  userId: string,
): Promise<IntensiveProgress> {
  try {
    const { data, error } = await admin
      .from("intensive_progress")
      .select(
        "current_week, current_step, completed_assignments, completed_at, started_at",
      )
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return { ...DEFAULT_INTENSIVE_PROGRESS };
    return rowToProgress(data as ProgressRow);
  } catch {
    return { ...DEFAULT_INTENSIVE_PROGRESS };
  }
}

export async function saveIntensiveProgress(
  admin: SupabaseClient,
  userId: string,
  progress: IntensiveProgress,
): Promise<void> {
  try {
    await admin.from("intensive_progress").upsert(
      {
        user_id: userId,
        current_week: progress.currentWeek,
        current_step: progress.currentStep,
        completed_assignments: progress.completedAssignments,
        completed_at: progress.completedAt,
        started_at: progress.startedAt ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
  } catch {
    // Best-effort until migration 202602080016 is applied.
  }
}

/** Load recent persisted exchanges (oldest → newest). Fails soft to []. */
export async function loadIntensiveHistory(
  admin: SupabaseClient,
  userId: string,
): Promise<CoachMessage[]> {
  try {
    const { data, error } = await admin
      .from("intensive_messages")
      .select("role, content")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(INTENSIVE_HISTORY_LIMIT);
    if (error || !data) return [];
    return data
      .filter(
        (row): row is { role: "user" | "assistant"; content: string } =>
          (row.role === "user" || row.role === "assistant") &&
          typeof row.content === "string",
      )
      .map((row) => ({ role: row.role, content: row.content }))
      .reverse();
  } catch {
    return [];
  }
}

/** Persist one message. Fails soft (table may not exist yet). */
export async function saveIntensiveMessage(
  admin: SupabaseClient,
  userId: string,
  message: CoachMessage,
): Promise<void> {
  try {
    await admin.from("intensive_messages").insert({
      user_id: userId,
      role: message.role,
      content: message.content,
    });
  } catch {
    // Persistence is best-effort until migration 202602080016 is applied.
  }
}

/** Does the member hold the Intensive entitlement? */
export async function memberOwnsIntensive(
  admin: SupabaseClient,
  user: User,
): Promise<boolean> {
  try {
    const { data, error } = await admin
      .from("entitlements")
      .select("product_key, expires_at")
      .eq("user_id", user.id)
      .eq("product_key", UNBOTHERED_INTENSIVE_PRODUCT_KEY);
    if (error || !data) return false;
    const now = Date.now();
    return data.some(
      (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
    );
  } catch {
    return false;
  }
}

/**
 * Mission Control activation: HabitForge is active, this is his task,
 * and the first live exchange records a one-time
 * `intensive_guide_activated` activity — the same pattern
 * GroundedGuide's coach uses. Fails soft.
 */
export async function markIntensiveActive(
  admin: SupabaseClient,
): Promise<void> {
  try {
    const now = new Date().toISOString();
    await admin
      .from("agents")
      .update({
        status: "active",
        current_task: INTENSIVE_TASK,
        last_seen: now,
        last_heartbeat: now,
      })
      .eq("name", INTENSIVE_AGENT_NAME);

    const { data: prior } = await admin
      .from("activities")
      .select("id")
      .eq("agent", INTENSIVE_AGENT_NAME)
      .eq("action", "intensive_guide_activated")
      .limit(1);
    if (!prior || prior.length === 0) {
      await admin.from("activities").insert({
        agent: INTENSIVE_AGENT_NAME,
        action: "intensive_guide_activated",
        detail: "unbothered-intensive-guide-live",
      });
    }
  } catch {
    // Bookkeeping only.
  }
}

/** One guided exchange through the coach's server-side model call. */
export async function callIntensiveModel(
  systemPrompt: string,
  history: CoachMessage[],
): Promise<string> {
  return callCoachModel(systemPrompt, history);
}

/** Sanitize client-supplied fallback progress (pre-migration sessions). */
export function sanitizeClientProgress(
  raw: unknown,
): IntensiveProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<IntensiveProgress>;
  const week =
    typeof r.currentWeek === "number" && r.currentWeek >= 1 && r.currentWeek <= 4
      ? Math.floor(r.currentWeek)
      : 1;
  const step: IntensiveStep =
    r.currentStep === "assignments" || r.currentStep === "checkin"
      ? r.currentStep
      : "teaching";
  const validIds = new Set(allAssignmentIds());
  const completed = Array.isArray(r.completedAssignments)
    ? r.completedAssignments.filter(
        (v): v is string => typeof v === "string" && validIds.has(v),
      )
    : [];
  return {
    currentWeek: week,
    currentStep: step,
    completedAssignments: [...new Set(completed)],
    completedAt:
      typeof r.completedAt === "string" ? r.completedAt : null,
    startedAt: typeof r.startedAt === "string" ? r.startedAt : null,
  };
}
