"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { STORE_URL } from "@/lib/products";
import { COURSES, courseIsOpen } from "@/lib/courses";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "setup";

export default function AcademyPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [heldKeys, setHeldKeys] = useState<ReadonlySet<string>>(new Set());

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
      const u: User | null = data.user;
      if (!u) {
        setLoadState("setup");
        return;
      }
      setUser(u);
      const { data: rows, error } = await supabase
        .from("entitlements")
        .select("product_key, expires_at")
        .eq("user_id", u.id);
      if (cancelled) return;
      if (error) {
        setLoadState("setup");
        return;
      }
      const now = Date.now();
      const keys = new Set<string>();
      for (const row of rows ?? []) {
        if (!row.expires_at || new Date(row.expires_at).getTime() > now) {
          keys.add(row.product_key as string);
        }
      }
      setHeldKeys(keys);
      setLoadState("ready");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const hasPass = heldKeys.has("academy-pass");
  const hasRetention = heldKeys.has("retention-49");
  const openCount = COURSES.filter(
    (c) => !c.blueprint && courseIsOpen(c, heldKeys),
  ).length;
  const liveCourseCount = COURSES.filter((c) => !c.blueprint).length;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16">
      <PortalNav />
      <header className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-200">
          Wonder Academy
        </p>
        <h1 className="mt-2 font-serif text-3xl text-zinc-50">
          Learn at your own pace. Finish with proof.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-300">
          Every course in the Academy — the lessons, the audio, the
          workbooks — in one place. The Academy Pass ($19.99/mo) opens
          every course; the Retention Tier ($49/mo) opens the Academy
          plus the premium rooms. Owning a book outright opens its
          course forever, pass or no pass.
        </p>
      </header>

      {loadState === "loading" && (
        <p className="mt-8 text-sm text-zinc-400">Opening the Academy…</p>
      )}
      {loadState === "setup" && (
        <p className="mt-8 text-sm text-zinc-400">
          Sign in to see your courses.
        </p>
      )}

      {loadState === "ready" && (
        <>
          <section className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
            <p className="text-sm text-zinc-200">
              {hasRetention
                ? "Retention Tier held — the whole Academy is open to you, plus the premium rooms below."
                : hasPass
                  ? "Academy Pass held — every course below is open to you."
                  : `You hold ${openCount} of ${liveCourseCount} courses outright. The Academy Pass opens them all.`}
            </p>
            {!hasPass && !hasRetention && (
              <p className="mt-2 text-sm">
                <a
                  href="https://square.link/u/2iASkl9j"
                  className="font-semibold text-amber-200 underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  Get the Academy Pass — $19.99/mo via Square →
                </a>{" "}
                <a
                  href="https://whop.com/the-wonderful-you/wonder-academy-pass"
                  className="font-semibold text-amber-200 underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  or on Whop →
                </a>{" "}
                (On the Square page, choose the Subscription option —
                monthly, cancel anytime.)
              </p>
            )}
          </section>

          <section className="mt-8 space-y-4">
            {COURSES.map((course) => {
              const open = courseIsOpen(course, heldKeys);
              return (
                <article
                  key={course.key}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-serif text-xl text-zinc-50">
                      {course.title}
                    </h2>
                    <span
                      className={
                        course.blueprint
                          ? "text-xs font-semibold uppercase tracking-widest text-amber-200"
                          : open
                            ? "text-xs font-semibold uppercase tracking-widest text-emerald-300"
                            : "text-xs font-semibold uppercase tracking-widest text-zinc-500"
                      }
                    >
                      {course.blueprint
                        ? "Blueprint — in production"
                        : open
                          ? "Open"
                          : "Locked"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                    {course.tagline}
                  </p>
                  <p className="mt-2 text-xs tracking-widest text-zinc-500">
                    {course.lessons}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {course.rooms.map((room) =>
                      open || course.blueprint ? (
                        <Link
                          key={room.href}
                          href={room.href}
                          className="rounded-lg border border-amber-200/40 px-3 py-2 text-sm font-medium text-amber-100"
                        >
                          {room.label} →
                        </Link>
                      ) : (
                        <a
                          key={room.href}
                          href={STORE_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-zinc-800 px-3 py-2 text-sm text-zinc-400"
                        >
                          {room.label} — at the store →
                        </a>
                      ),
                    )}
                  </div>
                </article>
              );
            })}
          </section>

          <section className="mt-10 rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-200">
              The premium rooms — Retention Tier
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              The Intensive — the 4-week audio-directed program run by
              the guide agent — SOAR Into 17 Questions, and the Drama
              Room live in the Retention Tier, above the Academy.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/portal/intensive"
                className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200"
              >
                The Intensive →
              </Link>
              <Link
                href="/portal/soar"
                className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200"
              >
                SOAR →
              </Link>
              <Link
                href="/portal/dramas"
                className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200"
              >
                Drama Room →
              </Link>
            </div>
          </section>

          <p className="mt-8 text-xs leading-relaxed text-zinc-500">
            By mrwonderfulhim™ — Ordained Minister · Master Life Coach ·
            Master NLP · Master Breathwork Coach · IICT Accreditation ·
            CCE ICF International Accreditation · AI and Automation
            Masters Certification. Final checks and completion
            certificates arrive in the Academy&apos;s next phase — the
            courses themselves are open now.
          </p>
        </>
      )}
    </main>
  );
}
