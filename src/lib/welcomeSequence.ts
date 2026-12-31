import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { assessProfile, WONDRISSA_EMAIL } from "@/lib/greeter";
import { sendEmail } from "@/lib/email";

/**
 * The Wonder OS welcome sequence (owner's copy, Dec 31, 2026 —
 * Wonderful YOU goal: files/app-game-welcome-sequence.md).
 *
 * One sequence for both doors: anybody who signs up for the app OR
 * the game (the game uses the same Supabase auth, so a profile is a
 * profile) receives the same seven emails on the same schedule.
 * Email 1 fires at signup; the rest land on Day 1, 2, 4, 7, 10, 14.
 *
 * Sending runs through src/lib/email.ts (Resend) and stays dormant
 * until RESEND_API_KEY + RESEND_FROM_EMAIL are set on the server —
 * a step is recorded as sent ONLY when sendEmail returns sent:true,
 * so nothing is ever marked sent while email is unconfigured, and
 * the sequence arms itself the day the key lands.
 *
 * State lives in public.welcome_sequence_sends (migration
 * 202602080027). Until that migration is applied the runner fails
 * soft: it reports code "welcome_sequence_not_live" and sends
 * nothing, so it can never double-send once the table exists.
 *
 * Runner shape: POST /api/email-sequence/run (secret-gated) calls
 * runWelcomeSequence daily. Each run sends each member AT MOST ONE
 * step — the earliest due, unsent one — so a member who predates
 * the sequence walks it day by day instead of receiving all seven
 * at once, and a brand-new member's Email 1 (offset 0) is simply
 * the first due step the next run sees.
 */

export interface WelcomeStep {
  id: string;
  offsetHours: number;
  subject: string;
  preview: string;
  text: string;
}

/** Email 2 carries the First-20 promo; it is skipped entirely once
 *  this many profiles are complete (see the promo check below). */
export const FIRST20_STEP_ID = "first20";
export const FIRST20_PROFILE_CAP = 20;

const CREDENTIALS_LINE =
  "Ordained Minister · Master Life Coach · Master NLP · Master Breathwork Coach · IICT Accreditation · CCE ICF International Accreditation · AI and Automation Masters Certification";

