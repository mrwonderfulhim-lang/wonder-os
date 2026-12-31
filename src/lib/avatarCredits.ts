import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { resolveUserRole } from "@/lib/portal";

/**
 * Avatar credits (owner's ruling, Dec 31, 2026): the Avatar Builder is
 * a client product — members build their OWN avatar, and because each
 * generation costs real money on the provider side, generations run
 * on purchased credits:
 *
 *   Avatar Credit — Single      $1.99    1 credit
 *   Avatar Credits — 10 Pack    $4.99   10 credits
 *   Avatar Credits — 30 Pack    $9.99   30 credits
 *
 * One credit = one generated portrait in the builder's "My Avatar"
 * mode. Refining a prompt is free. The owner's account
 * (profiles.role = 'admin') and any member holding the
 * 'avatar-unlimited' entitlement (the comp lever) are unlimited and
 * never spend.
 *
 * Balances live server-side ONLY, in the tables migration
 * 202602080025_avatar_credits.sql adds (avatar_credit_accounts +
 * avatar_credit_ledger), and move exclusively through the atomic
 * apply_avatar_credit() function — the browser can read its own
 * balance and can never write one. Until that migration is applied
 * the credit state reads as { available: false } and the builder
 * blocks member generation with an honest "still being set up"
 * notice — no invented balances, nothing charged.
 *
 * Purchases: the packs sell on Square and Whop like every other
 * product. Square orders are caught by the order watcher, which calls
 * POST /api/avatar-builder/grant (secret-gated) with the buyer's
 * checkout email; the grant resolves — or invites — the account for
 * that email and credits it. Whop orders are credited through the
 * same endpoint by hand until a Whop watcher exists.
 */

export interface AvatarCreditPack {
  key: string;
  title: string;
  credits: number;
  priceLabel: string;
  blurb: string;
  /** Store destinations. The Square listings went live Dec 31,
   * 2026, so squareUrl points at each pack's product page. No Whop
   * listings were created (owner's Dec 31, 2026 ruling: no new Whop
   * listings) — whopUrl still points at the store root. */
  squareUrl: string;
  whopUrl: string;
}

const WHOP_STORE_URL = "https://whop.com/the-wonderful-you/";

export const AVATAR_CREDIT_PACKS: AvatarCreditPack[] = [
  {
    key: "avatar-credit-single",
    title: "Avatar Credit — Single",
    credits: 1,
    priceLabel: "$1.99",
    blurb: "One generated portrait — your face for Wonder OS.",
    squareUrl:
      "https://thewonderfulyou.square.site/product/avatar-credit-single/BZLH3FXDWNBJZT52T7YN3UWY",
    whopUrl: WHOP_STORE_URL,
  },
  {
    key: "avatar-credit-10",
    title: "Avatar Credits — 10 Pack",
    credits: 10,
    priceLabel: "$4.99",
    blurb: "Ten portraits — try the styles, keep the one that feels like you.",
    squareUrl:
      "https://thewonderfulyou.square.site/product/avatar-credits-10-pack/ZJQCTMQSOVXMWIPPXEI6ZU3K",
    whopUrl: WHOP_STORE_URL,
  },
  {
    key: "avatar-credit-30",
    title: "Avatar Credits — 30 Pack",
    credits: 30,
    priceLabel: "$9.99",
    blurb: "Thirty portraits — a full season of you, in the Wonder look.",
    squareUrl:
      "https://thewonderfulyou.square.site/product/avatar-credits-30-pack/I2TST52K4CEGFHYLFP2GECV2",
    whopUrl: WHOP_STORE_URL,
  },
];

export function avatarCreditPackFor(
  key: string,
): AvatarCreditPack | undefined {
  return AVATAR_CREDIT_PACKS.find((pack) => pack.key === key);
}

/** Entitlement key that marks a comped account as unlimited. */
export const AVATAR_UNLIMITED_PRODUCT_KEY = "avatar-unlimited";

export interface AvatarCreditState {
  /** False until migration 202602080025 is applied — balances cannot
   * be read or moved yet, and the builder must say so honestly. */
  available: boolean;
  /** The member's balance, or null while unavailable. */
  balance: number | null;
  /** Owner + comped accounts: generation never spends. */
  unlimited: boolean;
}

/**
 * Is this member unlimited? The owner (role 'admin') always is; a
 * member holding a live 'avatar-unlimited' entitlement (a comp grant)
 * is too.
 */
