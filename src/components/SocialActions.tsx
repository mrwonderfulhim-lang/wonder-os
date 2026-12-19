"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { getOrCreateConversation, type MemberProfile } from "@/lib/social";
import type { useSocialGraph } from "@/components/useSocialGraph";

type Graph = ReturnType<typeof useSocialGraph>;

const primaryBtn =
  "rounded-lg bg-amber-400 px-3 py-2 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtn =
  "rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Follow / Friend / Message / Block controls for one member, driven by
 * the shared social graph. Renders nothing for your own card.
 */
export function SocialActions({
  user,
  target,
  graph,
  showBlock = false,
}: {
  user: User;
  target: MemberProfile;
  graph: Graph;
  showBlock?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (target.id === user.id) return null;

  const following = graph.isFollowing(target.id);
  const friendship = graph.friendshipWith(target.id);
  const blockedByMe = graph.isBlockedByMe(target.id);

  async function handleMessage() {
    const supabase = getSupabaseAuthClient();
    if (!supabase || busy) return;
    setBusy(true);
    setNote(null);
    const conversation = await getOrCreateConversation(
      supabase,
      user.id,
      target.id,
    );
    setBusy(false);
    if (!conversation) {
      setNote("Messaging could not open yet. Try again soon.");
      return;
    }
    router.push(`/portal/messages/${conversation.id}`);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {blockedByMe ? (
          <button
            type="button"
            className={ghostBtn}
            onClick={() => void graph.toggleBlock(target.id)}
          >
            Unblock
          </button>
        ) : (
          <>
            <button
              type="button"
              className={following ? ghostBtn : primaryBtn}
              onClick={() => void graph.toggleFollow(target.id)}
            >
              {following ? "Following" : "Follow"}
            </button>

            {friendship === null && (
              <button
                type="button"
                className={ghostBtn}
                onClick={() => void graph.sendFriendRequest(target.id)}
              >
                Add Friend
              </button>
            )}
            {friendship?.status === "pending" &&
              friendship.requester_id === user.id && (
                <button
                  type="button"
                  className={ghostBtn}
                  onClick={() => void graph.removeFriendship(friendship)}
                >
                  Request Sent — Cancel
                </button>
              )}
            {friendship?.status === "pending" &&
              friendship.addressee_id === user.id && (
                <>
                  <button
                    type="button"
                    className={primaryBtn}
                    onClick={() =>
                      void graph.respondFriendRequest(friendship, true)
                    }
                  >
                    Accept Friend Request
                  </button>
                  <button
                    type="button"
                    className={ghostBtn}
                    onClick={() =>
                      void graph.respondFriendRequest(friendship, false)
                    }
                  >
                    Decline
                  </button>
                </>
              )}
            {friendship?.status === "accepted" && (
              <button
                type="button"
                className={ghostBtn}
                onClick={() => void graph.removeFriendship(friendship)}
              >
                Friends ✓ — Remove
              </button>
            )}
            {friendship?.status === "declined" && (
              <button
                type="button"
                className={ghostBtn}
                onClick={() => void graph.sendFriendRequest(target.id)}
              >
                Add Friend
              </button>
            )}

            <button
              type="button"
              className={ghostBtn}
              disabled={busy}
              onClick={() => void handleMessage()}
            >
              Message
            </button>

            {showBlock && (
              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm text-zinc-500 transition hover:text-zinc-300"
                onClick={() => void graph.toggleBlock(target.id)}
              >
                Block
              </button>
            )}
          </>
        )}
      </div>
      {(note || graph.actionMessage) && (
        <p className="mt-2 text-sm text-amber-200">
          {note ?? graph.actionMessage}
        </p>
      )}
    </div>
  );
}
