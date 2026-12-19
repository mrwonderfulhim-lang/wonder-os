"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  formatWhen,
  memberName,
  memberSince,
  type MemberProfile,
} from "@/lib/social";
import { PortalNav } from "@/components/PortalNav";
import { MemberAvatar } from "@/components/MemberAvatar";
import { SocialActions } from "@/components/SocialActions";
import { useSocialGraph } from "@/components/useSocialGraph";

type LoadState = "loading" | "ready" | "setup" | "missing";

interface MemberPost {
  id: string;
  body: string;
  channel: string;
  pinned: boolean;
  created_at: string;
}

export default function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [posts, setPosts] = useState<MemberPost[]>([]);
  const graph = useSocialGraph(user);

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
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user) void graph.load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (graph.failed) {
      setLoadState("setup");
      return;
    }
    if (!graph.ready) return;
    const found = graph.profiles.some((p) => p.id === id);
    setLoadState(found ? "ready" : "missing");
  }, [graph.failed, graph.ready, graph.profiles, id]);

  // Their community posts (RLS already limits these to channels the
  // viewer may read — general for everyone, retention for members).
  useEffect(() => {
    if (!user || loadState !== "ready") return;
    const supabase = getSupabaseAuthClient();
    if (!supabase) return;
    let cancelled = false;
    supabase
      .from("community_posts")
      .select("id, body, channel, pinned, created_at")
      .eq("author_id", id)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (!cancelled) setPosts((data ?? []) as MemberPost[]);
      });
    return () => {
      cancelled = true;
    };
  }, [user, loadState, id]);

  const profile: MemberProfile | undefined = useMemo(
    () => graph.profiles.find((p) => p.id === id),
    [graph.profiles, id],
  );

  const followers = graph.followersOf(id);
  const following = graph.followingOf(id);
  const friends = graph.friendsOf(id);
  const byId = useMemo(
    () => new Map(graph.profiles.map((p) => [p.id, p])),
    [graph.profiles],
  );

  function memberList(ids: string[]) {
    if (ids.length === 0)
      return <p className="text-sm text-zinc-500">None yet.</p>;
    return (
      <ul className="flex flex-wrap gap-2">
        {ids.map((memberId) => {
          const member = byId.get(memberId);
          if (!member) return null;
          return (
            <li key={memberId}>
              <Link
                href={`/portal/members/${memberId}`}
                className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/60 py-1 pr-3 pl-1 text-sm text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              >
                <MemberAvatar profile={member} size="sm" />
                {memberName(member)}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING PROFILE...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Profiles are being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            This page opens shortly — no action needed from you.
          </p>
        </section>
      )}

      {loadState === "missing" && (
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center">
          <h2 className="text-lg font-medium text-zinc-100">
            That member could not be found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            They may have stepped away. The rest of the family is in the
            directory.
          </p>
          <Link
            href="/portal/members"
            className="mt-4 inline-block rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            Back to Members
          </Link>
        </section>
      )}

      {loadState === "ready" && profile && user && (
        <div className="mt-8 pb-16">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <div className="flex flex-col items-center text-center">
              <MemberAvatar profile={profile} size="lg" />
              <h1 className="mt-4 text-2xl font-semibold tracking-tight text-amber-50">
                {memberName(profile)}
              </h1>
              <p className="mt-1 text-xs tracking-wide text-zinc-500 uppercase">
                Member since {memberSince(profile.created_at)}
                {profile.location ? ` · ${profile.location}` : ""}
              </p>
              {profile.bio && (
                <p className="mt-3 max-w-md text-sm leading-relaxed whitespace-pre-wrap text-zinc-300">
                  {profile.bio}
                </p>
              )}
              <div className="mt-4 flex gap-6 text-center">
                <div>
                  <p className="text-lg font-semibold text-zinc-100">
                    {followers.length}
                  </p>
                  <p className="text-[11px] tracking-wide text-zinc-500 uppercase">
                    Followers
                  </p>
                </div>
                <div>
                  <p className="text-lg font-semibold text-zinc-100">
                    {following.length}
                  </p>
                  <p className="text-[11px] tracking-wide text-zinc-500 uppercase">
                    Following
                  </p>
                </div>
                <div>
                  <p className="text-lg font-semibold text-zinc-100">
                    {friends.length}
                  </p>
                  <p className="text-[11px] tracking-wide text-zinc-500 uppercase">
                    Friends
                  </p>
                </div>
              </div>
              <div className="mt-5">
                {profile.id === user.id ? (
                  <Link
                    href="/portal/profile"
                    className="inline-block rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-500"
                  >
                    Edit my profile
                  </Link>
                ) : (
                  <SocialActions
                    user={user}
                    target={profile}
                    graph={graph}
                    showBlock
                  />
                )}
              </div>
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-base font-medium text-zinc-100">Friends</h2>
            <div className="mt-3">{memberList(friends)}</div>
            <h2 className="mt-6 text-base font-medium text-zinc-100">
              Followers
            </h2>
            <div className="mt-3">
              {memberList(followers.map((f) => f.follower_id))}
            </div>
            <h2 className="mt-6 text-base font-medium text-zinc-100">
              Following
            </h2>
            <div className="mt-3">
              {memberList(following.map((f) => f.following_id))}
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-base font-medium text-zinc-100">
              In the Community
            </h2>
            {posts.length === 0 && (
              <p className="mt-3 text-sm text-zinc-500">
                Nothing shared in the Community yet.
              </p>
            )}
            <ul className="mt-3 space-y-3">
              {posts.map((post) => (
                <li
                  key={post.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                >
                  <p className="text-xs text-zinc-500">
                    {post.channel === "retention"
                      ? "Retention Room"
                      : "Community"}{" "}
                    · {formatWhen(post.created_at)}
                    {post.pinned ? " · Pinned" : ""}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-zinc-200">
                    {post.body}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <p className="mt-6 text-center">
            <Link
              href="/portal/members"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to Members
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}
