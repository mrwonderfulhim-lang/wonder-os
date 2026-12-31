"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { PortalNav } from "@/components/PortalNav";

/**
 * The Avatar Builder (owner's spec, Dec 13, 2026; built Dec 31, 2026).
 *
 * Pick a target — one of the 22 Wonder OS agents, or mrwonderfulhim
 * (personal) — shape the portrait prompt, refine it with the model,
 * and generate a real portrait. Generation happens server-side (the
 * provider key never reaches this page); the chosen image is stored
 * in the app-media bucket and applied to the target immediately, so
 * the agent's Mission Control card shows the portrait instead of the
 * emoji. Earlier generations stay in the target's history strip —
 * click one to put it back on the card.
 */

interface AvatarTarget {
  id: string;
  kind: "agent" | "personal";
  name: string;
  role: string;
  emoji: string;
  color: string;
  defaultPrompt: string;
}

interface AvatarGeneration {
  url: string;
  prompt: string;
  aspectRatio: string;
  createdAt: string;
}

interface AvatarTargetState {
  currentUrl: string | null;
  history: AvatarGeneration[];
}

type Manifest = Record<string, AvatarTargetState>;
type LoadState = "loading" | "ready" | "signed-out" | "setup";

const ASPECTS = ["4:5", "1:1"] as const;

function aspectInPrompt(prompt: string): string | null {
  const match = prompt.match(/--ar\s*(\d+:\d+)/);
  return match ? match[1] : null;
}

function withAspect(prompt: string, aspect: string): string {
  const base = prompt.replace(/--ar\s*\d+:\d+/g, "").trim();
  return `${base} --ar ${aspect}`;
}

