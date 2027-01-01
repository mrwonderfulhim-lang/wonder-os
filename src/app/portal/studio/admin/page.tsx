"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";

interface AdminProject {
  id: string;
  title: string;
  status: string;
  credits_spent: number;
  provider_cost_usd: number;
  runtime_sec: number | null;
  ownerEmail: string | null;
  updated_at: string;
}

interface AdminPayload {
  ok: boolean;
  available: boolean;
  projects: AdminProject[];
  totals: {
    projects: number;
    episodesDone: number;
    creditsSpent: number;
    providerCostUsd: number;
  } | null;
  openRouter: {
    usageUsd: number | null;
    limitUsd: number | null;
    limitRemainingUsd: number | null;
    isFreeTier: boolean | null;
  } | null;
  storage: { bytes: number; files: number } | null;
  creditLiability: number | null;
  error?: string;
}

function usd(value: number | null | undefined): string {
  if (value == null) return "—";
  return `$${value.toFixed(4)}`;
}

export default function StudioAdminPage() {
  const [payload, setPayload] = useState<AdminPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseAuthClient();
    const { data } = supabase
      ? await supabase.auth.getSession()
      : { data: { session: null } };
    const token = data.session?.access_token;
    if (!token) {
      setError("Sign in as the owner to see Studio operations.");
      return;
    }
    const response = await fetch("/api/studio/admin", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = (await response.json()) as AdminPayload;
    if (!response.ok || !body.ok) {
      setError(body.error ?? "Studio operations could not be loaded.");
      return;
    }
    setPayload(body);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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
        <p className="text-sm text-white/60">Loading Studio operations…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/80">
          Wonder Studio · Operations
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white">
          What the Studio costs to run
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
          Real provider spend against credits collected, per project.
          The plan&apos;s anchor: roughly $1–$1.50 of provider cost per
          finished episode against $9.99 of member pack spend.
        </p>
      </header>

      {!payload.available ? (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <p className="text-sm leading-6 text-white/70">
            The Studio tables are not live yet (migration pending), so
            there is nothing to report — no projects, no spend.
          </p>
          {payload.openRouter && (
            <p className="mt-3 text-sm text-white/60">
              OpenRouter key usage so far: {usd(payload.openRouter.usageUsd)}
              {payload.openRouter.limitRemainingUsd != null
                ? ` · ${usd(payload.openRouter.limitRemainingUsd)} of headroom left`
                : " · no key limit set"}
              .
            </p>
          )}
        </section>
      ) : (
        <>
          <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-white/50">
                Projects
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {payload.totals?.projects ?? 0}
              </p>
              <p className="text-xs text-white/45">
                {payload.totals?.episodesDone ?? 0} episodes finished
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-white/50">
                Provider cost (all time)
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {usd(payload.totals?.providerCostUsd)}
              </p>
              <p className="text-xs text-white/45">
                Stills + drafting at real OpenRouter cost; voice lines at
                the ElevenLabs per-character estimate
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-white/50">
                Credits spent
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {payload.totals?.creditsSpent ?? 0}
              </p>
              <p className="text-xs text-white/45">
                {payload.creditLiability ?? 0} credits outstanding across
                member balances
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-widest text-white/50">
                Headroom
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {payload.openRouter?.limitRemainingUsd != null
                  ? usd(payload.openRouter.limitRemainingUsd)
                  : "No key cap"}
              </p>
              <p className="text-xs text-white/45">
                OpenRouter key usage {usd(payload.openRouter?.usageUsd)}
                {payload.storage
                  ? ` · Studio storage ${(payload.storage.bytes / 1024 / 1024).toFixed(1)} MB in ${payload.storage.files} files`
                  : ""}
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wider text-white/50">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Credits</th>
                  <th className="px-4 py-3">Provider cost</th>
                  <th className="px-4 py-3">Runtime</th>
                </tr>
              </thead>
              <tbody>
                {payload.projects.map((project) => (
                  <tr
                    key={project.id}
                    className="border-t border-white/5 text-white/80"
                  >
                    <td className="px-4 py-3 font-medium text-white">
                      {project.title}
                    </td>
                    <td className="px-4 py-3">{project.ownerEmail ?? "—"}</td>
                    <td className="px-4 py-3">{project.status}</td>
                    <td className="px-4 py-3">{project.credits_spent}</td>
                    <td className="px-4 py-3">
                      {usd(project.provider_cost_usd)}
                    </td>
                    <td className="px-4 py-3">
                      {project.runtime_sec
                        ? `${Math.round(project.runtime_sec)}s`
                        : "—"}
                    </td>
                  </tr>
                ))}
                {payload.projects.length === 0 && (
                  <tr className="border-t border-white/5">
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-white/50"
                    >
                      No Studio projects yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