export async function isAvatarUnlimited(
  admin: SupabaseClient,
  user: User,
): Promise<boolean> {
  const role = await resolveUserRole(admin, user);
  if (role === "admin") return true;
  try {
    const { data, error } = await admin
      .from("entitlements")
      .select("expires_at")
      .eq("user_id", user.id)
      .eq("product_key", AVATAR_UNLIMITED_PRODUCT_KEY);
    if (error || !data) return false;
    const now = Date.now();
    return (data as Array<{ expires_at: string | null }>).some(
      (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
    );
  } catch {
    return false;
  }
}

/** The member's full credit state (balance read is service-role only
 * in practice — the route calls this with the admin client). */
export async function getAvatarCreditState(
  admin: SupabaseClient,
  user: User,
): Promise<AvatarCreditState> {
  const unlimited = await isAvatarUnlimited(admin, user);
  try {
    const { data, error } = await admin
      .from("avatar_credit_accounts")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return { available: false, balance: null, unlimited };
    return {
      available: true,
      balance:
        typeof (data as { balance?: unknown } | null)?.balance === "number"
          ? (data as { balance: number }).balance
          : 0,
      unlimited,
    };
  } catch {
    return { available: false, balance: null, unlimited };
  }
}

/**
 * Move a member's balance through the atomic ledger function and
 * return the new balance. Throws with the function's own message —
 * including "insufficient avatar credits" — when the move is refused,
 * and throws when the credits schema is not live yet.
 */
export async function applyAvatarCredit(
  admin: SupabaseClient,
  userId: string,
  delta: number,
  kind: "purchase" | "spend" | "grant" | "adjust",
  ref: string | null,
): Promise<number> {
  const { data, error } = await admin.rpc("apply_avatar_credit", {
    p_user_id: userId,
    p_delta: delta,
    p_kind: kind,
    p_ref: ref,
  });
  if (error) {
    throw new Error(`Avatar credit move failed: ${error.message}`);
  }
  if (typeof data !== "number") {
    throw new Error("Avatar credit move returned no balance");
  }
  return data;
}

/** Find an auth user by email (paged scan — the account base is
 * small; mirrors the Square webhook's helper of the same name). */
export async function findUserByEmail(
  admin: SupabaseClient,
  email: string,
): Promise<User | null> {
  const target = email.toLowerCase();
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error || !data) return null;
    const found = data.users.find(
      (user) => user.email?.toLowerCase() === target,
    );
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

/**
 * Resolve the account a purchase belongs to: the existing member with
 * that email, or a fresh invite (the buyer sets a password and lands
 * in an account that already holds their credits). A brand-new buyer
 * gets a 'client' profile row — an existing row is never touched, so
 * this can never demote the owner. Mirrors the Square webhook's
 * findOrInviteUser.
 */
export async function findOrInviteAvatarUser(
  admin: SupabaseClient,
  email: string,
): Promise<User | null> {
  const existing = await findUserByEmail(admin, email);
  if (existing) return existing;

  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { source: "avatar-credits" },
  });
  if (error || !data.user) return null;

  await admin
    .from("profiles")
    .upsert(
      { id: data.user.id, role: "client" },
      { onConflict: "id", ignoreDuplicates: true },
    );
  return data.user;
}

/* ------------------------------------------------------- My Avatar mode
 *
 * Style presets for the client builder: full, editable prompt shells
 * in the app's documentary-realism DNA and the Wonder palette. The
 * [describe yourself] slot is deliberate — the member makes the
 * portrait theirs before spending a credit, and Refine (free) can
 * polish the words first.
 */

export interface MemberAvatarPreset {
  name: string;
  prompt: string;
}

export const MEMBER_AVATAR_PRESETS: MemberAvatarPreset[] = [
  {
    name: "Cinematic Portrait",
    prompt:
      "Documentary-realism cinematic portrait of [describe yourself: " +
      "age, build, hair, skin tone, what you are wearing]. Looking " +
      "directly into the camera, calm and grounded. Photoreal, sharp " +
      "focus, deep shadows, cinematic lighting in the Wonder palette " +
      "— crimson, indigo and plum depths with warm gold highlights. " +
      "--ar 4:5",
  },
  {
    name: "Golden Hour",
    prompt:
      "Warm golden-hour portrait of [describe yourself: age, build, " +
      "hair, skin tone, what you are wearing], outdoors at sunset, " +
      "soft amber light across the face, quiet confidence, photoreal " +
      "and sharp, gentle depth of field. --ar 4:5",
  },
  {
    name: "Studio Clean",
    prompt:
      "Clean studio headshot of [describe yourself: age, build, hair, " +
      "skin tone, what you are wearing] against a deep indigo backdrop, " +
      "soft key light, true-to-life skin, photoreal, the kind of " +
      "portrait that belongs on a book cover. --ar 4:5",
  },
  {
    name: "The Grounded Man",
    prompt:
      "Portrait of [describe yourself: age, build, hair, skin tone, " +
      "what you are wearing] standing grounded and unhurried, earth " +
      "tones and soft natural light, the steadiness of a man who has " +
      "sat with storms and stayed. Documentary realism, photoreal, " +
      "sharp focus. --ar 4:5",
  },
  {
    name: "Soft & Serene",
    prompt:
      "Soft, serene portrait of [describe yourself: age, build, hair, " +
      "skin tone, what you are wearing] in gentle window light, calm " +
      "expression, peaceful and unguarded, photoreal with warm, " +
      "quiet tones. --ar 4:5",
  },
  {
    name: "Night City",
    prompt:
      "Cinematic night portrait of [describe yourself: age, build, " +
      "hair, skin tone, what you are wearing] against a city glowing " +
      "indigo and gold, reflective and awake, photoreal, sharp focus, " +
      "deep shadows with warm highlights. --ar 4:5",
  },
];
