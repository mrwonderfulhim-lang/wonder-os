"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  ACADEMY_PASS_PRODUCT_KEY,
  RETENTION_PRODUCT_KEY,
} from "@/lib/products";
import {
  AI_SIDE_HUSTLE_PRODUCT_KEY,
  AI_SIDE_HUSTLE_SECTIONS,
  type AiSideHustleBlock,
} from "@/lib/aiSideHustleContent";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";

/** Render the lessons' inline markdown: **bold** and *italic*. */
function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("***") && part.endsWith("***")) {
      return (
        <strong key={i} className="font-semibold text-zinc-100">
          <em>{part.slice(3, -3)}</em>
        </strong>
      );
    }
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

function Block({ block }: { block: AiSideHustleBlock }) {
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
 * The AI Side Hustle — the beginner course on using AI tools like
 * ChatGPT to start a digital side hustle (owner's build order,
 * Dec 29, 2026). Five modules around the key formula
 * AI + Niche + Problem + Distribution = Income, with the business
 * stack (positioning, packages, proposals, onboarding) in Module 4
 * and Wonder Press™ as the running real-world example.
 *
 * Access follows the Wonder Academy B split: the Academy Pass
 * (`academy-pass`), Retention (`retention-49`), or the course's own
 * key (`course-ai-side-hustle`) opens it.
 */
export default function AiSideHustleCoursePage() {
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
          AI_SIDE_HUSTLE_PRODUCT_KEY,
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

  const section = AI_SIDE_HUSTLE_SECTIONS[sectionIdx];
  const partGroups = useMemo(() => {
    const groups: { part: string; indices: number[] }[] = [];
    AI_SIDE_HUSTLE_SECTIONS.forEach((sec, i) => {
      const last = groups[groups.length - 1];
      if (last && last.part === sec.part) last.indices.push(i);
      else groups.push({ part: sec.part, indices: [i] });
    });
    return groups;
  }, []);

  const goTo = (idx: number) => {
    setSectionIdx(
      Math.max(0, Math.min(AI_SIDE_HUSTLE_SECTIONS.length - 1, idx)),
    );
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          Wonder Academy · Business & AI
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          The AI Side Hustle
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          AI + Niche + Problem + Distribution = Income. By
          mrwonderfulhim™.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE COURSE...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The AI Side Hustle lives in your library
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to enter the course here — it opens in the app for
            members with access.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "locked" && (
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
              Wonder Academy · Business & AI
            </p>
            <h2 className="mt-2 text-xl font-medium text-zinc-100">
              The AI Side Hustle — from ChatGPT to clients
            </h2>
            <p className="mt-1 text-sm text-zinc-400">by mrwonderfulhim™</p>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zinc-300">
              A beginner-friendly course in five simple modules: pick
              a niche, find the problem worth paying for, build the
              offer with AI doing the heavy lifting, set up the
              business stack — positioning, packages, proposals,
              onboarding — and run the distribution engine that turns
              it into income. Taught from a real business running the
              same formula: Wonder Press™.
            </p>
            <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/portal/academy"
                className="inline-block rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Open it with the Academy Pass
              </Link>
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              The Academy Pass ($19.99/mo) and the Retention Tier open
              every Academy course, this one included. No income
              promises — a machine, taught honestly, that pays the
              people who run it.
            </p>
          </div>
        </section>
      )}

      {loadState === "ready" && section && (
        <div className="mt-10 pb-16">
          <div className="flex flex-col items-center gap-4">
            <label className="w-full max-w-md text-center">
              <span className="sr-only">Choose a module</span>
              <select
                value={sectionIdx}
                onChange={(e) => goTo(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
              >
                {partGroups.map((group) => (
                  <optgroup key={group.part} label={group.part}>
                    {group.indices.map((i) => (
                      <option
                        key={AI_SIDE_HUSTLE_SECTIONS[i].id}
                        value={i}
                      >
                        {AI_SIDE_HUSTLE_SECTIONS[i].label}
                        {AI_SIDE_HUSTLE_SECTIONS[i].title
                          ? ` — ${AI_SIDE_HUSTLE_SECTIONS[i].title}`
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
              {AI_SIDE_HUSTLE_SECTIONS.length}
            </span>
            <button
              type="button"
              onClick={() => goTo(sectionIdx + 1)}
              disabled={sectionIdx === AI_SIDE_HUSTLE_SECTIONS.length - 1}
              className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </nav>

          <p className="pt-10 text-center">
            <Link
              href="/portal/academy"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to the Academy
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