export default function AvatarBuilderPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [targets, setTargets] = useState<AvatarTarget[]>([]);
  const [manifest, setManifest] = useState<Manifest>({});
  const [selectedId, setSelectedId] = useState<string>("");
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState<string>("4:5");
  const [refining, setRefining] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const authToken = useCallback(async (): Promise<string | null> => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const loadState_ = useCallback(async () => {
    const token = await authToken();
    if (!token) return;
    const response = await fetch("/api/avatar-builder", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await response.json()) as {
      ok: boolean;
      targets?: AvatarTarget[];
      manifest?: Manifest;
      error?: string;
    };
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Could not load the Avatar Builder");
    }
    const roster = [...(data.targets ?? [])].sort((a, b) =>
      a.kind === b.kind ? 0 : a.kind === "personal" ? -1 : 1,
    );
    setTargets(roster);
    setManifest(data.manifest ?? {});
    if (roster.length > 0) {
      setSelectedId((current) => current || roster[0].id);
    }
  }, [authToken]);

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
        setLoadState("signed-out");
        return;
      }
      setUser(data.user);
      try {
        await loadState_();
        if (!cancelled) setLoadState("ready");
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Could not load the Avatar Builder",
          );
          setLoadState("ready");
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadState_]);

  const selected = targets.find((target) => target.id === selectedId);
  const selectedState: AvatarTargetState = manifest[selectedId] ?? {
    currentUrl: null,
    history: [],
  };

  function selectTarget(target: AvatarTarget) {
    setSelectedId(target.id);
    setPrompt(target.defaultPrompt);
    setAspect(aspectInPrompt(target.defaultPrompt) ?? "4:5");
    setErrorMessage(null);
    setNotice(null);
  }

  // First target selected by the loader gets its default prompt too.
  useEffect(() => {
    if (selected && prompt === "") {
      setPrompt(selected.defaultPrompt);
      setAspect(aspectInPrompt(selected.defaultPrompt) ?? "4:5");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, targets]);

  function chooseAspect(next: string) {
    setAspect(next);
    setPrompt((current) => (current.trim() ? withAspect(current, next) : current));
  }

  async function callApi(
    path: string,
    body: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const token = await authToken();
    if (!token) {
      throw new Error(
        "Your session needs a refresh — sign in again and we'll pick this right back up.",
      );
    }
    const response = await fetch(path, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as Record<string, unknown>;
    if (!response.ok || data.ok !== true) {
      throw new Error(
        typeof data.error === "string"
          ? data.error
          : `Request failed (${response.status})`,
      );
    }
    return data;
  }

  async function refine() {
    if (!prompt.trim() || refining || generating) return;
    setRefining(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const data = await callApi("/api/avatar-builder/refine", { prompt });
      const refined = typeof data.refined === "string" ? data.refined : "";
      if (!refined) throw new Error("Refinement returned no text");
      const effectiveAspect = aspectInPrompt(prompt) ?? aspect;
      setPrompt(withAspect(refined, effectiveAspect));
      setNotice("Prompt refined. Generate when it reads right.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Refinement failed",
      );
    } finally {
      setRefining(false);
    }
  }

  async function generate() {
    if (!selected || !prompt.trim() || generating || refining) return;
    setGenerating(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const effectiveAspect = aspectInPrompt(prompt) ?? aspect;
      const data = await callApi("/api/avatar-builder/generate", {
        targetId: selected.id,
        prompt,
        aspectRatio: effectiveAspect,
      });
      const state = data.state as AvatarTargetState | undefined;
      if (state) {
        setManifest((current) => ({ ...current, [selected.id]: state }));
      }
      setNotice(
        selected.kind === "agent"
          ? `New portrait is live on ${selected.name}'s card.`
          : "New portrait generated and saved as your current avatar.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Generation failed",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function apply(url: string) {
    if (!selected || applying) return;
    setApplying(url);
    setErrorMessage(null);
    try {
      const data = await callApi("/api/avatar-builder/apply", {
        targetId: selected.id,
        url,
      });
      const state = data.state as AvatarTargetState | undefined;
      if (state) {
        setManifest((current) => ({ ...current, [selected.id]: state }));
      }
      setNotice("That portrait is on the card now.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not apply that image",
      );
    } finally {
      setApplying(null);
    }
  }

  if (loadState === "loading") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4">
        <p className="text-sm text-zinc-400">Opening the Avatar Builder…</p>
      </main>
    );
  }

  if (loadState === "setup" || loadState === "signed-out") {
    return (
      <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
        <header className="text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-amber-300/90 uppercase">
            The Wonderful YOU · Wonder OS
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
            Avatar Builder
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
            The Avatar Builder works for signed-in members.{" "}
            <Link href="/login" className="text-amber-300 underline">
              Sign in
            </Link>{" "}
            and come right back.
          </p>
        </header>
        <PortalNav />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-300/90 uppercase">
          The Wonderful YOU · Wonder OS
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Avatar Builder
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-zinc-400">
          Give every agent a face. Pick a target, shape the prompt, refine
          it, generate — the portrait lands on the agent&apos;s card the
          moment it&apos;s made.
        </p>
      </header>

      <PortalNav />

      {/* Target picker */}
      <section className="mt-10">
        <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
          1. Choose who this portrait is for
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {targets.map((target) => {
            const state = manifest[target.id];
            const isSelected = target.id === selectedId;
            return (
              <button
                key={target.id}
                onClick={() => selectTarget(target)}
                className={
                  isSelected
                    ? "flex items-center gap-3 rounded-xl border border-amber-500/60 bg-amber-500/10 p-3 text-left"
                    : "flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-left transition hover:border-zinc-600"
                }
              >
                {state?.currentUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={state.currentUrl}
                    alt={target.name}
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                    style={{ border: `2px solid ${target.color}` }}
                  />
                ) : (
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
                    style={{
                      border: `2px solid ${target.color}`,
                      backgroundColor: "#18181b",
                    }}
                  >
                    {target.emoji}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-zinc-100">
                    {target.name}
                    {target.kind === "personal" && (
                      <span className="text-zinc-400"> (personal)</span>
                    )}
                  </span>
                  <span className="block truncate text-[11px] text-zinc-500">
                    {target.role}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Prompt + actions */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
            2. Define the avatar
          </h2>
          <label
            htmlFor="avatar-prompt"
            className="mt-4 block text-xs font-medium text-zinc-400"
          >
            Image prompt{selected ? ` — for ${selected.name}` : ""}
          </label>
          <textarea
            id="avatar-prompt"
            rows={9}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-500 focus:ring-amber-500"
            placeholder="Describe the portrait…"
          />

          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-400">Aspect</span>
            {ASPECTS.map((option) => (
              <button
                key={option}
                onClick={() => chooseAspect(option)}
                className={
                  aspect === option
                    ? "rounded-full border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200"
                    : "rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-300 transition hover:border-zinc-500"
                }
              >
                {option}
              </button>
            ))}
            <span className="text-[11px] text-zinc-500">
              (a --ar in the prompt wins)
            </span>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              onClick={refine}
              disabled={refining || generating || !prompt.trim()}
              className="flex-1 rounded-lg border border-zinc-600 bg-zinc-800 py-3 text-sm font-bold tracking-wider text-white uppercase transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {refining ? "Refining…" : "Refine Prompt ✨"}
            </button>
            <button
              onClick={generate}
              disabled={generating || refining || !prompt.trim() || !selected}
              className="flex-1 rounded-lg bg-amber-500 py-3 text-sm font-bold tracking-wider text-black uppercase transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? "Generating…" : "Generate Avatar"}
            </button>
          </div>

          {errorMessage && (
            <p className="mt-3 text-sm text-red-400">{errorMessage}</p>
          )}
          {notice && <p className="mt-3 text-sm text-emerald-400">{notice}</p>}
          {user && (
            <p className="mt-4 text-[11px] text-zinc-600">
              Generation runs on the server — one portrait per generate.
              Portraits are stored with the app&apos;s media and applied to
              the target right away.
            </p>
          )}
        </section>

        {/* Preview + history */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
            3. The portrait
          </h2>
          <div className="mt-4 flex items-center justify-center overflow-hidden rounded-lg bg-black">
            {selectedState.currentUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedState.currentUrl}
                alt={selected ? `${selected.name} avatar` : "Generated avatar"}
                className="max-h-96 w-full object-contain"
              />
            ) : (
              <div className="flex h-64 w-full flex-col items-center justify-center gap-2 text-zinc-600">
                <span className="text-4xl">{selected?.emoji ?? "✨"}</span>
                <span className="text-xs">
                  {generating
                    ? "Generating…"
                    : "No portrait yet — generate the first one."}
                </span>
              </div>
            )}
          </div>
          <p className="mt-2 text-center text-xs text-zinc-500">
            {selectedState.currentUrl
              ? `Current avatar for ${selected?.name ?? "this target"}`
              : "The generated portrait will appear here."}
          </p>

          {selectedState.history.length > 0 && (
            <>
              <h3 className="mt-6 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                History — click a portrait to put it on the card
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedState.history.map((entry) => {
                  const isCurrent = entry.url === selectedState.currentUrl;
                  return (
                    <button
                      key={entry.url}
                      onClick={() => apply(entry.url)}
                      disabled={applying !== null || isCurrent}
                      title={`${entry.aspectRatio} · ${new Date(entry.createdAt).toLocaleString()}`}
                      className={
                        isCurrent
                          ? "overflow-hidden rounded-lg ring-2 ring-amber-400"
                          : "overflow-hidden rounded-lg ring-1 ring-zinc-700 transition hover:ring-zinc-400 disabled:opacity-60"
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={entry.url}
                        alt="Earlier generation"
                        className="h-20 w-16 object-cover"
                      />
                    </button>
                  );
                })}
              </div>
              {applying && (
                <p className="mt-2 text-xs text-zinc-400">Applying…</p>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
