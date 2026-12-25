"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { resolveUserRole } from "@/lib/portal";
import { profileMap, type MemberProfile } from "@/lib/social";
import { PortalNav } from "@/components/PortalNav";
import { MemberAvatar } from "@/components/MemberAvatar";

type Channel = "general" | "retention";
type LoadState = "loading" | "ready" | "setup";

interface Post {
  id: string;
  author_id: string;
  channel: Channel;
  body: string;
  pinned: boolean;
  created_at: string;
}

interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

/** "First name + last initial" from a display name, else a warm fallback. */
function byline(names: Map<string, string>, authorId: string): string {
  const name = names.get(authorId)?.trim();
  if (!name) return "A fellow traveler";
  const parts = name.split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

/**
 * Wondrissa is Wonder OS's greeter (a system account whose display name is
 * exactly "Wondrissa"). Her posts render with a distinct amber treatment
 * and a guide pill instead of a traveler's byline.
 */
function isWondrissa(names: Map<string, string>, authorId: string): boolean {
  return names.get(authorId)?.trim() === "Wondrissa";
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function CommunityPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [channel, setChannel] = useState<Channel>("general");
  const [hasRetention, setHasRetention] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [profiles, setProfiles] = useState<Map<string, MemberProfile>>(
    new Map(),
  );
  const [draft, setDraft] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const retentionLocked = channel === "retention" && !hasRetention && !isAdmin;

  const loadData = useCallback(
    async (currentUser: User, activeChannel: Channel) => {
      const supabase = getSupabaseAuthClient();
      if (!supabase) {
        setLoadState("setup");
        return;
      }

      const [role, entitlementResult, postsResult, namesResult, profilesResult] =
        await Promise.all([
          resolveUserRole(supabase, currentUser),
          supabase
            .from("entitlements")
            .select("product_key, expires_at")
            .eq("user_id", currentUser.id)
            .eq("product_key", "retention-49"),
          supabase
            .from("community_posts")
            .select("id, author_id, channel, body, pinned, created_at")
            .eq("channel", activeChannel)
            .order("pinned", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(50),
          supabase.rpc("member_display_names"),
          supabase.rpc("member_profiles"),
        ]);

      if (postsResult.error) {
        setLoadState("setup");
        return;
      }

      setIsAdmin(role === "admin");
      const now = Date.now();
      setHasRetention(
        ((entitlementResult.data ?? []) as { expires_at: string | null }[]).some(
          (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
        ),
      );

      const loadedPosts = (postsResult.data ?? []) as Post[];
      setPosts(loadedPosts);

      if (!namesResult.error && Array.isArray(namesResult.data)) {
        setNames(
          new Map(
            (namesResult.data as { id: string; display_name: string | null }[])
              .filter((row) => row.display_name)
              .map((row) => [row.id, row.display_name as string]),
          ),
        );
      }

      // Full member profiles (avatars) for the byline links. Falls back
      // silently to names-only when the social layer is not live yet.
      if (!profilesResult.error && Array.isArray(profilesResult.data)) {
        setProfiles(
          profileMap(profilesResult.data as MemberProfile[]),
        );
      }

      if (loadedPosts.length > 0) {
        const { data: commentRows } = await supabase
          .from("community_comments")
          .select("id, post_id, author_id, body, created_at")
          .in(
            "post_id",
            loadedPosts.map((post) => post.id),
          )
          .order("created_at", { ascending: true });
        setComments((commentRows ?? []) as Comment[]);
      } else {
        setComments([]);
      }
      setLoadState("ready");
    },
    [],
  );

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        setLoadState("setup");
        return;
      }
      setUser(data.user);
      void loadData(data.user, channel);
    });
    return () => {
      cancelled = true;
    };
    // Channel changes reload through the tab handler below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadData]);

  function switchChannel(next: Channel) {
    setChannel(next);
    setMessage(null);
    if (user) {
      setLoadState("loading");
      void loadData(user, next);
    }
  }

  async function handlePost(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || !draft.trim()) return;
    setPosting(true);
    setMessage(null);
    const { error } = await supabase.from("community_posts").insert({
      author_id: user.id,
      channel,
      body: draft.trim(),
    });
    setPosting(false);
    if (error) {
      setMessage("That post could not be saved yet. Try again soon.");
      return;
    }
    setDraft("");
    void loadData(user, channel);
  }

  async function handleComment(event: FormEvent, postId: string) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    const body = commentDrafts[postId]?.trim();
    if (!supabase || !user || !body) return;
    const { error } = await supabase.from("community_comments").insert({
      post_id: postId,
      author_id: user.id,
      body,
    });
    if (error) {
      setMessage("That comment could not be saved yet. Try again soon.");
      return;
    }
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    void loadData(user, channel);
  }

  async function togglePin(post: Post) {
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user) return;
    await supabase
      .from("community_posts")
      .update({ pinned: !post.pinned })
      .eq("id", post.id);
    void loadData(user, channel);
  }

  async function deletePost(postId: string) {
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user) return;
    await supabase.from("community_posts").delete().eq("id", postId);
    void loadData(user, channel);
  }

  async function deleteComment(commentId: string) {
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user) return;
    await supabase.from("community_comments").delete().eq("id", commentId);
    void loadData(user, channel);
  }

  const commentsByPost = new Map<string, Comment[]>();
  for (const comment of comments) {
    const list = commentsByPost.get(comment.post_id) ?? [];
    list.push(comment);
    commentsByPost.set(comment.post_id, list);
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Community
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          You do not walk this alone. You are safe while changing.
        </p>
        <PortalNav />
      </header>

      <div className="mt-8 flex justify-center gap-2">
        {(
          [
            { key: "general", label: "Community" },
            { key: "retention", label: "Retention Room" },
          ] as { key: Channel; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => switchChannel(tab.key)}
            className={
              channel === tab.key
                ? "rounded-full border border-amber-500/60 bg-amber-500/10 px-4 py-1.5 text-sm font-medium text-amber-200"
                : "rounded-full border border-zinc-800 bg-zinc-900/60 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE ROOM...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The community is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            The room opens shortly — no action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && retentionLocked && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The Retention Room is for Retention Tier members
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            This is the room that keeps you connected after the program —
            ongoing support, straight from mrwonderfulhim. The Retention
            Tier opens it.
          </p>
          <a
            href="https://thewonderfulyou.square.site"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            See the Retention Tier in the store
          </a>
        </section>
      )}

      {loadState === "ready" && !retentionLocked && (
        <div className="mt-8 pb-16">
          {channel === "retention" && (
            <Link
              href="/portal/soar"
              className="mb-6 block rounded-2xl border border-amber-500/50 bg-amber-500/5 p-5 text-center transition hover:bg-amber-500/10"
            >
              <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
                Retention Tier · SOAR Method™
              </p>
              <p className="mt-1.5 text-base font-medium text-zinc-100">
                SOAR Into 17 Questions™ — The Breakthrough Experience
              </p>
              <p className="mt-1 text-sm text-zinc-300">
                Seventeen questions. Four movements. One honest session,
                held in this tier.
              </p>
              <p className="mt-2.5 text-sm font-medium text-amber-300">
                Enter the session →
              </p>
            </Link>
          )}
          <form
            onSubmit={handlePost}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
          >
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={3}
              required
              placeholder={
                channel === "retention"
                  ? "Share where the reset is holding — or where it is hard."
                  : "Share a win, a hard moment, or a word for someone behind you."
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
            />
            <button
              type="submit"
              disabled={posting || !draft.trim()}
              className="mt-3 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {posting ? "Posting..." : "Post"}
            </button>
            {message && (
              <p className="mt-3 text-sm text-amber-200">{message}</p>
            )}
          </form>

          <div className="mt-6 space-y-4">
            {posts.length === 0 && (
              <p className="text-center text-sm text-zinc-500">
                Nothing here yet — the first voice in the room could be
                yours.
              </p>
            )}
            {posts.map((post) => (
              <article
                key={post.id}
                className={
                  post.pinned
                    ? "rounded-2xl border border-amber-500/50 bg-amber-500/5 p-5"
                    : isWondrissa(names, post.author_id)
                      ? "rounded-2xl border border-amber-500/40 bg-amber-500/5 p-5"
                      : "rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <MemberAvatar
                      profile={profiles.get(post.author_id)}
                      size="sm"
                      link={profiles.has(post.author_id)}
                    />
                    <p className="text-sm font-medium text-zinc-200">
                      {isWondrissa(names, post.author_id) ? (
                        <>
                          <Link
                            href={`/portal/members/${post.author_id}`}
                            className="font-semibold text-amber-200 transition hover:text-amber-100"
                          >
                            Wondrissa
                          </Link>
                          <span className="ml-2 rounded-full border border-amber-500/60 bg-amber-500/10 px-2 py-0.5 text-[11px] tracking-wide text-amber-200 uppercase">
                            ✨ Wonder OS Guide
                          </span>
                        </>
                      ) : (
                        <Link
                          href={`/portal/members/${post.author_id}`}
                          className="transition hover:text-amber-200"
                        >
                          {byline(names, post.author_id)}
                        </Link>
                      )}
                      {post.pinned && (
                        <span className="ml-2 rounded-full border border-amber-500/60 px-2 py-0.5 text-[11px] tracking-wide text-amber-200 uppercase">
                          Pinned
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="text-xs text-zinc-500">
                    {formatWhen(post.created_at)}
                  </p>
                </div>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-zinc-200">
                  {post.body}
                </p>

                {(isAdmin || post.author_id === user?.id) && (
                  <div className="mt-3 flex gap-3 text-xs">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void togglePin(post)}
                        className="text-amber-300 transition hover:text-amber-200"
                      >
                        {post.pinned ? "Unpin" : "Pin"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deletePost(post.id)}
                      className="text-zinc-500 transition hover:text-zinc-300"
                    >
                      Delete
                    </button>
                  </div>
                )}

                <div className="mt-4 border-t border-zinc-800 pt-3">
                  <ul className="space-y-2.5">
                    {(commentsByPost.get(post.id) ?? []).map((comment) => (
                      <li key={comment.id} className="text-sm">
                        <span className="mr-1.5 inline-block align-middle">
                          <MemberAvatar
                            profile={profiles.get(comment.author_id)}
                            size="sm"
                            link={profiles.has(comment.author_id)}
                          />
                        </span>
                        <Link
                          href={`/portal/members/${comment.author_id}`}
                          className="font-medium text-zinc-300 transition hover:text-amber-200"
                        >
                          {byline(names, comment.author_id)}
                        </Link>{" "}
                        <span className="text-zinc-500">
                          · {formatWhen(comment.created_at)}
                        </span>
                        <p className="mt-0.5 whitespace-pre-wrap text-zinc-300">
                          {comment.body}
                        </p>
                        {(isAdmin || comment.author_id === user?.id) && (
                          <button
                            type="button"
                            onClick={() => void deleteComment(comment.id)}
                            className="mt-0.5 text-xs text-zinc-500 transition hover:text-zinc-300"
                          >
                            Delete
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  <form
                    onSubmit={(event) => void handleComment(event, post.id)}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      value={commentDrafts[post.id] ?? ""}
                      onChange={(event) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: event.target.value,
                        }))
                      }
                      placeholder="Add a comment..."
                      className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
                    />
                    <button
                      type="submit"
                      disabled={!commentDrafts[post.id]?.trim()}
                      className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Comment
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>

          <footer className="mt-10 text-center">
            <p className="text-sm text-zinc-300 italic">
              You were never lost. Only forgotten. Remember who you are.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
