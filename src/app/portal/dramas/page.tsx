"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { resolveUserRole } from "@/lib/portal";
import { STORE_URL } from "@/lib/products";
import {
  DRAMAS_AUTHOR,
  DRAMAS_CREDENTIALS_LINE,
  EMZ_SERIES,
  SEER_SERIES,
} from "@/lib/dramas";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";

export default function DramasPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(async ({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        setLoadState("setup");
        return;
      }

      // Retention gate — the same entitlement check SOAR and the
      // Retention Room use (product_key 'retention-49', not expired),
      // with the admin bypass the community page applies.
      const [role, entitlementResult] = await Promise.all([
        resolveUserRole(supabase, data.user),
        supabase
          .from("entitlements")
          .select("product_key, expires_at")
          .eq("user_id", data.user.id)
          .eq("product_key", "retention-49"),
      ]);
      if (cancelled) return;
      const now = Date.now();
      const hasRetention = (
        (entitlementResult.data ?? []) as { expires_at: string | null }[]
      ).some(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
      );
      setLoadState(!hasRetention && role !== "admin" ? "locked" : "ready");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          Retention Tier · Dramas
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          The Drama Room
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          The stories of The Wonder™, on screen — by {DRAMAS_AUTHOR}™
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          RAISING THE CURTAIN...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The dramas live in your portal
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to watch — the Drama Room opens in the app for
            Retention Tier members.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "locked" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
            Retention Tier
          </p>
          <h2 className="mt-3 text-xl font-medium text-amber-100">
            The Drama Room is a Retention Tier experience
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-300">
            EMZ DOMAIN and the stories that follow it play here first —
            every episode, inside the app, for Retention Tier members.
            The tier also carries the Retention Room, SOAR Into 17
            Questions™, and continued support from mrwonderfulhim™.
          </p>
          <a
            href={STORE_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-block rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            See the Retention Tier in the store
          </a>
          <p className="mx-auto mt-6 max-w-lg text-xs leading-relaxed text-zinc-500">
            mrwonderfulhim™ — {DRAMAS_CREDENTIALS_LINE}
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="pb-16">
          <section className="mt-10">
            <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
              Now playing
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50">
              {EMZ_SERIES.title}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
              {EMZ_SERIES.tagline}
            </p>

            <div className="mt-6 space-y-6">
              {EMZ_SERIES.episodes.map((episode) => (
                <article
                  key={episode.number}
                  className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60"
                >
                  <video
                    controls
                    preload="metadata"
                    playsInline
                    poster={episode.posterUrl}
                    src={episode.videoUrl}
                    className="aspect-[9/16] max-h-[70vh] w-full bg-black object-contain"
                  />
                  <div className="p-5">
                    <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
                      {episode.label}
                    </p>
                    <h3 className="mt-1.5 text-lg font-medium text-zinc-100">
                      {episode.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                      {episode.logline}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="mt-12">
            <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
              Now playing
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50">
              {SEER_SERIES.title}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
              {SEER_SERIES.tagline}
            </p>

            <div className="mt-6 space-y-6">
              {SEER_SERIES.episodes.map((episode) => (
                <article
                  key={episode.number}
                  className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60"
                >
                  <video
                    controls
                    preload="metadata"
                    playsInline
                    poster={episode.posterUrl}
                    src={episode.videoUrl}
                    className="aspect-[9/16] max-h-[70vh] w-full bg-black object-contain"
                  />
                  <div className="p-5">
                    <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
                      {episode.label}
                    </p>
                    <h3 className="mt-1.5 text-lg font-medium text-zinc-100">
                      {episode.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                      {episode.logline}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-4 inline-block rounded-full border border-zinc-700 px-3 py-1 text-xs font-medium text-zinc-300">
              Episode 1 is in production — new episodes land here first
            </p>
          </section>

          <p className="pt-10 text-center">
            <Link
              href="/portal/community"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to the Community &amp; Retention Room
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}