export const WELCOME_SEQUENCE_STEPS: WelcomeStep[] = [
  {
    id: "welcome",
    offsetHours: 0,
    subject: "You're in. Here's your first step.",
    preview: "One small thing today. That's all.",
    text:
      "Welcome to The Wonderful YOU.\n\n" +
      "You didn't just make an account. You walked through a door most men walk past — the one that says the way you've been carrying it doesn't have to be the way you carry it forever.\n\n" +
      "Here's your first step, and it's small on purpose: open the app and finish your profile. Name, picture, a line about where you are. Two minutes. Everything in Wonder OS opens up from a completed profile — the library, the courses, the companions, all of it.\n\n" +
      "Start here: https://wonder-os.vercel.app\n\n" +
      "And breathe. You're not behind. You arrived exactly when you arrived.\n\n" +
      "— mrwonderfulhim\n" +
      "The Wonderful YOU\n" +
      CREDENTIALS_LINE,
  },
  {
    id: FIRST20_STEP_ID,
    offsetHours: 24,
    subject: "The first 20 get everything free",
    preview: "No spots claimed yet. Yours is waiting.",
    text:
      "Quick one today, because it won't stay true forever:\n\n" +
      "The first 20 members who complete their profile in Wonder OS get everything free — every book, every workbook, every course, including the Retention Tier. Not a trial. Everything.\n\n" +
      "As of this morning: zero spots claimed. All 45 profiles in the app are missing one thing — a picture. That's the whole blocker.\n\n" +
      "The Avatar Builder is live inside the app now. Build your avatar in your style, set it as your profile picture, add your name and one line of bio — and your profile is complete.\n\n" +
      "Complete it here: https://wonder-os.vercel.app/portal/avatar-builder\n\n" +
      "First come, first claimed. When the 20 are gone, they're gone.\n\n" +
      "— mrwonderfulhim",
  },
  {
    id: "glimpse",
    offsetHours: 48,
    subject: "Day one is Awareness",
    preview: "The 7-Day G.L.I.M.P.S.E.™ starts free, today.",
    text:
      "Your first real work in the app is the 7-Day G.L.I.M.P.S.E.™ — the Seven Gateways: Glance, Liberate, Inception, Method, Presence, Shine, Expression. It's free, and Day 1 is Awareness.\n\n" +
      "Awareness isn't homework. It's two honest minutes: when did I forget me? One page, no editing, nobody reads it but you. Most men tell me that page is the first true thing they've written in years.\n\n" +
      "Every day of the 7 runs the same four phases — Awareness, Regulation, Identity Shift, Integration — small reps, repeated, until they stop being techniques and start being second nature. That's W.I.R.E.™: Wonder → Inspiration → Repetition → Emotion + Repetition.\n\n" +
      "Start Day 1: https://wonder-os.vercel.app/portal/library\n\n" +
      "— mrwonderfulhim",
  },
  {
    id: "inner-child",
    offsetHours: 96,
    subject: "To the boy you used to be",
    preview: "He grew up. Then he grew away.",
    text:
      "There's a boy standing at the edge of the yard.\n\n" +
      "He's maybe seven. Scraped knee. Shirt too big for him. He carried adults, read rooms other kids got to just play in, and became the strong one before he was old enough to choose it. Then you built everything he dreamed about — and grew away from him.\n\n" +
      "He's still in you. Not behind you. In you. Waiting for a shift change, not a shushing.\n\n" +
      "The Heart Reset™ course in the app has a section for him — The Inner Child: To the Boy I Used to Be — with the Relief Breath, a WonderSafe™ anchor that takes three rounds: hand on heart, in slow, out longer, telling him his shift is over. And a letter to write him, starting with the words: \"To the boy I used to be…\"\n\n" +
      "Read it here: https://wonder-os.vercel.app/portal/library/heart-reset\n\n" +
      "It wasn't that you weren't enough. You forgot you already were. He knew it the whole time.\n\n" +
      "— mrwonderfulhim",
  },
  {
    id: "other-door",
    offsetHours: 168,
    subject: "The door you didn't come through",
    preview: "There's a game. And there's a whole world behind it.",
    text:
      "A week in. Whichever door you came through, there's another one:\n\n" +
      "If you came for the app — there's a game. Wonder: Breathe Awaken is a 3D adventure where your breath is your power: four breath powers, beasts you win or earn, a world that wakes up as you do. It's free to play, and it's the same work as the course, wearing a story. Play: https://wonder-breathe-awaken.vercel.app\n\n" +
      "If you came for the game — the world you played in is real. Wonder OS is where the breath powers come from: the Heart Reset™ course, the WonderSafe™ anchors, coaches and companions who answer back. Your game account is your key. Step through: https://wonder-os.vercel.app\n\n" +
      "Two doors, one house. Now you've seen both.\n\n" +
      "— mrwonderfulhim",
  },
  {
    id: "driveway",
    offsetHours: 240,
    subject: "The world gets your best. Who gets you?",
    preview: "A story, and one breath for the driveway.",
    text:
      "You give the world your best hours. Your sharpest mind. Your strongest face.\n\n" +
      "And the people at home get what's left — the man sitting in the driveway with the engine off, gathering himself before he can walk inside.\n\n" +
      "That's not a character flaw. That's a wiring pattern. And patterns can be rewired.\n\n" +
      "Inside the app, the Heart Reset™ is the full 8-week walk: Awakening, the Cost of Disconnection, Self-Awareness, Ownership, Emotional Release, Alignment, Rise — and Fully LOADed: Life Direction, Original Identity, Aligned Beliefs, Designed Actions. The first 7 days — G.L.I.M.P.S.E.™ — are free. The course is what follows them.\n\n" +
      "Before the next driveway sit, try the Brake: breathe in for 4, hold for 7, out for 8. One round. Then walk in as the man you mean to be.\n\n" +
      "The course: https://wonder-os.vercel.app/portal/library/heart-reset\n" +
      "The store, for the books and workbooks: https://thewonderfulyou.square.site\n\n" +
      "— mrwonderfulhim",
  },
  {
    id: "checkin",
    offsetHours: 336,
    subject: "Two weeks in. Where are you standing?",
    preview: "A check-in, not a pitch. (Mostly.)",
    text:
      "Two weeks since you walked in. So — honestly — where are you standing?\n\n" +
      "If the reps are landing: keep going. The Daily Wonder Ritual is forming whether you feel it yet or not. Repetition is the whole mechanism.\n\n" +
      "If life grabbed the wheel and you drifted: no shame in this house. The door you came through is still open, and Day 1 still works on the second try. It works on the tenth try. That's rather the point.\n\n" +
      "And if you're ready to go deeper — the Retention Tier inside the app is where the live rooms are: SOAR, the Drama Room, the full library, and me in your corner every week. It's where the men who finish the 7 days go next.\n\n" +
      "Come back in: https://wonder-os.vercel.app\n\n" +
      "You were never lost. You just stopped listening.\n\n" +
      "— mrwonderfulhim\n" +
      "The Wonderful YOU\n" +
      CREDENTIALS_LINE,
  },
];

