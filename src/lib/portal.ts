import type { SupabaseClient, User } from "@supabase/supabase-js";

export type UserRole = "admin" | "client";

/** The four phases of The Heart Reset™, in order. */
export const PHASES = [
  { number: 1, name: "Awareness" },
  { number: 2, name: "Regulation" },
  { number: 3, name: "Identity Shift" },
  { number: 4, name: "Integration" },
] as const;

export function phaseName(phase: number): string {
  const found = PHASES.find((p) => p.number === phase);
  return found ? found.name : PHASES[0].name;
}

export interface DailyPractice {
  title: string;
  prompt: string;
}

/**
 * Daily practice prompts drawn from The Heart Reset™ itself — the same
 * short practices the program already teaches. Rotated by day of year.
 */
export const DAILY_PRACTICES: DailyPractice[] = [
  {
    title: "The Breath Reset",
    prompt:
      "In for four. Hold for seven. Out for eight. Let the breath reset you — you are safe while changing.",
  },
  {
    title: "The EMP Scan",
    prompt:
      "Check in three ways: emotionally, mentally, physically. Name where you are in each one. No fixing, just noticing.",
  },
  {
    title: "The Gentle No",
    prompt:
      "One gentle no today protects the reset. Say it kindly, say it once, and let it stand.",
  },
  {
    title: "Truth Before Comfort",
    prompt:
      "Comfort kept you stuck; truth sets you free. Name one true thing today — out loud or on paper.",
  },
  {
    title: "Forgive to Free Yourself",
    prompt:
      "Forgiveness is not for them. It is for your own peace. Loosen your grip on one old weight today.",
  },
  {
    title: "Rest Is Part of the Reset",
    prompt:
      "You do not earn rest. You need it. Take one real pause today and let it count.",
  },
  {
    title: "Return, Do Not Rebuild",
    prompt:
      "You are not starting over. Pick one small way to return to who you already were, and do just that.",
  },
];

export function practiceForToday(date = new Date()): DailyPractice {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) /
      86_400_000,
  );
  return DAILY_PRACTICES[dayOfYear % DAILY_PRACTICES.length];
}

/**
 * Resolve a signed-in user's role for the gate.
 *
 * Rules (see supabase/migrations/202602080003_client_portal.sql):
 * - profiles row with role 'client' → "client"
 * - profiles row with role 'admin' → "admin"
 * - No row / table missing / read error → "admin", UNLESS
 *   NEXT_PUBLIC_ADMIN_EMAIL is set and the user's email does not match it,
 *   in which case a row-less user defaults to "client".
 * The owner can therefore never be locked out of Mission Control by a
 * missing profiles row.
 */
export async function resolveUserRole(
  supabase: SupabaseClient,
  user: User,
): Promise<UserRole> {
  const fallback = (): UserRole => {
    const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
    if (
      adminEmail &&
      user.email &&
      user.email.toLowerCase() !== adminEmail.toLowerCase()
    ) {
      return "client";
    }
    return "admin";
  };

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error || !data) return fallback();
    return data.role === "client" ? "client" : "admin";
  } catch {
    return fallback();
  }
}
