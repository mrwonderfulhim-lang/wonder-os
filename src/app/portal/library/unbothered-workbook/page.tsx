"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  STORE_URL,
  UNBOTHERED_COVER_URL,
  UNBOTHERED_WORKBOOK_PRODUCT_KEY,
} from "@/lib/products";
import {
  ACADEMY_PASS_PRODUCT_KEY,
  RETENTION_PRODUCT_KEY,
} from "@/lib/products";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";

/**
 * The Unbothered Workbook ($27) — the working companion to
 * UNBOTHERED, part of The Unbothered Suite (created Dec 19, 2026 at
 * the price the author's own manuscript carries).
 *
 * The workbook's deliverable is a PDF, built separately; this page is
 * the product's home in the library until the in-app reader lands:
 * owners see their ownership confirmed, everyone else sees the
 * standard locked state with the cover, the price and the store
 * link — the same purchase state the library card shows. Access is
 * entitlement-gated like the other paid products: a member needs a
 * `workbook-unbothered` entitlement row (Square purchase via the
 * webhook, or a manual grant).
 */
export default function UnbotheredWorkbookPage() {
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
        .in("product_key", [
          UNBOTHERED_WORKBOOK_PRODUCT_KEY,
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
          The Unbothered Workbook
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          The working companion to UNBOTHERED. By mrwonderfulhim™.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE WORKBOOK...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The Workbook lives in your library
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
                The Unbothered Workbook
              </h2>
              <p className="mt-1 text-sm text-zinc-400">by mrwonderfulhim™</p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                UNBOTHERED was never meant to be admired — it was meant to
                be used. The Workbook puts the book&apos;s practices on
                paper: the state log, the expectation audit, the weekly
                results log, your three non-negotiable standards, the
                truth document, and The Unbothered Protocol tracked day
                by day.
              </p>
              {loadState === "locked" ? (
                <>
                  <p className="mt-4 text-lg font-semibold text-amber-200">
                    $27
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
                    ✓ The Workbook is yours.
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                    Your workbook is delivered as a PDF — check the email
                    on your account for the download, and keep it beside
                    the book. The moves are the work.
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
