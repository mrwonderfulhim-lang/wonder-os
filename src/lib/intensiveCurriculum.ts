/**
 * The Unbothered Intensive — curriculum data (client-safe).
 *
 * The 4-week path through UNBOTHERED, built ONLY from the book:
 * Week 1 = Principles 1-3, Week 2 = Principles 4-6, Week 3 =
 * Principles 7-9, Week 4 = Principle 10, The Unbothered Protocol
 * installed as daily practice. Every week's assignments are the
 * book's own MOVEs, verbatim. Each week runs teaching -> assignments
 * -> check-in; Week 4's check-in completes the container.
 *
 * AUDIO-DIRECTED (owner's ruling, Dec 28, 2026): the Intensive is an
 * audio-directed program run by the guide agent. Each week's teaching
 * is carried by that week's listening — the UNBOTHERED audio tracks in
 * INTENSIVE_AUDIO below — which the guide assigns in order before it
 * teaches, assigns the MOVEs and the workbook work, and receives the
 * check-in. The Unbothered Workbook is included with the Intensive.
 *
 * This module carries no server-only code so both the Intensive page
 * (client) and the guide's server module (src/lib/intensive.ts) can
 * share it.
 */

export type IntensiveStep = "teaching" | "assignments" | "checkin";

export interface IntensiveProgress {
  currentWeek: number; // 1..4
  currentStep: IntensiveStep;
  completedAssignments: string[]; // assignment ids, e.g. "w1-p1-m2"
  completedAt: string | null;
  startedAt: string | null;
}

export const DEFAULT_INTENSIVE_PROGRESS: IntensiveProgress = {
  currentWeek: 1,
  currentStep: "teaching",
  completedAssignments: [],
  completedAt: null,
  startedAt: null,
};

export interface IntensiveAssignment {
  id: string;
  principle: number;
  title: string;
  /** The book's own MOVE, verbatim. */
  move: string;
}

export interface IntensivePrinciple {
  number: number;
  title: string;
  teaching: string;
}

export interface IntensiveWeek {
  week: number;
  title: string;
  focus: string;
  principles: IntensivePrinciple[];
  assignments: IntensiveAssignment[];
  checkin: string;
}

const P = (
  number: number,
  title: string,
  teaching: string,
): IntensivePrinciple => ({ number, title, teaching });

const A = (
  week: number,
  principle: number,
  index: number,
  title: string,
  move: string,
): IntensiveAssignment => ({
  id: `w${week}-p${principle}-m${index}`,
  principle,
  title,
  move,
});

