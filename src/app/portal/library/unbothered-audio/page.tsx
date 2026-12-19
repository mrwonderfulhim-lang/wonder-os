"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  STORE_URL,
  UNBOTHERED_AUDIO_PRODUCT_KEY,
  UNBOTHERED_COVER_URL,
} from "@/lib/products";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";

/**
 * The Unbothered Audio Experience ($47) — UNBOTHERED, spoken, part
 * of The Unbothered Suite (created Dec 19, 2026 at the price the
 * author's own manuscript carries).
 *
 * The audio files are produced separately and their in-app hosting
 * lands with them; until then this page is the product's home in
 * the library and deliberately carries NO players — a player that
 * points at nothing is worse than none. Owners see their ownership
 * confirmed; everyone else sees the standard locked state with the
 * cover, the price and the store link. Access is entitlement-gated
 * like the other paid products: a member needs an
 * `audio-unbothered` entitlement row (Square purchase via the
 * webhook, or a manual grant).
 */
export default function UnbotheredAudioPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      const user: User | null = data.user;
      if (!user) {
        setLoadState("setup");
        return;
      }
      const { data: rows, error } = await supabase
        .from("entitlements")
        .select("product_key, expires_at")
        .eq("user_id", user.id)
        .eq("product_key", UNBOTHERED_AUDIO_PRODUCT_KEY);
      if (cancelled) return;
      if (error) {
        setLoadState("setup");
        return;
      }
      const now = Date.now();
      const owned = (rows ?? []).some(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
      );
      setLoadState(owned ? "ready" : "locked");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Unbothered Suite
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          The Unbothered Audio Experience
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          UNBOTHERED, spoken. By mrwonderfulhim™.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE AUDIO EXPERIENCE...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The Audio Experience lives in your library
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to see it here — it belongs to members who own it.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            Self-worth isn&apos;t found. It&apos;s remembered.
          </p>
        </section>
      )}

      {(loadState === "locked" || loadState === "ready") && (
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={UNBOTHERED_COVER_URL}
              alt="UNBOTHERED — cover"
              className="w-44 shrink-0 rounded-lg border border-zinc-800 shadow-lg"
            />
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                The Unbothered Suite
              </p>
              <h2 className="mt-2 text-xl font-medium text-zinc-100">
                The Unbothered Audio Experience
              </h2>
              <p className="mt-1 text-sm text-zinc-400">by mrwonderfulhim™</p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                The ten principles and The Unbothered Protocol as a guided
                listening experience — the book carried in the ear, and
                the morning and evening practice spoken aloud, the way
                the practice was built to be heard.
              </p>
              {loadState === "locked" ? (
                <>
                  <p className="mt-4 text-lg font-semibold text-amber-200">
                    $47
                  </p>
                  <a
                    href={STORE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                  >
                    Get it in the store
                  </a>
                  <p className="mt-3 text-xs text-zinc-500">
                    Once it&apos;s yours, this page is its home in your
                    library.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-4 text-sm font-medium text-emerald-300">
                    ✓ The Audio Experience is yours.
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                    Your listening files are delivered to the email on
                    your account — and the in-app listening room opens
                    here as soon as the audio lands in the app.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      <p className="pt-10 text-center">
        <Link
          href="/portal/library"
          className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
        >
          ← Back to My Library
        </Link>
      </p>

      <footer className="pt-6 pb-16 text-center">
        <p className="text-sm text-zinc-300 italic">
          Peace is a skill. Not luck.
        </p>
      </footer>
    </main>
  );
}
