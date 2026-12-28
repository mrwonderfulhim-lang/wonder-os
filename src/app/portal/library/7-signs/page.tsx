"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  SEVEN_SIGNS_COVER_URL,
  SEVEN_SIGNS_PRODUCT_KEY,
  STORE_URL,
} from "@/lib/products";
import {
  ACADEMY_PASS_PRODUCT_KEY,
  RETENTION_PRODUCT_KEY,
} from "@/lib/products";
import {
  SEVEN_SIGNS_SECTIONS,
  type SevenSignsBlock,
} from "@/lib/sevenSignsContent";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";

/** Render the manuscript's inline markdown: **bold** and *italic*. */
function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-zinc-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
}

function Block({ block }: { block: SevenSignsBlock }) {
  if (block.t === "hr") {
    return (
      <p className="py-2 text-center tracking-[0.5em] text-amber-500/70">
        · · ·
      </p>
    );
  }
  if (block.t === "list") {
    return (
      <ul className="list-disc space-y-1 pl-6 text-[1.05rem] leading-relaxed text-zinc-200">
        {block.items.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>
    );
  }
  return (
    <p className="text-[1.05rem] leading-relaxed text-zinc-200">
      {renderInline(block.text)}
    </p>
  );
}

/**
 * 7 Signs You're Still in Survival Mode — the in-app reader.
 *
 * By mrwonderfulhim™ (The Heart Reset™ Series — The Wonder™):
 * survival mode looks responsible, high-functioning, reliable — and
 * underneath the performance is a body that never fully unclenches.
 * The book names the seven signs, explains why you can't think your
 * way out, and gives the nervous system reset and the Daily Reset
 * Protocol (11,835 words: Foreword, Chapters 1–10, Afterword, and
 * back matter; $9.99). Access is entitlement-gated exactly like the
 * other paid books: a member needs a `book-7-signs` entitlement row
 * (Square purchase via the webhook, or a manual grant). Members
 * without it see the locked state with the store link — the same
 * purchase state the library card shows.
 */
export default function SevenSignsPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [sectionIdx, setSectionIdx] = useState(0);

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
        .in("product_key", [
          SEVEN_SIGNS_PRODUCT_KEY,
          ACADEMY_PASS_PRODUCT_KEY,
          RETENTION_PRODUCT_KEY,
        ]);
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

  const section = SEVEN_SIGNS_SECTIONS[sectionIdx];
  const partGroups = useMemo(() => {
    const groups: { part: string; indices: number[] }[] = [];
    SEVEN_SIGNS_SECTIONS.forEach((sec, i) => {
      const last = groups[groups.length - 1];
      if (last && last.part === sec.part) last.indices.push(i);
      else groups.push({ part: sec.part, indices: [i] });
    });
    return groups;
  }, []);

  const goTo = (idx: number) => {
    setSectionIdx(
      Math.max(0, Math.min(SEVEN_SIGNS_SECTIONS.length - 1, idx)),
    );
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™ Series
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          7 Signs You&apos;re Still in Survival Mode
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          And How to Finally Reset Your Nervous System. By
          mrwonderfulhim™.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE BOOK...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            7 Signs lives in your library
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to read it here — it opens in the app for members who
            own it.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "locked" && (
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={SEVEN_SIGNS_COVER_URL}
              alt="7 Signs You're Still in Survival Mode — book cover"
              className="w-44 shrink-0 rounded-lg border border-zinc-800 shadow-lg"
            />
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                The Heart Reset™ Series
              </p>
              <h2 className="mt-2 text-xl font-medium text-zinc-100">
                7 Signs You&apos;re Still in Survival Mode
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                by mrwonderfulhim™
              </p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                And How to Finally Reset Your Nervous System. Most
                people think survival mode looks dramatic. It
                doesn&apos;t. It looks responsible, high-functioning,
                reliable — and underneath the performance is a body
                that never fully unclenches. This book names the seven
                signs and gives you the reset.
              </p>
              <p className="mt-4 text-lg font-semibold text-amber-200">
                $9.99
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
                Once it&apos;s yours, it opens right here in the app —
                the Foreword, all ten chapters, and the Daily Reset
                Protocol.
              </p>
            </div>
          </div>
        </section>
      )}

      {loadState === "ready" && section && (
        <div className="mt-10 pb-16">
          <div className="flex flex-col items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={SEVEN_SIGNS_COVER_URL}
              alt="7 Signs You're Still in Survival Mode — book cover"
              className="w-32 rounded-lg border border-zinc-800 shadow-lg"
            />
            <label className="w-full max-w-md text-center">
              <span className="sr-only">Choose a section</span>
              <select
                value={sectionIdx}
                onChange={(e) => goTo(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
              >
                {partGroups.map((group) => (
                  <optgroup key={group.part} label={group.part}>
                    {group.indices.map((i) => (
                      <option
                        key={SEVEN_SIGNS_SECTIONS[i].id}
                        value={i}
                      >
                        {SEVEN_SIGNS_SECTIONS[i].label}
                        {SEVEN_SIGNS_SECTIONS[i].title
                          ? ` — ${SEVEN_SIGNS_SECTIONS[i].title}`
                          : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>

          <article className="mt-10">
            <p className="text-center text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
              {section.part}
            </p>
            <h2 className="mt-3 text-center text-2xl font-semibold tracking-tight text-amber-50">
              {section.label}
            </h2>
            {section.title && (
              <p className="mt-1 text-center text-sm tracking-[0.2em] text-zinc-400 uppercase">
                {section.title}
              </p>
            )}
            <div className="mt-8 space-y-5">
              {section.blocks.map((block, i) => (
                <Block key={i} block={block} />
              ))}
            </div>
          </article>

          <nav className="mt-12 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goTo(sectionIdx - 1)}
              disabled={sectionIdx === 0}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>
            <span className="text-xs text-zinc-500">
              {section.label} · {sectionIdx + 1} of{" "}
              {SEVEN_SIGNS_SECTIONS.length}
            </span>
            <button
              type="button"
              onClick={() => goTo(sectionIdx + 1)}
              disabled={sectionIdx === SEVEN_SIGNS_SECTIONS.length - 1}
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
              Never lost. Only forgotten.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
