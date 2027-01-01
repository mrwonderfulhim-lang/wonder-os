"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";

interface CreditPack {
  key: string;
  label: string;
  credits: number;
  priceLabel: string;
  note: string;
  squareUrl: string;
}

interface CreditState {
  available: boolean;
  unlimited: boolean;
  balance: number | null;
}

interface StudioProjectSummary {
  id: string;
  title: string;
  status: string;
  written_by: string | null;
  runtime_sec: number | null;
  final_video_url: string | null;
  final_poster_url: string | null;
  credits_spent: number;
  created_at: string;
}

interface StudioHomePayload {
  ok: boolean;
  available: boolean;
  access: { allowed: boolean; reason: string };
  credits: CreditState;
  voiceConfigured: boolean;
  costs: { sceneImage: number; voiceLine: number; assembly: number };
  packs: CreditPack[];
  projects: StudioProjectSummary[];
  error?: string;
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Drafting",
  generating: "In production",
  assembling: "Assembling",
  qc_failed: "Needs a fix",
  done: "Finished",
};

export default function WonderStudioPage() {
  const router = useRouter();
  const [payload, setPayload] = useState<StudioHomePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"premise" | "script">("premise");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseAuthClient();
    const { data } = supabase
      ? await supabase.auth.getSession()
      : { data: { session: null } };
    const token = data.session?.access_token;
    if (!token) {
      setError("Sign in to enter the Studio.");
      return;
    }
    const response = await fetch("/api/studio", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = (await response.json()) as StudioHomePayload;
    if (!response.ok || !body.ok) {
      setError(body.error ?? "The Studio could not be reached.");
      return;
    }
    setPayload(body);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createProject() {
    setCreateError(null);
    if (!text.trim()) {
      setCreateError(
        mode === "premise"
          ? "Give the Studio a premise to write from."
          : "Paste the script you want produced.",
      );
      return;
    }
    setCreating(true);
    try {
      const supabase = getSupabaseAuthClient();
      const { data } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null } };
      const token = data.session?.access_token;
      const response = await fetch("/api/studio/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token ?? ""}`,
        },
        body: JSON.stringify({
          title: title.trim() || undefined,
          premise: mode === "premise" ? text.trim() : undefined,
          script: mode === "script" ? text.trim() : undefined,
        }),
      });
      const body = (await response.json()) as {
        ok: boolean;
        error?: string;
        project?: { id: string };
      };
      if (!response.ok || !body.ok || !body.project) {
        setCreateError(body.error ?? "The script desk could not draft that.");
        return;
      }
      router.push(`/portal/studio/${body.project.id}`);
    } finally {
      setCreating(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="text-sm text-red-300">{error}</p>
      </div>
    );
  }
  if (!payload) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="text-sm text-white/60">Opening the Studio…</p>
      </div>
    );
  }

  const finished = payload.projects.filter((p) => p.final_video_url);
  const inProgress = payload.projects.filter((p) => !p.final_video_url);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/80">
          Wonder Studio
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white">
          Your story, on screen.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
          Bring a premise or a finished script. The Studio drafts the
          episode, locks your cast and their voices, paints every scene,
          checks every frame — and hands you a finished vertical drama
          with your name on the end card. Pay per piece: a scene still
          is {payload.costs.sceneImage} credit, a voice line is{" "}
          {payload.costs.voiceLine} credit, the final assembly is{" "}
          {payload.costs.assembly} credits. Drafting, casting and edits
          are always free, and a failed generation never deducts.
        </p>
      </header>

      {!payload.available ? (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-lg font-semibold text-white">
            The Studio is being set up
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/70">
            Wonder Studio&apos;s workbenches are built and the cameras are
            ready — its production tables are the last piece being
            installed. Nothing can be charged until they land, and the
            Studio opens the moment they do.
          </p>
        </section>
      ) : !payload.access.allowed ? (
        <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-6">
          <h2 className="text-lg font-semibold text-white">
            The Studio door opens with Retention
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/70">
            Wonder Studio is a Retention Tier experience, like the Drama
            Room and SOAR. The tier opens the door; your Avatar Credits
            buy the film stock — the same credits, the same packs, shared
            with the Avatar Builder.
          </p>
          <Link
            href="/portal/library"
            className="mt-4 inline-block rounded-full bg-amber-300 px-5 py-2 text-sm font-semibold text-[#171126] transition hover:bg-amber-200"
          >
            See Retention in the Library
          </Link>
        </section>
      ) : (
        <>
          <section className="mb-8 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
            <div>
              <p className="text-xs uppercase tracking-widest text-white/50">
                Avatar Credits
              </p>
              <p className="text-2xl font-bold text-white">
                {payload.credits.unlimited
                  ? "Unlimited"
                  : `${payload.credits.balance ?? 0} available`}
              </p>
            </div>
            {!payload.credits.unlimited && (
              <div className="flex flex-wrap gap-2">
                {payload.packs.map((pack) => (
                  <a
                    key={pack.key}
                    href={pack.squareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/85 transition hover:border-amber-300/50 hover:text-white"
                  >
                    {pack.label} · {pack.credits} credits · {pack.priceLabel}
                  </a>
                ))}
              </div>
            )}
            {!payload.voiceConfigured && (
              <p className="w-full text-xs leading-5 text-amber-200/80">
                Note: Studio voices are being switched on — scripts,
                casting and scene stills work today; voice lines open as
                soon as the voice key is set.
              </p>
            )}
          </section>

          <section className="mb-10 rounded-2xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-lg font-semibold text-white">
              Start an episode
            </h2>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setMode("premise")}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  mode === "premise"
                    ? "bg-amber-300 text-[#171126]"
                    : "border border-white/15 text-white/70 hover:text-white"
                }`}
              >
                From a premise
              </button>
              <button
                type="button"
                onClick={() => setMode("script")}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  mode === "script"
                    ? "bg-amber-300 text-[#171126]"
                    : "border border-white/15 text-white/70 hover:text-white"
                }`}
              >
                From my script
              </button>
            </div>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Episode title (optional — the Studio will name it)"
              maxLength={120}
              className="mt-4 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-amber-300/50 focus:outline-none"
            />
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={mode === "premise" ? 4 : 10}
              maxLength={mode === "premise" ? 1000 : 6000}
              placeholder={
                mode === "premise"
                  ? "A lighthouse keeper who has not spoken in ten years finds a letter that was never sent…"
                  : "Paste your script — scenes, speakers and lines. The Studio breaks it into blocks and keeps your words."
              }
              className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/35 focus:border-amber-300/50 focus:outline-none"
            />
            {createError && (
              <p className="mt-3 text-sm text-red-300">{createError}</p>
            )}
            <button
              type="button"
              onClick={() => void createProject()}
              disabled={creating}
              className="mt-4 rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-[#171126] transition hover:bg-amber-200 disabled:opacity-50"
            >
              {creating
                ? "The script desk is drafting…"
                : "Draft my episode — free"}
            </button>
            <p className="mt-3 text-xs text-white/45">
              You read and edit the full draft before a single credit can
              move. Up to 8 scenes, about 90 seconds of screen time.
            </p>
          </section>

          {finished.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-4 text-lg font-semibold text-white">
                Your finished episodes
              </h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {finished.map((project) => (
                  <article
                    key={project.id}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-white/5"
                  >
                    <video
                      controls
                      preload="metadata"
                      poster={project.final_poster_url ?? undefined}
                      src={project.final_video_url ?? undefined}
                      className="aspect-[9/16] w-full bg-black object-contain"
                    />
                    <div className="p-4">
                      <h3 className="font-semibold text-white">
                        {project.title}
                      </h3>
                      <p className="mt-1 text-xs text-white/50">
                        {project.runtime_sec
                          ? `${Math.round(project.runtime_sec)}s · `
                          : ""}
                        Written by {project.written_by ?? "you"}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <a
                          href={project.final_video_url ?? "#"}
                          download
                          className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                        >
                          Download
                        </a>
                        <Link
                          href={`/portal/studio/${project.id}`}
                          className="rounded-full border border-white/15 px-4 py-1.5 text-xs font-medium text-white/80 transition hover:text-white"
                        >
                          Open project
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {inProgress.length > 0 && (
            <section>
              <h2 className="mb-4 text-lg font-semibold text-white">
                In production
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {inProgress.map((project) => (
                  <Link
                    key={project.id}
                    href={`/portal/studio/${project.id}`}
                    className="rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-amber-300/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-semibold text-white">
                        {project.title}
                      </h3>
                      <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/70">
                        {STATUS_LABELS[project.status] ?? project.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-white/50">
                      {project.credits_spent} credit
                      {project.credits_spent === 1 ? "" : "s"} spent so far
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {payload.projects.length === 0 && (
            <p className="text-sm text-white/50">
              No episodes yet — your first draft above is free.
            </p>
          )}
        </>
      )}
    </div>
  );
}
