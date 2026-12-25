/**
 * SOAR Into 17 Questions™ — The Breakthrough Experience.
 *
 * A Retention Tier experience (product_key 'retention-49'), ruled into
 * the tier by mrwonderfulhim™ on Dec 25, 2026.
 *
 * The 17 questions below are the script's own words, verbatim — do not
 * reword them. Movement grouping follows the build assignment:
 * SEE 1–5, OPEN 6–10, ALIGN 11–14, RISE 15–17. Opening lines, breath
 * guidance and the closing anchor are the script's lines as written.
 */

export interface SoarQuestion {
  number: number;
  text: string;
  /** Optional facilitator note shown under the question. */
  note?: string;
}

export interface SoarMovement {
  key: "see" | "open" | "align" | "rise";
  name: string;
  theme: string;
  questions: SoarQuestion[];
}

export const SOAR_OPENING: string[] = [
  "Welcome to this Personal Breakthrough Session. Today is not about becoming someone else. It's about interrupting the patterns that made you forget who you are.",
  "This is your space inside The Wonder™. No performance. No pretending. No survival mask required here.",
  "Your answers do not need to sound intelligent. They need to be honest.",
];

/** The breath setup that opens the session (4-4-6). */
export const SOAR_BREATH_SETUP =
  "Breathe in slowly through the nose for 4… hold for 4… and release softly through the mouth for 6. Again. Let the nervous system settle before the first question.";

export const SOAR_MOVEMENTS: SoarMovement[] = [
  {
    key: "see",
    name: "SEE",
    theme: "Awareness / Pattern Recognition",
    questions: [
      {
        number: 1,
        text: "What problem keeps repeating in my life no matter how much effort I give?",
      },
      {
        number: 2,
        text: "What emotion do I spend the most energy avoiding?",
      },
      {
        number: 3,
        text: "When do I feel most disconnected from myself?",
      },
      {
        number: 4,
        text: "What part of me still believes I'm not enough?",
      },
      {
        number: 5,
        text: "What mask do I wear to feel safe around other people?",
      },
    ],
  },
  {
    key: "open",
    name: "OPEN",
    theme: "Emotional Truth / Nervous System Awareness",
    questions: [
      {
        number: 6,
        text: "What am I pretending doesn't hurt?",
      },
      {
        number: 7,
        text: "Where do I feel pressure or heaviness inside my body right now?",
        note: "Jaw? Chest? Stomach? Shoulders? Your body remembers what your mind tries to outrun.",
      },
      {
        number: 8,
        text: "What would happen if I stopped trying to control everything?",
      },
      {
        number: 9,
        text: "Whose approval am I still chasing?",
      },
      {
        number: 10,
        text: "What truth have I been afraid to admit to myself?",
      },
    ],
  },
  {
    key: "align",
    name: "ALIGN",
    theme: "Identity Shift / Reframe",
    questions: [
      {
        number: 11,
        text: "If I fully trusted myself… what would I stop tolerating?",
      },
      {
        number: 12,
        text: "What patterns are protecting me… but also limiting me?",
        note: "You're not stuck… this pattern is protecting you.",
      },
      {
        number: 13,
        text: "What version of me am I ready to release?",
      },
      {
        number: 14,
        text: "What does the healthiest version of me believe about life?",
      },
    ],
  },
  {
    key: "rise",
    name: "RISE",
    theme: "Action / Embodiment / Future Pace",
    questions: [
      {
        number: 15,
        text: "What would change if I finally believed I was worthy?",
      },
      {
        number: 16,
        text: "What is one action I can take within 24 hours that aligns with who I'm becoming?",
      },
      {
        number: 17,
        text: "What does 'Remembering The Truly Wonderful YOU™' mean to me now?",
      },
    ],
  },
];

export interface SoarBreathPhase {
  number: number;
  name: string;
  minutes: number;
  guidance: string[];
}

/** The SOAR Breathwork Protocol — run after Question 17. */
export const SOAR_BREATHWORK: SoarBreathPhase[] = [
  {
    number: 1,
    name: "Grounding Release",
    minutes: 2,
    guidance: [
      "Place one hand over the heart. One over the stomach.",
      "Feel the chair beneath you. Feel the room around you. Feel your heartbeat.",
      "This moment matters.",
    ],
  },
  {
    number: 2,
    name: "Emotional Clearing",
    minutes: 3,
    guidance: [
      "Breathe in for 5… Out for 5…",
      "Let whatever surfaced move through. Nothing to fix. Nothing to perform.",
    ],
  },
  {
    number: 3,
    name: "Heart Activation",
    minutes: 3,
    guidance: [
      "You survived versions of yourself that thought they never would.",
      "And yet… here you are.",
    ],
  },
  {
    number: 4,
    name: "Rise & Anchor",
    minutes: 2,
    guidance: [
      "You are not broken. You are patterned.",
      "Patterns can change.",
      "The Heart Reset™ is not about fixing yourself. It's about returning to yourself.",
    ],
  },
];

export const SOAR_CLOSING: string[] = [
  "You are not broken. You are patterned.",
  "Patterns can change.",
  "Welcome back to The Wonder™.",
];

export const SOAR_CREDENTIALS_LINE =
  "Ordained Minister · Master Life Coach · Master NLP · Master Breathwork Coach · Human Design Practitioner · IICT Accreditation · CCE ICF International Accreditation";

export interface SoarSession {
  id: string;
  user_id: string;
  answers: Record<string, string>;
  integration_rise: string;
  integration_action: string;
  completed_at: string;
  created_at: string;
}
