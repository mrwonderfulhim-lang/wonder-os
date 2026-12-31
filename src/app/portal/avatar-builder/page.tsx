"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { PortalNav } from "@/components/PortalNav";

/**
 * The Avatar Builder (owner's spec, Dec 13, 2026; built Dec 31, 2026;
 * client product the same day at his ruling: "I want an avatar
 * builder for clients so they can build their own avatar and if it
 * costs money to build then make it an in app purchase").
 *
 * Two modes, decided server-side by GET /api/avatar-builder:
 *
 * - OWNER (role 'admin'): the house view — pick one of the 22 agents
 *   or mrwonderfulhim (personal), refine, generate; the portrait
 *   lands on the agent's Mission Control card. Unlimited.
 * - MEMBER: "My Avatar" only. Style presets + a free prompt box,
 *   Refine free, Generate spends ONE avatar credit (packs sell on
 *   Square and Whop; credits land on the checkout-email account
 *   automatically). The generated portrait becomes the member's
 *   profile avatar everywhere in Wonder OS, and their own history
 *   strip lets them swap back any time — applying is always free.
 *
 * Generation happens server-side in both modes; the provider key
 * never reaches this page.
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

interface CreditState {
  available: boolean;
  balance: number | null;
  unlimited: boolean;
}

interface CreditPack {
  key: string;
  title: string;
  credits: number;
  priceLabel: string;
  blurb: string;
  squareUrl: string;
  whopUrl: string;
}

interface Preset {
  name: string;
  prompt: string;
}

type Manifest = Record<string, AvatarTargetState>;
type LoadState = "loading" | "ready" | "signed-out" | "setup";

const ASPECTS = ["4:5", "1:1"] as const;
const EMPTY_STATE: AvatarTargetState = { currentUrl: null, history: [] };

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
  const [mode, setMode] = useState<"admin" | "member">("member");
  const [targets, setTargets] = useState<AvatarTarget[]>([]);
  const [manifest, setManifest] = useState<Manifest>({});
  const [memberState, setMemberState] = useState<AvatarTargetState>(EMPTY_STATE);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [credits, setCredits] = useState<CreditState | null>(null);
  const [packs, setPacks] = useState<CreditPack[]>([]);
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

  const loadBuilder = useCallback(async () => {
    const token = await authToken();
    if (!token) return;
    const response = await fetch("/api/avatar-builder", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await response.json()) as {
      ok: boolean;
      viewer?: { role: string; unlimited: boolean };
      targets?: AvatarTarget[];
      manifest?: Manifest;
      member?: { state: AvatarTargetState; profileAvatarUrl: string | null };
      presets?: Preset[];
      credits?: CreditState;
      packs?: CreditPack[];
      error?: string;
    };
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Could not load the Avatar Builder");
    }
    const isAdmin = data.viewer?.role === "admin";
    setMode(isAdmin ? "admin" : "member");
    setCredits(data.credits ?? null);
    setPacks(data.packs ?? []);
    if (isAdmin) {
      const roster = [...(data.targets ?? [])].sort((a, b) =>
        a.kind === b.kind ? 0 : a.kind === "personal" ? -1 : 1,
      );
      setTargets(roster);
      setManifest(data.manifest ?? {});
      if (roster.length > 0) {
        setSelectedId((current) => current || roster[0].id);
      }
    } else {
      setMemberState(data.member?.state ?? EMPTY_STATE);
      setProfileAvatarUrl(data.member?.profileAvatarUrl ?? null);
      setPresets(data.presets ?? []);
      setSelectedId("my-avatar");
      if ((data.presets ?? []).length > 0) {
        setPrompt((current) => current || data.presets![0].prompt);
        setAspect(aspectInPrompt(data.presets![0].prompt) ?? "4:5");
      }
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
        await loadBuilder();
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
  }, [loadBuilder]);

  const selected = targets.find((target) => target.id === selectedId);
  const selectedState: AvatarTargetState =
    mode === "member"
      ? memberState
      : (manifest[selectedId] ?? EMPTY_STATE);
  const memberPreviewUrl = memberState.currentUrl ?? profileAvatarUrl;

  function selectTarget(target: AvatarTarget) {
    setSelectedId(target.id);
    setPrompt(target.defaultPrompt);
    setAspect(aspectInPrompt(target.defaultPrompt) ?? "4:5");
    setErrorMessage(null);
    setNotice(null);
  }

  // First target selected by the loader gets its default prompt too.
  useEffect(() => {
    if (mode === "admin" && selected && prompt === "") {
      setPrompt(selected.defaultPrompt);
      setAspect(aspectInPrompt(selected.defaultPrompt) ?? "4:5");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, targets, mode]);

  function chooseAspect(next: string) {
    setAspect(next);
    setPrompt((current) => (current.trim() ? withAspect(current, next) : current));
  }

  function choosePreset(preset: Preset) {
    setPrompt(preset.prompt);
    setAspect(aspectInPrompt(preset.prompt) ?? "4:5");
    setErrorMessage(null);
    setNotice(null);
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
      setNotice("Prompt refined — refining is always free. Generate when it reads right.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Refinement failed",
      );
    } finally {
      setRefining(false);
    }
  }

  async function generate() {
    if (!prompt.trim() || generating || refining) return;
    if (mode === "admin" && !selected) return;
    setGenerating(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const effectiveAspect = aspectInPrompt(prompt) ?? aspect;
      const data = await callApi("/api/avatar-builder/generate", {
        targetId: mode === "member" ? "my-avatar" : selected!.id,
        prompt,
        aspectRatio: effectiveAspect,
      });
      const state = data.state as AvatarTargetState | undefined;
      if (mode === "member") {
        if (state) setMemberState(state);
        if (typeof data.url === "string") setProfileAvatarUrl(data.url);
        const nextCredits = data.credits as CreditState | undefined;
        if (nextCredits) setCredits(nextCredits);
        setNotice(
          "Your new portrait is live — it's your profile avatar across Wonder OS now.",
        );
      } else {
        if (state) {
          setManifest((current) => ({ ...current, [selected!.id]: state }));
        }
        setNotice(
          selected!.kind === "agent"
            ? `New portrait is live on ${selected!.name}'s card.`
            : "New portrait generated and saved as your current avatar.",
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Generation failed",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function apply(url: string) {
    if (applying) return;
    if (mode === "admin" && !selected) return;
    setApplying(url);
    setErrorMessage(null);
    try {
      const data = await callApi("/api/avatar-builder/apply", {
        targetId: mode === "member" ? "my-avatar" : selected!.id,
        url,
      });
      const state = data.state as AvatarTargetState | undefined;
      if (mode === "member") {
        if (state) setMemberState(state);
        setProfileAvatarUrl(url);
        setNotice("That portrait is your profile avatar now.");
      } else {
        if (state) {
          setManifest((current) => ({ ...current, [selected!.id]: state }));
        }
        setNotice("That portrait is on the card now.");
      }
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

  const memberBlocked =
    mode === "member" &&
    credits !== null &&
    !credits.unlimited &&
    (!credits.available || (credits.balance ?? 0) < 1);
  const outOfCredits =
    mode === "member" &&
    credits !== null &&
    credits.available &&
    !credits.unlimited &&
    (credits.balance ?? 0) < 1;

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
          {mode === "admin"
            ? "Give every agent a face. Pick a target, shape the prompt, refine it, generate — the portrait lands on the agent's card the moment it's made. House portraits are unlimited on your account."
            : "Build your own avatar. Shape the prompt, refine it free, and generate a portrait that becomes your face across Wonder OS. One credit per generated portrait — refining never costs a thing."}
        </p>
      </header>

      <PortalNav />

      {mode === "member" && (
        <>
          {/* Balance */}
          <section className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
            {credits === null ? (
              <p className="text-sm text-zinc-400">Loading your credits…</p>
            ) : credits.unlimited ? (
              <p className="text-sm text-zinc-200">
                Your account is <span className="font-semibold text-amber-300">unlimited</span> —
                generations don&apos;t use credits.
              </p>
            ) : credits.available ? (
              <p className="text-sm text-zinc-200">
                Avatar credits:{" "}
                <span className="text-base font-semibold text-amber-300">
                  {credits.balance ?? 0}
                </span>{" "}
                — one credit generates one portrait. Refining is free.
              </p>
            ) : (
              <p className="text-sm text-zinc-400">
                Avatar credits are still being switched on — generation
                opens the moment the credits ledger goes live. Nothing
                can be charged until then.
              </p>
            )}
          </section>

          {/* Buy credits */}
          <section className="mt-4">
            <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
              Get avatar credits
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Credits land on the Wonder OS account for your checkout
              email automatically after purchase — buy with the same
              email you sign in with.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {packs.map((pack) => (
                <div
                  key={pack.key}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
                >
                  <p className="text-sm font-semibold text-zinc-100">
                    {pack.title}
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-amber-300">
                    {pack.priceLabel}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">{pack.blurb}</p>
                  <div className="mt-3 flex gap-2">
                    <a
                      href={pack.squareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 rounded-lg bg-amber-500 py-2 text-center text-xs font-bold tracking-wider text-black uppercase transition hover:bg-amber-400"
                    >
                      Square
                    </a>
                    <a
                      href={pack.whopUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 rounded-lg border border-zinc-600 bg-zinc-800 py-2 text-center text-xs font-bold tracking-wider text-white uppercase transition hover:bg-zinc-700"
                    >
                      Whop
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {mode === "admin" && (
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
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Prompt + actions */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
            {mode === "admin" ? "2. Define the avatar" : "1. Define your avatar"}
          </h2>

          {mode === "member" && presets.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-zinc-400">
                Start from a style — then make it yours
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => choosePreset(preset)}
                    className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-300 transition hover:border-amber-500/60 hover:text-amber-200"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label
            htmlFor="avatar-prompt"
            className="mt-4 block text-xs font-medium text-zinc-400"
          >
            Image prompt
            {mode === "admin" && selected ? ` — for ${selected.name}` : ""}
            {mode === "member" ? " — describe yourself and the look" : ""}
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
              {refining ? "Refining…" : "Refine Prompt ✨ (free)"}
            </button>
            <button
              onClick={generate}
              disabled={
                generating ||
                refining ||
                !prompt.trim() ||
                (mode === "admin" && !selected) ||
                memberBlocked
              }
              className="flex-1 rounded-lg bg-amber-500 py-3 text-sm font-bold tracking-wider text-black uppercase transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating
                ? "Generating…"
                : mode === "member" && credits && !credits.unlimited
                  ? "Generate Avatar — 1 credit"
                  : "Generate Avatar"}
            </button>
          </div>

          {outOfCredits && (
            <p className="mt-3 text-sm text-amber-300">
              You&apos;re out of avatar credits — grab a pack above and
              they&apos;ll land on this account automatically after
              checkout.
            </p>
          )}
          {errorMessage && (
            <p className="mt-3 text-sm text-red-400">{errorMessage}</p>
          )}
          {notice && <p className="mt-3 text-sm text-emerald-400">{notice}</p>}
          {user && (
            <p className="mt-4 text-[11px] text-zinc-600">
              Generation runs on the server — one portrait per generate.
              {mode === "member"
                ? " A credit is spent only when a portrait is actually made: if generation fails, nothing is charged. Applying an earlier portrait is always free."
                : " Portraits are stored with the app's media and applied to the target right away."}
            </p>
          )}
        </section>

        {/* Preview + history */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
            {mode === "admin" ? "3. The portrait" : "2. Your portrait"}
          </h2>
          <div className="mt-4 flex items-center justify-center overflow-hidden rounded-lg bg-black">
            {mode === "member" ? (
              memberPreviewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={memberPreviewUrl}
                  alt="Your current avatar"
                  className="max-h-96 w-full object-contain"
                />
              ) : (
                <div className="flex h-64 w-full flex-col items-center justify-center gap-2 text-zinc-600">
                  <span className="text-4xl">✨</span>
                  <span className="text-xs">
                    {generating
                      ? "Generating…"
                      : "No portrait yet — generate the first one."}
                  </span>
                </div>
              )
            ) : selectedState.currentUrl ? (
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
            {mode === "member"
              ? memberPreviewUrl
                ? "Your current avatar — this is the face Wonder OS shows for you."
                : "The generated portrait will appear here and become your profile avatar."
              : selectedState.currentUrl
                ? `Current avatar for ${selected?.name ?? "this target"}`
                : "The generated portrait will appear here."}
          </p>

          {selectedState.history.length > 0 && (
            <>
              <h3 className="mt-6 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                {mode === "member"
                  ? "Your history — click a portrait to wear it again (free)"
                  : "History — click a portrait to put it on the card"}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedState.history.map((entry) => {
                  const isCurrent =
                    entry.url ===
                    (mode === "member"
                      ? memberPreviewUrl
                      : selectedState.currentUrl);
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