export function welcomeStep(stepId: string): WelcomeStep | undefined {
  return WELCOME_SEQUENCE_STEPS.find((step) => step.id === stepId);
}

interface ProfileRow {
  id: string;
  role: string | null;
  created_at: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
}

/**
 * How many profiles are COMPLETE right now (display name + avatar +
 * bio all set — the same rule as greeter.ts assessProfile). This is
 * the First-20 promo gauge: Email 2 sends only while fewer than
 * FIRST20_PROFILE_CAP profiles are complete. Returns null when the
 * count could not be read (caller treats unknown as "not proven
 * full" and lets Email 2 send).
 */
export async function countCompletedProfiles(
  admin: SupabaseClient,
): Promise<number | null> {
  const { data, error } = await admin
    .from("profiles")
    .select("display_name, avatar_url, bio");
  if (error) {
    console.error("welcome-sequence: profile count failed", error.message);
    return null;
  }
  let complete = 0;
  for (const row of data ?? []) {
    if (
      assessProfile({
        display_name: row.display_name as string | null,
        avatar_url: row.avatar_url as string | null,
        bio: row.bio as string | null,
      }).complete
    ) {
      complete += 1;
    }
  }
  return complete;
}

export interface WelcomeSequenceRunSummary {
  ok: boolean;
  /** "welcome_sequence_not_live" until migration 202602080027 lands. */
  code: string | null;
  membersChecked: number;
  attempted: number;
  sent: number;
  byStep: Record<string, number>;
  failures: Record<string, number>;
  recordErrors: number;
  skipped: {
    admin: number;
    agent: number;
    noEmailOrDeleted: number;
    promoFull: number;
    notDue: number;
    complete: number;
  };
  /** Completed-profile count behind the Email 2 promo check. */
  promoCompletedProfiles: number | null;
  capped: boolean;
}

const DEFAULT_RUN_CAP = 50;

