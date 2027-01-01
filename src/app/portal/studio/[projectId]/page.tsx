"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";

interface StudioLine {
  id: string;
  character_id: string | null;
  speaker: string | null;
  text: string;
  voice_id: string | null;
  audio_url: string | null;
  duration_sec: number | null;
  sort_order: number;
}

interface StudioScene {
  id: string;
  title: string | null;
  setting: string | null;
  description: string | null;
  image_prompt: string | null;
  image_url: string | null;
  segment_url: string | null;
  duration_sec: number | null;
  qc_failed: boolean;
  qc_detail: {
    notes?: string[];
    silentLineIds?: string[];
    meanBrightness?: number | null;
    distinctFromPrevious?: number | null;
  } | null;
  sort_order: number;
  lines: StudioLine[];
}

interface StudioCharacter {
  id: string;
  name: string;
  kind: "preset" | "custom";
  preset_key: string | null;
  description: string | null;
  voice_id: string | null;
  voice_name: string | null;
  reference_url: string | null;
}

interface StudioProject {
  id: string;
  title: string;
  premise: string | null;
  source_script: string | null;
  written_by: string | null;
  status: string;
  final_video_url: string | null;
  final_poster_url: string | null;
  runtime_sec: number | null;
  credits_spent: number;
  qc_report: {
    passed?: boolean;
    notes?: string[];
    peakDb?: number | null;
  } | null;
  characters: StudioCharacter[];
  scenes: StudioScene[];
}

interface CreditState {
  unlimited: boolean;
  balance: number;
}

interface VoiceOption {
  id: string;
  name: string;
  blurb: string;
}

interface PresetOption {
  key: string;
  name: string;
  blurb: string;
  referencePath: string;
  defaultVoiceId: string;
}

interface ProjectPayload {
  ok: boolean;
  project?: StudioProject;
  credits?: CreditState;
  error?: string;
  code?: string;
}

const COSTS = { sceneImage: 1, voiceLine: 1, assembly: 2 };

async function authHeaders(): Promise<Record<string, string>> {
  const supabase = getSupabaseAuthClient();
  const { data } = supabase
    ? await supabase.auth.getSession()
    : { data: { session: null } };
  return { Authorization: `Bearer ${data.session?.access_token ?? ""}` };
}