export const INTENSIVE_WEEKS: IntensiveWeek[] = [
  {
    week: 1,
    title: "Principles 1–3",
    focus:
      "Stop the leaks at the source: the mouth that explains too much, " +
      "the feeling that outruns the standard, and the expectations " +
      "nobody ever agreed to.",
    principles: [
      P(
        1,
        "Say Less. Move with Intention.",
        "Every unnecessary word is energy that could have been invested " +
          "in action. A man explains himself because some part of him " +
          "still believes his choices need a permit — and permission, " +
          "once outsourced, must be re-applied for at every decision, " +
          "forever. Silence is not emptiness; it is power that has not " +
          "been wasted. 'No' is a complete sentence. Let the result be " +
          "the announcement.",
      ),
      P(
        2,
        "Don't Let Feelings Override Your Standards.",
        "Emotion is data, not a commander. Between what happens and " +
          "what a man does about it there is a gap, and that gap is " +
          "where his entire life is decided. Name the state before " +
          "acting from it; let the 24-hour rule hold major responses; " +
          "let the standards chosen in the calm stand in the storm. " +
          "This is state management — recognition and choice, never " +
          "suppression.",
      ),
      P(
        3,
        "Lower Your Dependence. Not Your Standards.",
        "Every unspoken expectation is a contract signed by one party. " +
          "The unbothered man keeps his standards for himself high and " +
          "stops outsourcing his okayness to a supporting cast. He " +
          "audits his expectations, accepts who people actually are, " +
          "and builds internal stability — anchoring practices done " +
          "first, before the noise of the day begins.",
      ),
    ],
    assignments: [
      A(1, 1, 1, "Never justify a boundary",
        "Practice saying no without the paragraph that follows. One sentence maximum. Then stop."),
      A(1, 1, 2, "Let silence do the heavy lifting",
        "Before responding to any charged message or conversation, wait. Not to be passive. To be deliberate."),
      A(1, 1, 3, "Move before you announce",
        "Choose one goal this week. Tell no one. Execute. Watch what changes in your energy."),
      A(1, 2, 1, "Name the state before acting from it",
        "Keep a state log for one week. Every time a strong emotion arises, write: what happened, what I felt, what I chose to do."),
      A(1, 2, 2, "Create a 24-hour rule for major responses",
        "Identify one recurring emotional pattern in your life. Commit to applying the 24-hour rule every time it appears."),
      A(1, 2, 3, "Standards are the anchor",
        "Write your three non-negotiable standards as a man. Read them every morning. Return to them every time the feelings try to overrule."),
      A(1, 3, 1, "Audit your expectations",
        "Have one honest conversation this week where you state an expectation directly instead of assuming it should be obvious."),
      A(1, 3, 2, "Separate who people are from who you need them to be",
        "For each relationship that carries consistent disappointment, ask: Am I disappointed by who they are, or by who I hoped they would become?"),
      A(1, 3, 3, "Build internal stability",
        "Identify your three anchoring practices. Do them first — before the noise of the day begins."),
    ],
    checkin:
      "Week 1 check-in: Which leak was loudest — the explaining, the " +
      "feeling, or the unsigned contract? Where did the standard hold " +
      "when the storm came? Name one moment the space between stimulus " +
      "and response widened.",
  },
  {
    week: 2,
    title: "Principles 4–6",
    focus:
      "Redirect the energy: build in silence, give from overflow, and " +
      "draw the perimeter with a clean no.",
    principles: [
      P(
        4,
        "Let Your Results Do the Talking.",
        "Announcing pays immediately in the cheapest currency there " +
          "is — reaction. Building pays later in the only currency " +
          "that compounds — results. The unbothered man refuses the " +
          "trade. He builds for the people who need what he is " +
          "building, not for the doubters, and he measures himself by " +
          "a weekly results log: actual outputs, not intentions.",
      ),
      P(
        5,
        "Stop People-Pleasing. You'll Never Win That Game.",
        "People-pleasing is not kindness; it is fear wearing the " +
          "costume of generosity — a nervous system trained to read " +
          "disapproval as danger. Recovery is retraining: locate your " +
          "own preference first, name the fear underneath the yes, " +
          "and give from choice, not from threat. Overflow is an " +
          "accounting reality: fund your own restoration first, your " +
          "chosen people second, and give the rest freely.",
      ),
      P(
        6,
        "Learn to Say No Without a Sermon.",
        "The explanation is what makes the no negotiable — every " +
          "reason attached becomes a handle. The clean no has no " +
          "handles. A perimeter is not a wall against people; it is " +
          "a fence around a garden. And a clean no is an act of " +
          "respect: it gives people the truth to plan their lives " +
          "around, which a dishonest yes never can.",
      ),
    ],
    assignments: [
      A(2, 4, 1, "Stop announcing the vision. Start building it.",
        "Choose one project. Tell no one about it until it is complete. Notice how your energy toward it changes."),
      A(2, 4, 2, "Let the body of work speak to the doubters",
        "Identify who you have been building for. Is it the people who need it — or the people who don't believe in it yet?"),
      A(2, 4, 3, "Track real results, not reactions",
        "Keep a weekly results log. Not feelings. Not intentions. Actual outputs. What did you finish? What did you create? What did you deliver?"),
      A(2, 5, 1, "Locate your own preference first",
        "For the next seven days, before saying yes to anything, ask yourself: Do I actually want this? Then decide."),
      A(2, 5, 2, "Recognize the fear underneath the 'yes'",
        "The next time you say yes out of obligation, write down what you were afraid would happen if you said no."),
      A(2, 5, 3, "Give from choice, not from threat",
        "Identify one relationship where your giving has been obligation-based. Have an honest conversation with yourself about what that relationship actually costs you."),
      A(2, 6, 1, "Practice the clean no",
        "Write three versions of a clean no that fit your voice. Practice them out loud until they feel natural."),
      A(2, 6, 2, "Let their disappointment exist without fixing it",
        "The next time you say no and someone shows disappointment — stay with the discomfort. Do not apologize. Do not over-explain. Let the silence settle."),
      A(2, 6, 3, "'No' is an act of respect",
        "Reframe every no you give this week as an act of honesty. You are giving people your truth. That is a gift."),
    ],
    checkin:
      "Week 2 check-in: What did the results log actually say? Which " +
      "yes was a ransom, and which no came out clean? Where did the " +
      "energy that used to leak into performance get spent instead?",
  },
  {
    week: 3,
    title: "Principles 7–9",
    focus:
      "Ship imperfect work, stand in a written truth, and give the " +
      "noise nothing — the identity locks in.",
    principles: [
      P(
        7,
        "Progress Over Perfection. Always.",
        "Perfectionism is fear with good branding: nothing ships, so " +
          "nothing can be judged. The unbothered man builds the " +
          "identity of a man who tries — attempts counted daily, " +
          "shipping dates honored, good work released while it is " +
          "still imperfect. Progress over perfection, always, without " +
          "exception — including inside this container.",
      ),
      P(
        8,
        "Stand Firm in Your Truth.",
        "A man's truth is not a position he defends in every room; " +
          "it is a document he writes, reads every morning, and " +
          "lives from. He stops explaining himself to people who are " +
          "not open to revision. 'That's not my experience of it' — " +
          "and he leaves it there. The truth does not need a vote.",
      ),
      P(
        9,
        "Your Haters Are Your Fans. Act Accordingly.",
        "Opposition is attention with the sign flipped. The " +
          "unbothered man keeps a short list of whose feedback about " +
          "his life actually matters, consults only that list, and " +
          "answers the rest with forward motion. What they said gets " +
          "written down — next to what he will build in response.",
      ),
    ],
    assignments: [
      A(3, 7, 1, "Ship one unfinished thing",
        "Name one unfinished thing. Set a shipping date. Honor it."),
      A(3, 7, 2, "Separate the maker from the work",
        "After completing something this week, say out loud: 'This is good work. I am not the work. I am the one who made it.'"),
      A(3, 7, 3, "Build the identity of a man who tries",
        "At the end of each day, write down three things you attempted. Not completed. Attempted. Build the identity of a man who tries."),
      A(3, 8, 1, "Write the truth document",
        "Write your truth document this week. Keep it private. Read it every morning for 30 days."),
      A(3, 8, 2, "Stop explaining to closed rooms",
        "Identify one relationship where you are constantly explaining yourself. Ask: is this person actually open to revision? If not — stop the explanation."),
      A(3, 8, 3, "Leave it there",
        "Practice saying: 'That's not my experience of it' — and leaving it there."),
      A(3, 9, 1, "Build in response",
        "The next time someone opposes your vision, write down what they said — and what you will build in response."),
      A(3, 9, 2, "Consult only the list",
        "Create a short list: whose feedback about your life actually matters? Consult only that list."),
      A(3, 9, 3, "Give the noise nothing",
        "Identify one source of noise in your life that you have been reacting to. This week — give it nothing. Not a response. Not an acknowledgment. Just forward motion."),
    ],
    checkin:
      "Week 3 check-in: What shipped that perfection would have " +
      "buried? Read the truth document back — does the week match " +
      "it? And the noise: what did it cost the man this week, and " +
      "what did it get?",
  },
  {
    week: 4,
    title: "The Unbothered Protocol",
    focus:
      "Fold the whole book into twenty minutes a day: fifteen in the " +
      "morning, five in the evening — until peace stops being a lucky " +
      "coincidence and starts being who he is.",
    principles: [
      P(
        10,
        "The Unbothered Protocol — Daily Practice",
        "Nothing in the protocol is new — every element is one of the " +
          "nine principles converted into a daily rep. The Morning " +
          "Practice (15 minutes): The Breath Set (3 minutes, four " +
          "counts in, hold four, out eight), The Truth Document (2 " +
          "minutes, read aloud, standing), The Standard Review (2 " +
          "minutes — one aligned thing today), The Intention Statement " +
          "(3 minutes — who he will BE today), The Silence Window (5 " +
          "minutes — no input at all). The Evening Practice (5 " +
          "minutes): The Results Log, The Drain Audit, The Gratitude " +
          "Statement. Then the Weekly Rhythm — one principle carried " +
          "to the front of the mind each day — and the First 30 Days " +
          "ramp: morning only, then add the evening, then the rhythm, " +
          "then the full protocol reviewed. When you miss: a missed " +
          "practice is data, not a verdict. Do the evening practice. " +
          "Do the next morning. The protocol has no graduation — that " +
          "is the design.",
      ),
    ],
    assignments: [
      A(4, 10, 1, "The Breath Set",
        "Non-negotiable. Before the phone. Before the news. Before the noise."),
      A(4, 10, 2, "The Truth Document",
        "Read it standing. Preferably in front of a mirror."),
      A(4, 10, 3, "The Standard Review",
        "One thing. Not a list. One thing done with full intention."),
      A(4, 10, 4, "The Intention Statement",
        "Keep a running log of your intention statements. Review them weekly."),
      A(4, 10, 5, "The Silence Window",
        "This is the hardest one for most men. It is also the most important."),
      A(4, 10, 6, "The Results Log",
        "Keep this log for 90 days. Review it monthly."),
      A(4, 10, 7, "The Drain Audit",
        "This is not self-punishment. This is calibration."),
      A(4, 10, 8, "The Gratitude Statement",
        "End every day with this. It closes the loop."),
    ],
    checkin:
      "Final check-in: Four weeks, ten principles, every MOVE on the " +
      "table. Which principle changed the most ground? What does the " +
      "record — the logs, the audits, the intention statements — say " +
      "the man has become? The protocol continues from here: morning, " +
      "evening, rhythm. Peace is a skill. Not luck.",
  },
];