export async function runWelcomeSequence(
  admin: SupabaseClient,
  options?: { cap?: number; now?: Date },
): Promise<WelcomeSequenceRunSummary> {
  const cap =
    options?.cap !== undefined &&
    Number.isInteger(options.cap) &&
    options.cap >= 1 &&
    options.cap <= 200
      ? options.cap
      : DEFAULT_RUN_CAP;
  const now = options?.now ?? new Date();

  const summary: WelcomeSequenceRunSummary = {
    ok: true,
    code: null,
    membersChecked: 0,
    attempted: 0,
    sent: 0,
    byStep: {},
    failures: {},
    recordErrors: 0,
    skipped: {
      admin: 0,
      agent: 0,
      noEmailOrDeleted: 0,
      promoFull: 0,
      notDue: 0,
      complete: 0,
    },
    promoCompletedProfiles: null,
    capped: false,
  };

  // Fail soft until migration 202602080027 is applied: without the
  // sends table nothing can be recorded, so nothing may be sent
  // (an unrecorded send today would duplicate tomorrow).
  const probe = await admin
    .from("welcome_sequence_sends")
    .select("user_id")
    .limit(1);
  if (probe.error) {
    console.error(
      "welcome-sequence: sends table not readable — skipping run",
      probe.error.message,
    );
    return { ...summary, ok: false, code: "welcome_sequence_not_live" };
  }

  const { data: profileData, error: profilesError } = await admin
    .from("profiles")
    .select("id, role, created_at, display_name, avatar_url, bio")
    .order("created_at", { ascending: true });
  if (profilesError) throw new Error(profilesError.message);
  const profiles = (profileData ?? []) as ProfileRow[];

  // Emails live on auth users, not on profiles. A profile with no
  // matching auth user is a deleted account — skip it silently.
  const emailByUserId = new Map<string, string>();
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw new Error(error.message);
    for (const user of data.users) {
      if (user.email) emailByUserId.set(user.id, user.email);
    }
    if (data.users.length < 200) break;
  }

  const { data: sendData, error: sendsError } = await admin
    .from("welcome_sequence_sends")
    .select("user_id, step_id");
  if (sendsError) throw new Error(sendsError.message);
  const alreadySent = new Set(
    (sendData ?? []).map((row) => `${row.user_id}:${row.step_id}`),
  );

  // The First-20 gauge is read at most once per run, and only when
  // some member's next due step is actually Email 2.
  let promoCount: number | null = null;
  let promoCountRead = false;

  for (const profile of profiles) {
    if (summary.attempted >= cap) {
      summary.capped = true;
      break;
    }
    summary.membersChecked += 1;

    if (profile.role === "admin") {
      summary.skipped.admin += 1;
      continue;
    }
    const email = emailByUserId.get(profile.id);
    if (!email) {
      summary.skipped.noEmailOrDeleted += 1;
      continue;
    }
    if (email.toLowerCase() === WONDRISSA_EMAIL) {
      summary.skipped.agent += 1;
      continue;
    }
    // NOTE: there is no unsubscribe flag on profiles or auth users
    // anywhere in the app today — nothing to respect yet. If one is
    // added, skip on it here, beside the agent skip.

    const signedUpAt = profile.created_at
      ? new Date(profile.created_at).getTime()
      : NaN;
    if (!Number.isFinite(signedUpAt)) {
      summary.skipped.notDue += 1;
      continue;
    }

    // Earliest due, unsent step wins — one step per member per run.
    let nextStep: WelcomeStep | null = null;
    let sawDue = false;
    for (const step of WELCOME_SEQUENCE_STEPS) {
      if (alreadySent.has(`${profile.id}:${step.id}`)) continue;
      const dueAt = signedUpAt + step.offsetHours * 3_600_000;
      if (now.getTime() < dueAt) continue;
      sawDue = true;
      if (step.id === FIRST20_STEP_ID) {
        if (!promoCountRead) {
          promoCount = await countCompletedProfiles(admin);
          promoCountRead = true;
          summary.promoCompletedProfiles = promoCount;
        }
        if (promoCount !== null && promoCount >= FIRST20_PROFILE_CAP) {
          // Promo is full: Email 2 is skipped entirely (never sent,
          // never recorded) and the member moves on to later steps.
          summary.skipped.promoFull += 1;
          continue;
        }
      }
      nextStep = step;
      break;
    }
    if (!nextStep) {
      if (!sawDue) {
        const allSent = WELCOME_SEQUENCE_STEPS.every((step) =>
          alreadySent.has(`${profile.id}:${step.id}`),
        );
        if (allSent) summary.skipped.complete += 1;
        else summary.skipped.notDue += 1;
      }
      continue;
    }

    summary.attempted += 1;
    const outcome = await sendEmail({
      to: email,
      subject: nextStep.subject,
      text: nextStep.text,
    }).catch(
      () => ({ sent: false, reason: "threw" }) as const,
    );
    if (!outcome.sent) {
      const reason = outcome.reason ?? "unknown";
      summary.failures[reason] = (summary.failures[reason] ?? 0) + 1;
      continue;
    }

    summary.sent += 1;
    summary.byStep[nextStep.id] = (summary.byStep[nextStep.id] ?? 0) + 1;
    alreadySent.add(`${profile.id}:${nextStep.id}`);

    // Record ONLY a confirmed send. A failed insert is counted, not
    // hidden: the member may receive this step again on a later run,
    // which is the honest failure direction (a duplicate is visible;
    // a silently swallowed send is not recoverable either way).
    const { error: insertError } = await admin
      .from("welcome_sequence_sends")
      .insert({ user_id: profile.id, step_id: nextStep.id });
    if (insertError) {
      summary.recordErrors += 1;
      console.error(
        "welcome-sequence: send recorded failed",
        profile.id,
        nextStep.id,
        insertError.message,
      );
    }
  }

  return summary;
}
