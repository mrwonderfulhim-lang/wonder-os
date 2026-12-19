"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  COUPLES_CALM_COVER_URL,
  COUPLES_CALM_PRODUCT_KEY,
  STORE_URL,
} from "@/lib/products";
import {
  CALM_CARDS,
  CALM_CATEGORIES,
  calmCategory,
  type CalmCard,
  type CalmCategoryKey,
} from "@/lib/couplesCalmContent";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";
type Filter = "all" | CalmCategoryKey;

const DECK_DESCRIPTION =
  "52 cards for connection, regulation & repair in under 5 minutes. " +
  "Regulation first, conversation second. Four color-coded categories: " +
  "Regulate, Reveal, Repair, Reconnect.";

/**
 * The Couples Calm Card Deck — the in-app card experience.
 *
 * 52 cards by mrwonderfulhim™ (The Wonderful YOU), 13 in each of the
 * four color-coded categories — REGULATE (green), REVEAL (blue),
 * REPAIR (gold), RECONNECT (red) — plus a how-to-use intro card.
 * Access is entitlement-gated like the other paid products: a member
 * needs a `deck-couples-calm` entitlement row (Square purchase via the
 * webhook, or a manual grant). Members without it see the locked state
 * with the store link. Entitled members get one card at a time with
 * swipe / button navigation, a category filter, a card jump list, and
 * a random draw — the digital format the author's deck doc asks for.
 */
export default function CouplesCalmPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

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
        .eq("product_key", COUPLES_CALM_PRODUCT_KEY);
      if (cancelled) return;
      if (error) {
        setLoadState("setup");
        return;
      }
      const now = Date.now();
      const owned = (rows ?? []).some(
        (row) =>
          !row.expires_at || new Date(row.expires_at).getTime() > now,
      );
      setLoadState(owned ? "ready" : "locked");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const sequence = useMemo<CalmCard[]>(
    () =>
      filter === "all"
        ? CALM_CARDS
        : CALM_CARDS.filter((card) => card.category === filter),
    [filter],
  );
  const safeIndex = Math.min(index, Math.max(0, sequence.length - 1));
  const card = sequence[safeIndex];

  const goTo = (idx: number) => {
    setIndex(Math.max(0, Math.min(sequence.length - 1, idx)));
  };

  const chooseFilter = (next: Filter) => {
    setFilter(next);
    setIndex(0);
  };

  const drawRandom = () => {
    const playable = CALM_CARDS.filter((c) => c.category !== "intro");
    const pick = playable[Math.floor(Math.random() * playable.length)];
    setFilter("all");
    setIndex(CALM_CARDS.findIndex((c) => c.id === pick.id));
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 48) return;
    goTo(delta < 0 ? safeIndex + 1 : safeIndex - 1);
  };

  const cardMeta =
    card && card.category !== "intro" ? calmCategory(card.category) : null;

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Wonderful YOU
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Couples Calm Card Deck
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          52 cards for connection, regulation &amp; repair in under 5
          minutes.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          SHUFFLING THE DECK...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The deck lives in your library
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to play the deck here — it opens in the app for
            members who own it.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You are safe while changing.
          </p>
        </section>
      )}

      {loadState === "locked" && (
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={COUPLES_CALM_COVER_URL}
              alt="Couples Calm Card Deck — cover"
              className="w-44 shrink-0 rounded-lg border border-zinc-800 shadow-lg"
            />
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                The Wonderful YOU
              </p>
              <h2 className="mt-2 text-xl font-medium text-zinc-100">
                Couples Calm Card Deck
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                by mrwonderfulhim™
              </p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                {DECK_DESCRIPTION}
              </p>
              <p className="mt-4 text-lg font-semibold text-amber-200">
                $29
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
                Once it&apos;s yours, the whole deck opens right here —
                draw a card a day, or jump to the category the moment
                calls for.
              </p>
            </div>
          </div>
        </section>
      )}

      {loadState === "ready" && card && (
        <div className="mt-10 pb-16">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => chooseFilter("all")}
              className={
                filter === "all"
                  ? "rounded-full border border-amber-400 bg-amber-400 px-4 py-1.5 text-xs font-semibold text-black"
                  : "rounded-full border border-zinc-700 px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-500"
              }
            >
              Full deck
            </button>
            {CALM_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => chooseFilter(cat.key)}
                className={
                  filter === cat.key
                    ? `rounded-full border px-4 py-1.5 text-xs font-semibold ${cat.chipClass}`
                    : "rounded-full border border-zinc-700 px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-500"
                }
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={drawRandom}
              className="rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
            >
              🎲 Draw a random card
            </button>
          </div>

          <label className="mx-auto mt-6 block w-full max-w-md">
            <span className="sr-only">Jump to a card</span>
            <select
              value={card.id}
              onChange={(e) =>
                goTo(sequence.findIndex((c) => c.id === e.target.value))
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
            >
              {sequence.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.category === "intro"
                    ? "Intro — How to Use This Deck"
                    : `${calmCategory(c.category).label} ${c.number} — ${c.title}`}
                </option>
              ))}
            </select>
          </label>

          <article
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className="mx-auto mt-8 w-full max-w-xl overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/70 shadow-2xl"
          >
            <div
              className={`h-3 w-full ${cardMeta ? cardMeta.bandClass : "bg-amber-400"}`}
            />
            <div className="px-6 py-8 sm:px-10">
              <div className="flex items-center justify-between gap-3">
                <span
                  className={
                    cardMeta
                      ? `rounded-full border px-3 py-1 text-[0.65rem] font-semibold tracking-[0.2em] uppercase ${cardMeta.chipClass}`
                      : "rounded-full border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-[0.65rem] font-semibold tracking-[0.2em] text-amber-200 uppercase"
                  }
                >
                  {cardMeta ? cardMeta.label : "Start here"}
                </span>
                <span className="text-xs text-zinc-500">
                  {cardMeta
                    ? `Card ${card.number} of 13`
                    : "The intro card"}
                </span>
              </div>
              {cardMeta && (
                <p className="mt-2 text-xs text-zinc-500 italic">
                  {cardMeta.tagline}
                </p>
              )}
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
                {card.title}
              </h2>
              <div className="mt-5 space-y-4">
                {card.body.map((para, i) => (
                  <p
                    key={i}
                    className="text-[1.05rem] leading-relaxed text-zinc-200"
                  >
                    {para}
                  </p>
                ))}
              </div>
              <p className="mt-8 border-t border-zinc-800 pt-4 text-center text-xs text-zinc-500">
                Couples Calm — by mrwonderfulhim™ · The Wonderful YOU
              </p>
            </div>
          </article>

          <nav className="mx-auto mt-8 flex w-full max-w-xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              disabled={safeIndex === 0}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>
            <span className="text-xs text-zinc-500">
              {safeIndex + 1} of {sequence.length}
              {filter !== "all" ? ` · ${calmCategory(filter).label}` : ""}
            </span>
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              disabled={safeIndex === sequence.length - 1}
              className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </nav>

          <p className="pt-10 text-center">
            <Link
              href="/portal/library"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to My Library
            </Link>
          </p>

          <footer className="pt-6 text-center">
            <p className="text-sm text-zinc-300 italic">
              Regulation first, conversation second. You are safe while
              changing.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