export function intensiveWeek(week: number): IntensiveWeek {
  return INTENSIVE_WEEKS[Math.max(0, Math.min(3, week - 1))];
}

export function allAssignmentIds(): string[] {
  return INTENSIVE_WEEKS.flatMap((w) => w.assignments.map((a) => a.id));
}

/** The step that follows the given one inside a week (null = week done). */
export function nextStep(
  progress: IntensiveProgress,
): IntensiveProgress | null {
  const base: IntensiveProgress = {
    ...progress,
    completedAssignments: [...progress.completedAssignments],
  };
  if (base.completedAt) return null;
  if (base.currentStep === "teaching") {
    return { ...base, currentStep: "assignments" };
  }
  if (base.currentStep === "assignments") {
    return { ...base, currentStep: "checkin" };
  }
  // checkin completes the week
  if (base.currentWeek >= 4) {
    return { ...base, completedAt: new Date().toISOString() };
  }
  return {
    ...base,
    currentWeek: base.currentWeek + 1,
    currentStep: "teaching",
  };
}


/* ------------------------------------------------------------ audio
 * The program's listening, week by week — the same hosted tracks the
 * Audio Experience plays (Supabase app-media, unbothered-audio/).
 * Chapters map 1:1 to principles; Week 4 adds the Protocol practice
 * sessions the principle installs as daily practice.
 */
