/**
 * Wonder Academy — the course layer over the existing library
 * (owner's ruling, Dec 28, 2026: copy the academy program model —
 * subscription all-access courses with an in-lesson guide, final
 * checks and certificates — at his own prices and with his own
 * content).
 *
 * Access model (the "B split"):
 *   - Academy Pass (`academy-pass`, $19.99/mo) unlocks every course
 *     below: lessons/readers, audio, workbooks.
 *   - Retention Tier (`retention-49`, $49/mo) includes the Academy
 *     PLUS the premium rooms (the Intensive, SOAR, the Drama Room) —
 *     those are NOT Academy courses and keep their own gates.
 *   - Owning a course's own product key always unlocks that course,
 *     pass or no pass (entitlements stack).
 *
 * A course is "open" to a member when they hold ANY of the course's
 * product keys, the Academy Pass, or Retention. The reader pages
 * enforce the same rule server-side via their entitlement queries.
 *
 * Phase 1 (this module): the catalog + access. Final checks,
 * progress tracking and certificates are Phase 3 of the plan
 * (files/wonder-academy-plan.md).
 */
import {
  ACADEMY_PASS_PRODUCT_KEY,
  JOURNEY_PRODUCT_KEY,
  RETENTION_PRODUCT_KEY,
  SEVEN_ADDICTIONS_PRODUCT_KEY,
  SEVEN_SIGNS_PRODUCT_KEY,
  UNBOTHERED_AUDIO_PRODUCT_KEY,
  UNBOTHERED_PRODUCT_KEY,
  UNBOTHERED_WORKBOOK_PRODUCT_KEY,
} from "@/lib/products";
import { HEART_RESET_COURSE_PRODUCT_KEY } from "@/lib/heartResetContent";
import { AI_SIDE_HUSTLE_PRODUCT_KEY } from "@/lib/aiSideHustleContent";

export interface CourseRoom {
  label: string;
  href: string;
}

export interface Course {
  key: string;
  title: string;
  tagline: string;
  lessons: string;
  /** Any one of these product keys opens the course on its own. */
  productKeys: string[];
  rooms: CourseRoom[];
  /**
   * Blueprint courses: the full course framework is written and saved
   * (the Academy's production blueprint) but the lessons are not built
   * yet. Rendered as in-production, never as locked-for-sale.
   */
  blueprint?: boolean;
}

export const COURSES: Course[] = [
  {
    key: "unbothered",
    title: "UNBOTHERED",
    tagline:
      "The flagship course: the art of protecting your peace in a world that never stops demanding — read it, hear it, work it.",
    lessons: "13 sections · 19 audio tracks · the workbook",
    productKeys: [
      UNBOTHERED_PRODUCT_KEY,
      UNBOTHERED_AUDIO_PRODUCT_KEY,
      UNBOTHERED_WORKBOOK_PRODUCT_KEY,
    ],
    rooms: [
      { label: "Read the book", href: "/portal/library/unbothered" },
      { label: "Listen — the Audio Experience", href: "/portal/library/unbothered-audio" },
      { label: "The Workbook", href: "/portal/library/unbothered-workbook" },
    ],
  },
  {
    key: "journey-into-the-wonder",
    title: "Journey Into The Wonder™",
    tagline:
      "The Wonder Journey™ itself — W.I.R.E.™ and the frameworks, walked section by section.",
    lessons: "19 sections",
    productKeys: [JOURNEY_PRODUCT_KEY],
    rooms: [
      { label: "Read the book", href: "/portal/library/journey-into-the-wonder" },
    ],
  },
  {
    key: "7-signs",
    title: "7 Signs You're Still in Survival Mode",
    tagline:
      "Name the survival patterns still driving the man — then walk out of them, one sign at a time.",
    lessons: "10 chapters",
    productKeys: [SEVEN_SIGNS_PRODUCT_KEY],
    rooms: [{ label: "Read the book", href: "/portal/library/7-signs" }],
  },
  {
    key: "7-addictions",
    title: "7 Addictions",
    tagline:
      "Comparison, comfort, quitting, distraction, the phone, multitasking, waiting for perfect — each with its MOVE.",
    lessons: "7 chapters",
    productKeys: [SEVEN_ADDICTIONS_PRODUCT_KEY],
    rooms: [{ label: "Read the book", href: "/portal/library/7-addictions" }],
  },
  {
    key: "heart-reset",
    title: "The Heart Reset™",
    tagline:
      "The 8-week flagship course — SOAR Through The Wonder: " +
      "Awakening, the Cost of Disconnection, Self-Awareness, " +
      "Ownership, Emotional Release, Alignment, Rise, Fully " +
      "LOADed. Every week teaches one NLP reframe and trains it " +
      "into the body with its WonderSafe™ breathwork anchor.",
    lessons: "8 weeks · SOAR Through The Wonder · breathwork track",
    productKeys: [HEART_RESET_COURSE_PRODUCT_KEY],
    rooms: [
      { label: "Enter the course", href: "/portal/library/heart-reset" },
      { label: "WonderSafe™ — the breathwork anchors", href: "/portal/library/wondersafe" },
    ],
  },
  {
    key: "ai-side-hustle",
    title: "The AI Side Hustle",
    tagline:
      "A beginner-friendly course on using AI tools like ChatGPT " +
      "to start a digital side hustle — five simple modules built " +
      "on one formula: AI + Niche + Problem + Distribution = " +
      "Income, with the full business stack (positioning, " +
      "packages, proposals, onboarding) and Wonder Press™ as the " +
      "running real-world example.",
    lessons: "5 modules · the formula · the business stack · first-7-days plan",
    productKeys: [AI_SIDE_HUSTLE_PRODUCT_KEY],
    rooms: [
      { label: "Enter the course", href: "/portal/library/ai-side-hustle" },
    ],
  },
];

/** Keys that open every Academy course. */
export const ACADEMY_ACCESS_KEYS: string[] = [
  ACADEMY_PASS_PRODUCT_KEY,
  RETENTION_PRODUCT_KEY,
];

export function courseIsOpen(
  course: Course,
  heldKeys: ReadonlySet<string>,
): boolean {
  if (ACADEMY_ACCESS_KEYS.some((k) => heldKeys.has(k))) return true;
  return course.productKeys.some((k) => heldKeys.has(k));
}
