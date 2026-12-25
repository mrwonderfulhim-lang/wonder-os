import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Shared types + helpers for the member social layer (profiles, follows,
 * friends, messages) added by migration 202602080015.
 *
 * Every read goes through tables / RPCs whose RLS lives in that
 * migration. Helpers here never throw on a missing table: callers treat
 * an error as "the social layer is still being set up" and render the
 * friendly setup state, matching the rest of the portal.
 */

export interface MemberProfile {
  id: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  location: string | null;
  created_at: string;
}

export interface Follow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export type FriendshipStatus = "pending" | "accepted" | "declined";

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  member_a: string;
  member_b: string;
  created_at: string;
  last_message_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: "follow" | "friend_request" | "friend_accepted" | "message";
  actor_id: string;
  ref_id: string | null;
  read: boolean;
  created_at: string;
}

/** The name a member is shown by across the social layer. */
export function memberName(profile: MemberProfile | undefined | null): string {
  const name = profile?.display_name?.trim();
  return name ? name : "A fellow traveler";
}

/** Wondrissa, the greeter system account, keeps her special treatment. */
export function isWondrissaProfile(
  profile: MemberProfile | undefined | null,
): boolean {
  return profile?.display_name?.trim() === "Wondrissa";
}

/** Community byline style: "First name + last initial". */
export function shortByline(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export function memberSince(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

export function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Fetch the full member directory (public fields only, via RPC). */
export async function fetchMemberProfiles(
  supabase: SupabaseClient,
): Promise<MemberProfile[] | null> {
  const { data, error } = await supabase.rpc("member_profiles");
  if (error || !Array.isArray(data)) return null;
  return data as MemberProfile[];
}

export function profileMap(
  profiles: MemberProfile[],
): Map<string, MemberProfile> {
  return new Map(profiles.map((profile) => [profile.id, profile]));
}

/** The other participant of a 1:1 conversation. */
export function otherMember(
  conversation: Conversation,
  myId: string,
): string {
  return conversation.member_a === myId
    ? conversation.member_b
    : conversation.member_a;
}

/**
 * Find or create the 1:1 conversation between two members. The pair is
 * stored ordered (member_a < member_b) with a unique constraint, so the
 * upsert is race-safe.
 */
export async function getOrCreateConversation(
  supabase: SupabaseClient,
  myId: string,
  theirId: string,
): Promise<Conversation | null> {
  const [member_a, member_b] =
    myId < theirId ? [myId, theirId] : [theirId, myId];

  const existing = await supabase
    .from("conversations")
    .select("id, member_a, member_b, created_at, last_message_at")
    .eq("member_a", member_a)
    .eq("member_b", member_b)
    .maybeSingle();
  if (existing.data) return existing.data as Conversation;

  const inserted = await supabase
    .from("conversations")
    .insert({ member_a, member_b })
    .select("id, member_a, member_b, created_at, last_message_at")
    .single();
  if (inserted.data) return inserted.data as Conversation;

  // Lost a create race (or RLS hiccup): read it back once.
  const retry = await supabase
    .from("conversations")
    .select("id, member_a, member_b, created_at, last_message_at")
    .eq("member_a", member_a)
    .eq("member_b", member_b)
    .maybeSingle();
  return (retry.data as Conversation | null) ?? null;
}

/** Avatar with initials fallback, sized by the caller via className. */
export function avatarInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "✦";
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? "✦";
  return (
    (parts[0][0] ?? "") + (parts[parts.length - 1][0] ?? "")
  ).toUpperCase();
}