export interface IntensiveTrack {
  title: string;
  duration: string;
  src: string;
}

const AUDIO_BASE =
  "https://pvyblktstivpxyxtgwon.supabase.co/storage/v1/object/public/app-media/unbothered-audio";

const T = (title: string, duration: string, file: string): IntensiveTrack => ({
  title,
  duration,
  src: `${AUDIO_BASE}/${file}`,
});

export const INTENSIVE_AUDIO: Record<number, IntensiveTrack[]> = {
  1: [
    T("A Note Before We Begin", "3:25", "note.mp3"),
    T("Introduction — Peace Is a Skill. Not Luck.", "4:26", "intro.mp3"),
    T("Chapter 1 — Say Less. Move with Intention.", "9:39", "ch01.mp3"),
    T("Chapter 2 — Don't Let Feelings Override Your Standards", "9:50", "ch02.mp3"),
    T("Chapter 3 — Lower Your Dependence. Not Your Standards.", "8:52", "ch03.mp3"),
  ],
  2: [
    T("Chapter 4 — Let Your Results Do the Talking", "8:13", "ch04.mp3"),
    T("Chapter 5 — Stop People-Pleasing", "10:42", "ch05.mp3"),
    T("Chapter 6 — Learn to Say No Without a Sermon", "9:57", "ch06.mp3"),
  ],
  3: [
    T("Chapter 7 — Progress Over Perfection. Always.", "8:57", "ch07.mp3"),
    T("Chapter 8 — Stand Firm in Your Truth", "8:44", "ch08.mp3"),
    T("Chapter 9 — Your Haters Are Your Fans", "9:21", "ch09.mp3"),
  ],
  4: [
    T("Chapter 10 — The Unbothered Protocol", "11:19", "ch10.mp3"),
    T("Closing", "4:35", "closing.mp3"),
    T("Morning Activation — the Protocol, morning", "3:10", "morning-activation.mp3"),
    T("State Reset — the Protocol, in the moment", "3:14", "state-reset.mp3"),
    T("Evening Wind-Down — the Protocol, evening", "3:19", "evening-winddown.mp3"),
    T("The Unbothered Man's Prayer", "3:01", "the-unbothered-mans-prayer.mp3"),
    T("The Reframe Sessions", "4:55", "the-reframe-sessions.mp3"),
  ],
};