export default function StudioWorkbenchPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const [project, setProject] = useState<StudioProject | null>(null);
  const [credits, setCredits] = useState<CreditState | null>(null);
  const [presets, setPresets] = useState<PresetOption[]>([]);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [voiceConfigured, setVoiceConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [redraftText, setRedraftText] = useState("");

  const applyPayload = useCallback((body: ProjectPayload) => {
    if (body.project) setProject(body.project);
    if (body.credits) setCredits(body.credits);
  }, []);

  const load = useCallback(async () => {
    const headers = await authHeaders();
    const [projectResponse, homeResponse] = await Promise.all([
      fetch(`/api/studio/projects/${projectId}`, { headers }),
      fetch("/api/studio", { headers }),
    ]);
    const body = (await projectResponse.json()) as ProjectPayload;
    if (!projectResponse.ok || !body.ok) {
      setError(body.error ?? "This project could not be loaded.");
      return;
    }
    applyPayload(body);
    const home = (await homeResponse.json()) as {
      presets?: PresetOption[];
      voices?: VoiceOption[];
      voiceConfigured?: boolean;
    };
    if (home.presets) setPresets(home.presets);
    if (home.voices) setVoices(home.voices);
    if (typeof home.voiceConfigured === "boolean") {
      setVoiceConfigured(home.voiceConfigured);
    }
  }, [projectId, applyPayload]);

  useEffect(() => {
    void load();
  }, [load]);

  async function call(
    key: string,
    url: string,
    init: RequestInit,
    successNotice?: string,
  ) {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const headers = await authHeaders();
      const response = await fetch(url, {
        ...init,
        headers: { "Content-Type": "application/json", ...headers },
      });
      const body = (await response.json()) as ProjectPayload & {
        qcPassed?: boolean;
        chargedCredits?: number;
      };
      if (!response.ok || !body.ok) {
        setError(body.error ?? "That step failed — nothing was charged.");
        if (body.project) applyPayload(body);
        return body;
      }
      applyPayload(body);
      if (successNotice) setNotice(successNotice);
      if (body.qcPassed === false) {
        setError(
          "The QC sweep flagged scene(s) below — their redos are free. Fix and assemble again.",
        );
      }
      return body;
    } finally {
      setBusy(null);
    }
  }

  if (error && !project) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="text-sm text-red-300">{error}</p>
        <Link
          href="/portal/studio"
          className="mt-4 inline-block text-sm text-amber-300 underline"
        >
          Back to the Studio
        </Link>
      </div>
    );
  }
  if (!project) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="text-sm text-white/60">Rolling the cameras…</p>
      </div>
    );
  }

  const allSegmentsReady =
    project.scenes.length > 0 &&
    project.scenes.every((s) => s.segment_url && s.image_url);
  const scenesNeedingWork = project.scenes.filter(
    (s) => !s.image_url || s.lines.some((l) => !l.audio_url) || !s.segment_url,
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href="/portal/studio"
        className="text-sm text-white/60 transition hover:text-white"
      >
        ← Wonder Studio
      </Link>

      <header className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <input
              value={project.title}
              onChange={(event) =>
                setProject({ ...project, title: event.target.value })
              }
              onBlur={() =>
                void call("save-title", `/api/studio/projects/${project.id}`, {
                  method: "PATCH",
                  body: JSON.stringify({ title: project.title }),
                })
              }
              className="w-full bg-transparent text-2xl font-bold text-white focus:outline-none"
              maxLength={120}
            />
            <label className="mt-2 flex items-center gap-2 text-sm text-white/60">
              Written by
              <input
                value={project.written_by ?? ""}
                onChange={(event) =>
                  setProject({ ...project, written_by: event.target.value })
                }
                onBlur={() =>
                  void call(
                    "save-byline",
                    `/api/studio/projects/${project.id}`,
                    {
                      method: "PATCH",
                      body: JSON.stringify({
                        writtenBy: project.written_by,
                      }),
                    },
                  )
                }
                className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-sm text-white focus:outline-none"
                maxLength={60}
              />
            </label>
          </div>
          <div className="text-right text-sm">
            <p className="text-white/50">Credits</p>
            <p className="text-lg font-semibold text-white">
              {credits?.unlimited
                ? "Unlimited"
                : `${credits?.balance ?? "—"} available`}
            </p>
            <p className="text-xs text-white/45">
              {project.credits_spent} spent on this episode
            </p>
          </div>
        </div>
        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
        {notice && <p className="mt-4 text-sm text-emerald-300">{notice}</p>}
        {!voiceConfigured && (
          <p className="mt-4 text-xs leading-5 text-amber-200/80">
            Studio voices are being switched on — stills and scripts work
            today; voice lines open when the voice key is set.
          </p>
        )}
      </header>

      {project.final_video_url && (
        <section className="mt-8 grid gap-6 rounded-2xl border border-emerald-300/20 bg-emerald-300/5 p-6 sm:grid-cols-[240px_1fr]">
          <video
            controls
            poster={project.final_poster_url ?? undefined}
            src={project.final_video_url}
            className="aspect-[9/16] w-full rounded-xl bg-black object-contain"
          />
          <div>
            <h2 className="text-lg font-semibold text-white">
              Your episode is finished
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/70">
              It passed the Studio&apos;s full QC sweep — every frame
              checked, every voice in its window.
              {project.runtime_sec
                ? ` Runtime ${Math.round(project.runtime_sec)} seconds.`
                : ""}{" "}
              It lives in your private library on the Studio home page.
            </p>
            <a
              href={project.final_video_url}
              download
              className="mt-4 inline-block rounded-full bg-amber-300 px-5 py-2 text-sm font-semibold text-[#171126] transition hover:bg-amber-200"
            >
              Download the episode
            </a>
          </div>
        </section>
      )}

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold text-white">Cast — locked</h2>
        <p className="mt-1 text-sm text-white/60">
          A locked face and voice hold across every scene. Casting is
          free; describe custom characters in words (photos of real
          people are not cast in the Studio).
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {project.characters.map((character) => (
            <article
              key={character.id}
              className="rounded-xl border border-white/10 bg-black/20 p-4"
            >
              {character.reference_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={character.reference_url}
                  alt={character.name}
                  className="mb-3 aspect-[4/5] w-full rounded-lg object-cover"
                />
              ) : (
                <div className="mb-3 flex aspect-[4/5] w-full items-center justify-center rounded-lg bg-white/5 px-4 text-center text-xs text-white/50">
                  No locked portrait yet
                </div>
              )}
              <h3 className="font-semibold text-white">{character.name}</h3>
              <p className="mt-1 line-clamp-3 text-xs leading-5 text-white/55">
                {character.description}
              </p>
              <label className="mt-3 block text-xs text-white/50">
                Voice
                <select
                  value={character.voice_id ?? ""}
                  onChange={(event) =>
                    void call(
                      `voice-${character.id}`,
                      `/api/studio/projects/${project.id}/characters`,
                      {
                        method: "POST",
                        body: JSON.stringify({
                          action: "set-voice",
                          characterId: character.id,
                          voiceId: event.target.value,
                        }),
                      },
                      `${character.name}'s voice is locked.`,
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white focus:outline-none"
                >
                  <option value="" disabled>
                    Choose a voice
                  </option>
                  {voices.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.name}
                    </option>
                  ))}
                </select>
              </label>
              {character.kind === "custom" && !character.reference_url && (
                <button
                  type="button"
                  disabled={busy === `ref-${character.id}`}
                  onClick={() =>
                    void call(
                      `ref-${character.id}`,
                      `/api/studio/projects/${project.id}/characters`,
                      {
                        method: "POST",
                        body: JSON.stringify({
                          action: "generate-reference",
                          characterId: character.id,
                        }),
                      },
                      `${character.name}'s portrait is locked.`,
                    )
                  }
                  className="mt-3 w-full rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
                >
                  {busy === `ref-${character.id}`
                    ? "Painting the portrait…"
                    : "Generate locked portrait — free"}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void call(
                    `remove-${character.id}`,
                    `/api/studio/projects/${project.id}/characters`,
                    {
                      method: "POST",
                      body: JSON.stringify({
                        action: "remove",
                        characterId: character.id,
                      }),
                    },
                  )
                }
                className="mt-2 w-full rounded-full border border-white/10 px-4 py-1.5 text-xs text-white/50 transition hover:text-white"
              >
                Remove from cast
              </button>
            </article>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {presets
            .filter(
              (preset) =>
                !project.characters.some((c) => c.preset_key === preset.key),
            )
            .map((preset) => (
              <button
                key={preset.key}
                type="button"
                disabled={busy === `preset-${preset.key}`}
                onClick={() =>
                  void call(
                    `preset-${preset.key}`,
                    `/api/studio/projects/${project.id}/characters`,
                    {
                      method: "POST",
                      body: JSON.stringify({
                        action: "add-preset",
                        presetKey: preset.key,
                      }),
                    },
                    `${preset.name} joins the cast.`,
                  )
                }
                className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:border-amber-300/50 hover:text-white disabled:opacity-50"
              >
                + {preset.name} (house cast)
              </button>
            ))}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
          <input
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            placeholder="New character's name"
            maxLength={60}
            className="rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none"
          />
          <input
            value={customDescription}
            onChange={(event) => setCustomDescription(event.target.value)}
            placeholder="Describe them — age, look, presence (words only)"
            maxLength={400}
            className="rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none"
          />
          <button
            type="button"
            disabled={busy === "add-custom"}
            onClick={async () => {
              const result = await call(
                "add-custom",
                `/api/studio/projects/${project.id}/characters`,
                {
                  method: "POST",
                  body: JSON.stringify({
                    action: "add-custom",
                    name: customName.trim(),
                    description: customDescription.trim(),
                  }),
                },
                "Character added — generate their locked portrait above.",
              );
              if (result?.ok) {
                setCustomName("");
                setCustomDescription("");
              }
            }}
            className="rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            Add character — free
          </button>
        </div>
      </section>

      <section className="mt-8 space-y-6">
        <h2 className="text-lg font-semibold text-white">
          Scenes &amp; lines
        </h2>
        {project.scenes.map((scene, index) => {
          const unvoiced = scene.lines.filter((l) => !l.audio_url).length;
          return (
            <article
              key={scene.id}
              className="rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <div className="grid gap-6 md:grid-cols-[220px_1fr]">
                <div>
                  {scene.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={scene.image_url}
                      alt={scene.title ?? `Scene ${index + 1}`}
                      className="aspect-[9/16] w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[9/16] w-full items-center justify-center rounded-xl bg-white/5 px-4 text-center text-xs text-white/50">
                      No still yet
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={busy === `image-${scene.id}`}
                    onClick={() =>
                      void call(
                        `image-${scene.id}`,
                        `/api/studio/projects/${project.id}/scenes/${scene.id}/image`,
                        { method: "POST", body: JSON.stringify({}) },
                        scene.qc_failed
                          ? "Scene repainted — free redo."
                          : "Scene still generated.",
                      )
                    }
                    className="mt-3 w-full rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-[#171126] transition hover:bg-amber-200 disabled:opacity-50"
                  >
                    {busy === `image-${scene.id}`
                      ? "Painting…"
                      : scene.qc_failed
                        ? "Redo this still — free (QC)"
                        : scene.image_url
                          ? `Redo still — ${COSTS.sceneImage} credit`
                          : `Generate still — ${COSTS.sceneImage} credit`}
                  </button>
                  {scene.qc_failed && (
                    <p className="mt-2 text-xs leading-5 text-red-300">
                      QC flagged this scene
                      {scene.qc_detail?.silentLineIds?.length
                        ? " — a voice line came through silent"
                        : ""}
                      {scene.qc_detail?.notes?.length
                        ? `: ${scene.qc_detail.notes.join(" ")}`
                        : ". Its redo is free."}
                    </p>
                  )}
                  {scene.segment_url && (
                    <p className="mt-2 text-xs text-emerald-300">
                      Segment rendered
                      {scene.duration_sec
                        ? ` · ${scene.duration_sec.toFixed(1)}s`
                        : ""}
                    </p>
                  )}
                </div>

                <div>
                  <input
                    value={scene.title ?? ""}
                    onChange={(event) => {
                      const next = { ...project };
                      next.scenes = project.scenes.map((s) =>
                        s.id === scene.id
                          ? { ...s, title: event.target.value }
                          : s,
                      );
                      setProject(next);
                    }}
                    onBlur={() =>
                      void call(
                        `scene-${scene.id}`,
                        `/api/studio/projects/${project.id}`,
                        {
                          method: "PATCH",
                          body: JSON.stringify({
                            scenes: [{ id: scene.id, title: scene.title }],
                          }),
                        },
                      )
                    }
                    placeholder={`Scene ${index + 1}`}
                    className="w-full bg-transparent text-lg font-semibold text-white placeholder:text-white/35 focus:outline-none"
                    maxLength={80}
                  />
                  <textarea
                    value={scene.description ?? ""}
                    onChange={(event) => {
                      const next = { ...project };
                      next.scenes = project.scenes.map((s) =>
                        s.id === scene.id
                          ? { ...s, description: event.target.value }
                          : s,
                      );
                      setProject(next);
                    }}
                    onBlur={() =>
                      void call(
                        `scene-${scene.id}`,
                        `/api/studio/projects/${project.id}`,
                        {
                          method: "PATCH",
                          body: JSON.stringify({
                            scenes: [
                              {
                                id: scene.id,
                                description: scene.description,
                              },
                            ],
                          }),
                        },
                      )
                    }
                    rows={2}
                    maxLength={600}
                    placeholder="What happens in this scene"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm leading-6 text-white placeholder:text-white/35 focus:outline-none"
                  />
                  <textarea
                    value={scene.image_prompt ?? ""}
                    onChange={(event) => {
                      const next = { ...project };
                      next.scenes = project.scenes.map((s) =>
                        s.id === scene.id
                          ? { ...s, image_prompt: event.target.value }
                          : s,
                      );
                      setProject(next);
                    }}
                    onBlur={() =>
                      void call(
                        `scene-${scene.id}`,
                        `/api/studio/projects/${project.id}`,
                        {
                          method: "PATCH",
                          body: JSON.stringify({
                            scenes: [
                              {
                                id: scene.id,
                                imagePrompt: scene.image_prompt,
                              },
                            ],
                          }),
                        },
                      )
                    }
                    rows={2}
                    maxLength={600}
                    placeholder="The shot — who is in frame, where, the light"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm leading-6 text-white placeholder:text-white/35 focus:outline-none"
                  />

                  <div className="mt-4 space-y-3">
                    {scene.lines.map((line) => (
                      <div
                        key={line.id}
                        className="rounded-xl border border-white/10 bg-black/20 p-3"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={line.character_id ?? ""}
                            onChange={(event) =>
                              void call(
                                `speaker-${line.id}`,
                                `/api/studio/projects/${project.id}`,
                                {
                                  method: "PATCH",
                                  body: JSON.stringify({
                                    lines: [
                                      {
                                        id: line.id,
                                        characterId:
                                          event.target.value || null,
                                      },
                                    ],
                                  }),
                                },
                              )
                            }
                            className="rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-xs text-white focus:outline-none"
                          >
                            <option value="">Narrator</option>
                            {project.characters.map((character) => (
                              <option key={character.id} value={character.id}>
                                {character.name}
                              </option>
                            ))}
                          </select>
                          <span className="text-xs uppercase tracking-wider text-white/40">
                            {line.speaker ?? "Narration"}
                          </span>
                          {line.audio_url && (
                            <audio
                              controls
                              src={line.audio_url}
                              className="h-8 max-w-[220px]"
                            />
                          )}
                        </div>
                        <textarea
                          value={line.text}
                          onChange={(event) => {
                            const next = { ...project };
                            next.scenes = project.scenes.map((s) =>
                              s.id === scene.id
                                ? {
                                    ...s,
                                    lines: s.lines.map((l) =>
                                      l.id === line.id
                                        ? { ...l, text: event.target.value }
                                        : l,
                                    ),
                                  }
                                : s,
                            );
                            setProject(next);
                          }}
                          onBlur={() =>
                            void call(
                              `line-${line.id}`,
                              `/api/studio/projects/${project.id}`,
                              {
                                method: "PATCH",
                                body: JSON.stringify({
                                  lines: [{ id: line.id, text: line.text }],
                                }),
                              },
                            )
                          }
                          rows={2}
                          maxLength={220}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm leading-6 text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={
                            busy === `voice-${line.id}` || !voiceConfigured
                          }
                          onClick={() =>
                            void call(
                              `voice-${line.id}`,
                              `/api/studio/projects/${project.id}/lines/${line.id}/voice`,
                              { method: "POST", body: JSON.stringify({}) },
                              "Line voiced in the locked voice.",
                            )
                          }
                          className="mt-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
                        >
                          {busy === `voice-${line.id}`
                            ? "Voicing…"
                            : line.audio_url
                              ? `Re-voice — ${COSTS.voiceLine} credit`
                              : `Voice this line — ${COSTS.voiceLine} credit`}
                        </button>
                      </div>
                    ))}
                    {scene.lines.length === 0 && (
                      <p className="text-xs text-white/45">
                        A silent scene — it plays as a held image beat.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={
                      busy === `segment-${scene.id}` ||
                      !scene.image_url ||
                      unvoiced > 0
                    }
                    onClick={() =>
                      void call(
                        `segment-${scene.id}`,
                        `/api/studio/projects/${project.id}/assemble`,
                        {
                          method: "POST",
                          body: JSON.stringify({
                            stage: "segment",
                            sceneId: scene.id,
                          }),
                        },
                        "Segment rendered.",
                      )
                    }
                    className="mt-4 rounded-full border border-white/15 px-5 py-2 text-sm text-white/85 transition hover:border-amber-300/50 hover:text-white disabled:opacity-40"
                  >
                    {busy === `segment-${scene.id}`
                      ? "Rendering…"
                      : scene.segment_url
                        ? "Re-render segment — free"
                        : "Render segment — free"}
                  </button>
                  {(!scene.image_url || unvoiced > 0) && (
                    <p className="ml-3 inline text-xs text-white/45">
                      {!scene.image_url
                        ? "Needs its still first."
                        : `${unvoiced} line(s) still need a voice.`}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold text-white">Assembly</h2>
        <p className="mt-1 text-sm leading-6 text-white/60">
          The Studio joins your rendered segments, lays the ambient bed,
          and runs the full QC sweep — frame distinctness and brightness
          on every scene, every voice checked in its window. The{" "}
          {COSTS.assembly}-credit assembly charge lands only when QC
          passes; a failed sweep costs nothing and flags the scenes to
          fix, whose redos are free.
        </p>
        <button
          type="button"
          disabled={busy === "finalize" || !allSegmentsReady}
          onClick={() =>
            void call(
              "finalize",
              `/api/studio/projects/${project.id}/assemble`,
              {
                method: "POST",
                body: JSON.stringify({ stage: "finalize" }),
              },
              "Assembled and QC-passed — your episode is in your library.",
            )
          }
          className="mt-4 rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-[#171126] transition hover:bg-amber-200 disabled:opacity-40"
        >
          {busy === "finalize"
            ? "Assembling & checking…"
            : `Assemble my episode — ${COSTS.assembly} credits on QC pass`}
        </button>
        {!allSegmentsReady && (
          <p className="mt-3 text-xs text-white/45">
            {scenesNeedingWork.length} scene(s) still need a still, their
            voices, or a render before assembly.
          </p>
        )}
        {project.qc_report && project.status === "done" && (
          <p className="mt-3 text-xs text-emerald-300">
            Last QC sweep: passed
            {project.qc_report.peakDb != null
              ? ` · mix peak ${project.qc_report.peakDb.toFixed(1)} dB`
              : ""}
            .
          </p>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold text-white">
          Start the script over
        </h2>
        <p className="mt-1 text-sm text-white/60">
          Re-drafting is free. It replaces the cast, scenes and lines —
          generated media from the current draft goes with them.
        </p>
        <textarea
          value={redraftText}
          onChange={(event) => setRedraftText(event.target.value)}
          rows={3}
          maxLength={6000}
          placeholder="A new premise — or paste a full script. Leave empty to re-draft from the original."
          className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/35 focus:outline-none"
        />
        <button
          type="button"
          disabled={busy === "redraft"}
          onClick={() =>
            void call(
              "redraft",
              `/api/studio/projects/${project.id}/draft`,
              {
                method: "POST",
                body: JSON.stringify(
                  redraftText.trim()
                    ? { premise: redraftText.trim() }
                    : {},
                ),
              },
              "Fresh draft written — read it over.",
            )
          }
          className="mt-3 rounded-full border border-white/15 px-5 py-2 text-sm text-white/85 transition hover:border-amber-300/50 hover:text-white disabled:opacity-50"
        >
          {busy === "redraft" ? "Drafting…" : "Re-draft — free"}
        </button>
      </section>
    </div>
  );
}
