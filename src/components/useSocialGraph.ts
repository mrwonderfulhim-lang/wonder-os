"use client";

import { useCallback, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  fetchMemberProfiles,
  type Follow,
  type Friendship,
  type MemberProfile,
} from "@/lib/social";

/**
 * The signed-in member's view of the social graph: the directory, every
 * follow, their own friendships and blocks, plus the actions that change
 * them. Any load error flips `failed` so pages can show the friendly
 * "being set up" state (e.g. before migration 202602080015 is applied).
 */
export function useSocialGraph(user: User | null) {
  const [profiles, setProfiles] = useState<MemberProfile[]>([]);
  const [follows, setFollows] = useState<Follow[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [myBlocks, setMyBlocks] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setFailed(true);
      return;
    }
    const [memberList, followsResult, friendshipsResult, blocksResult] =
      await Promise.all([
        fetchMemberProfiles(supabase),
        supabase
          .from("follows")
          .select("follower_id, following_id, created_at"),
        supabase
          .from("friendships")
          .select(
            "id, requester_id, addressee_id, status, created_at, updated_at",
          ),
        supabase.from("blocks").select("blocked_id").eq("blocker_id", user.id),
      ]);

    if (
      memberList === null ||
      followsResult.error ||
      friendshipsResult.error ||
      blocksResult.error
    ) {
      setFailed(true);
      return;
    }
    setProfiles(memberList);
    setFollows((followsResult.data ?? []) as Follow[]);
    setFriendships((friendshipsResult.data ?? []) as Friendship[]);
    setMyBlocks(
      ((blocksResult.data ?? []) as { blocked_id: string }[]).map(
        (row) => row.blocked_id,
      ),
    );
    setReady(true);
  }, [user]);

  const isFollowing = useCallback(
    (id: string) =>
      Boolean(
        user &&
          follows.some(
            (f) => f.follower_id === user.id && f.following_id === id,
          ),
      ),
    [follows, user],
  );

  const followersOf = useCallback(
    (id: string) => follows.filter((f) => f.following_id === id),
    [follows],
  );

  const followingOf = useCallback(
    (id: string) => follows.filter((f) => f.follower_id === id),
    [follows],
  );

  const friendshipWith = useCallback(
    (id: string): Friendship | null => {
      if (!user) return null;
      return (
        friendships.find(
          (f) =>
            (f.requester_id === user.id && f.addressee_id === id) ||
            (f.requester_id === id && f.addressee_id === user.id),
        ) ?? null
      );
    },
    [friendships, user],
  );

  const friendsOf = useCallback(
    (id: string): string[] => {
      const out: string[] = [];
      for (const f of friendships) {
        if (f.status !== "accepted") continue;
        if (f.requester_id === id) out.push(f.addressee_id);
        if (f.addressee_id === id) out.push(f.requester_id);
      }
      return out;
    },
    [friendships],
  );

  const isBlockedByMe = useCallback(
    (id: string) => myBlocks.includes(id),
    [myBlocks],
  );

  /** Run a mutation, surface a warm error on failure, then reload. */
  const act = useCallback(
    async (run: () => Promise<{ error: unknown }>, failText: string) => {
      setActionMessage(null);
      const { error } = await run();
      if (error) {
        setActionMessage(failText);
        return false;
      }
      await load();
      return true;
    },
    [load],
  );

  const toggleFollow = useCallback(
    async (id: string) => {
      const supabase = getSupabaseAuthClient();
      if (!supabase || !user) return;
      if (isFollowing(id)) {
        await act(
          async () =>
            supabase
              .from("follows")
              .delete()
              .eq("follower_id", user.id)
              .eq("following_id", id),
          "That unfollow could not be saved yet. Try again soon.",
        );
      } else {
        await act(
          async () =>
            supabase
              .from("follows")
              .insert({ follower_id: user.id, following_id: id }),
          "That follow could not be saved yet. Try again soon.",
        );
      }
    },
    [act, isFollowing, user],
  );

  const sendFriendRequest = useCallback(
    async (id: string) => {
      const supabase = getSupabaseAuthClient();
      if (!supabase || !user) return;
      const existing = friendshipWith(id);
      if (existing && existing.status === "declined") {
        // A declined request can be re-sent by flipping the same row
        // back to pending with me as the requester.
        await act(
          async () =>
            supabase
              .from("friendships")
              .update({
                status: "pending",
                requester_id: user.id,
                addressee_id: id,
              })
              .eq("id", existing.id),
          "That friend request could not be sent yet. Try again soon.",
        );
        return;
      }
      await act(
        async () =>
          supabase.from("friendships").insert({
            requester_id: user.id,
            addressee_id: id,
            status: "pending",
          }),
        "That friend request could not be sent yet. Try again soon.",
      );
    },
    [act, friendshipWith, user],
  );

  const respondFriendRequest = useCallback(
    async (friendship: Friendship, accept: boolean) => {
      const supabase = getSupabaseAuthClient();
      if (!supabase || !user) return;
      await act(
        async () =>
          supabase
            .from("friendships")
            .update({ status: accept ? "accepted" : "declined" })
            .eq("id", friendship.id),
        "That response could not be saved yet. Try again soon.",
      );
    },
    [act, user],
  );

  const removeFriendship = useCallback(
    async (friendship: Friendship) => {
      const supabase = getSupabaseAuthClient();
      if (!supabase || !user) return;
      await act(
        async () =>
          supabase.from("friendships").delete().eq("id", friendship.id),
        "That change could not be saved yet. Try again soon.",
      );
    },
    [act, user],
  );

  const toggleBlock = useCallback(
    async (id: string) => {
      const supabase = getSupabaseAuthClient();
      if (!supabase || !user) return;
      if (isBlockedByMe(id)) {
        await act(
          async () =>
            supabase
              .from("blocks")
              .delete()
              .eq("blocker_id", user.id)
              .eq("blocked_id", id),
          "That unblock could not be saved yet. Try again soon.",
        );
      } else {
        await act(
          async () =>
            supabase
              .from("blocks")
              .insert({ blocker_id: user.id, blocked_id: id }),
          "That block could not be saved yet. Try again soon.",
        );
      }
    },
    [act, isBlockedByMe, user],
  );

  return {
    profiles,
    follows,
    friendships,
    ready,
    failed,
    actionMessage,
    load,
    isFollowing,
    followersOf,
    followingOf,
    friendshipWith,
    friendsOf,
    isBlockedByMe,
    toggleFollow,
    sendFriendRequest,
    respondFriendRequest,
    removeFriendship,
    toggleBlock,
  };
}
