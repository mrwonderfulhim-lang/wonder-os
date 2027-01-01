import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { resolveUserRole } from "@/lib/portal";
import { RETENTION_PRODUCT_KEY } from "@/lib/products";
import {
  fetchWithRetry,
  type GeneratedImage,
} from "@/lib/avatarBuilder";
import {
  applyAvatarCredit,
  getAvatarCreditState,
  type AvatarCreditState,
} from "@/lib/avatarCredits";

/**
 * Wonder Studio (owner approved the full plan + "Go", Jan 1, 2027;
 * pricing locked the same day: "Pay per" — Option A pay-per-piece).
 *
 * A Retention Tier member turns a premise or a pasted script into a
 * finished vertical micro-drama episode, driving the same pipeline
 * that produced EMZ Domain and The Seer by hand: script in blocks,
 * locked casting, locked voices, scene stills with slow push-ins,
 * automatic QC, ffmpeg assembly, and the original Wonder(TM) logo
 * end card ("Made with Wonder Studio · Written by [member]").
 *
 * Locked prices (Option A, cost shown in the UI BEFORE each step):
 *   scene image generation   1 credit
 *   voice line generation    1 credit
 *   final assembly           2 credits (only when QC passes)
 *   script drafting, casting portraits, QC-failed scene redos: free
 * Credits ride the Avatar Credits rails (migration 025): the credit
 * moves ONLY after a generation succeeds and is saved — a failed
 * generation never deducts, and at 0 credits the request is refused
 * before any provider is called. The owner (role 'admin') and
 * 'avatar-unlimited' holders never spend.
 *
 * Access is the Drama Room's gate: a live 'retention-49' entitlement
 * or role 'admin', enforced server-side in every /api/studio route.
 * Member videos are private to the maker (no public shelf, Phase 1).
 *
 * Honest setup states, same as the Avatar Builder before its
 * migration landed: until migration 202602080030 is applied the
 * Studio reads { available: false } and refuses with a plain notice.
 * Voice generation additionally needs ELEVENLABS_API_KEY in the
 * server env; until the owner sets it, voice requests fail closed
 * with code 'voice_not_configured' and nothing is charged.
 *
 * No casting from photos of real people in Phase 1 (the plan's
 * rule): characters are house presets or described in words and
 * generated. The member's own Avatar Builder portrait as cast is a
 * Phase 2 feature and is deliberately absent here.
 */

export const STUDIO_BUCKET = "app-media";
export const STUDIO_MAX_SCENES = 8;
export const STUDIO_MAX_LINES_PER_SCENE = 3;
export const STUDIO_MAX_LINE_CHARS = 220;
export const STUDIO_MAX_TOTAL_SPOKEN_CHARS = 1250;

export const STUDIO_COSTS = {
  sceneImage: 1,
  voiceLine: 1,
  assembly: 2,
} as const;

/* ------------------------------------------------------------- access */

export interface StudioAccess {
  role: "admin" | "client";
  hasRetention: boolean;
  allowed: boolean;
}

/** The Drama Room gate, server-side: live retention-49 or admin. */
export async function resolveStudioAccess(
  admin: SupabaseClient,
  user: User,
): Promise<StudioAccess> {
  const role = await resolveUserRole(admin, user);
  let hasRetention = false;
  try {
    const { data, error } = await admin
      .from("entitlements")
      .select("expires_at")
      .eq("user_id", user.id)
      .eq("product_key", RETENTION_PRODUCT_KEY);
    if (!error && data) {
      const now = Date.now();
      hasRetention = (data as Array<{ expires_at: string | null }>).some(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
      );
    }
  } catch {
    hasRetention = false;
  }
  return { role, hasRetention, allowed: hasRetention || role === "admin" };
}

/** True once migration 202602080030 has been applied. NOTE: a plain
 * limited select, never a head count — PostgREST answers HEAD
 * count requests with 204 and no error even for a missing table
 * (verified live Jan 1, 2027), which would report the Studio live
 * before its tables exist. */
export async function studioAvailable(
  admin: SupabaseClient,
): Promise<boolean> {
  try {
    const { error } = await admin
      .from("studio_projects")
      .select("id")
      .limit(1);
    return !error;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------- types */

export interface StudioCharacter {
  id: string;
  project_id: string;
  name: string;
  kind: "preset" | "custom";
  preset_key: string | null;
  description: string | null;
  voice_id: string | null;
  voice_name: string | null;
  reference_url: string | null;
  sort_order: number;
}

export interface StudioLine {
  id: string;
  scene_id: string;
  project_id: string;
  character_id: string | null;
  speaker: string | null;
  text: string;
  voice_id: string | null;
  audio_url: string | null;
  duration_sec: number | null;
  cost_usd: number | null;
  sort_order: number;
}

export interface StudioScene {
  id: string;
  project_id: string;
  idx: number;
  title: string | null;
  description: string | null;
  setting: string | null;
  image_prompt: string | null;
  image_url: string | null;
  image_cost_usd: number | null;
  segment_url: string | null;
  duration_sec: number | null;
  qc_failed: boolean;
  qc_detail: Record<string, unknown> | null;
  lines: StudioLine[];
}

export interface StudioProject {
  id: string;
  user_id: string;
  title: string;
  premise: string | null;
  source_script: string | null;
  written_by: string | null;
  status: string;
  final_video_url: string | null;
  final_poster_url: string | null;
  runtime_sec: number | null;
  qc_report: Record<string, unknown> | null;
  assembly_error: string | null;
  credits_spent: number;
  provider_cost_usd: number;
  created_at: string;
  updated_at: string;
  characters: StudioCharacter[];
  scenes: StudioScene[];
}

/* ---------------------------------------------------- presets + voices */

export interface StudioPreset {
  key: string;
  name: string;
  blurb: string;
  /** Served by /api/studio/presets/[key] (embedded asset). */
  referencePath: string;
  defaultVoiceId: string;
}

/**
 * The house cast: locked reference portraits generated once through
 * the Studio's own image route (google/gemini-2.5-flash-image,
 * $0.0387 each — the plan's ~$0.04 anchor) and shipped as embedded
 * assets (src/lib/studioPresetData.ts), the way Zahir's references
 * are locked for The Seer.
 */
export const STUDIO_PRESETS: StudioPreset[] = [
  {
    key: "the-builder",
    name: "The Builder",
    blurb: "A man in his late 30s. Work-worn, steady, says little.",
    referencePath: "/api/studio/presets/the-builder",
    defaultVoiceId: "ZthjuvLPty3kTMaNKVKb",
  },
  {
    key: "the-keeper",
    name: "The Keeper",
    blurb: "A woman in her mid 30s. Warm, grounded, misses nothing.",
    referencePath: "/api/studio/presets/the-keeper",
    defaultVoiceId: "T1LJmO1i3U7y9K38NWAy",
  },
  {
    key: "the-elder",
    name: "The Elder",
    blurb: "A man in his early 60s. Silver, quiet, carries the long view.",
    referencePath: "/api/studio/presets/the-elder",
    defaultVoiceId: "9kO3KAnFMqlK2p0A9Fnm",
  },
  {
    key: "the-stranger",
    name: "The Stranger",
    blurb: "A woman in her early 40s. Sharp, unreadable, arrives with a past.",
    referencePath: "/api/studio/presets/the-stranger",
    defaultVoiceId: "Z3R5wn05IrDiVCyEkUrK",
  },
];

export interface StudioVoice {
  id: string;
  name: string;
  blurb: string;
}

/**
 * The voice shelf: ElevenLabs voices, picked once per character and
 * locked for the project — the rule that keeps a character's voice
 * identical across every line. Includes the two voices already
 * proven in this workspace (The Seer's narrator and Wandarous).
 */
export const STUDIO_VOICES: StudioVoice[] = [
  {
    id: "JBFqnCBsd6RMkjVDRZzb",
    name: "George — Warm Storyteller",
    blurb: "Warm, captivating male narrator. The house default.",
  },
  {
    id: "9kO3KAnFMqlK2p0A9Fnm",
    name: "John — The Elder",
    blurb: "Deep, soft, unhurried. The Seer's locked narrator voice.",
  },
  {
    id: "ZthjuvLPty3kTMaNKVKb",
    name: "Jackson — Confident Narrator",
    blurb: "Resolute, credible American male.",
  },
  {
    id: "gUABw7pXQjhjt0kNFBTF",
    name: "Andrew — Smooth Audiobooks",
    blurb: "Smooth middle-aged American male.",
  },
  {
    id: "T1LJmO1i3U7y9K38NWAy",
    name: "Gigi Noir — Warm & Confident",
    blurb: "Warm, grounded young American female. Wandarous's voice.",
  },
  {
    id: "Z3R5wn05IrDiVCyEkUrK",
    name: "Arabella — Mysterious",
    blurb: "Young female narrator, mysterious and emotive.",
  },
  {
    id: "DLsHlh26Ugcm6ELvS0qi",
    name: "Ms. Walker — Warm Southern",
    blurb: "Comforting Southern female, feels like home.",
  },
  {
    id: "ZF6FPAbjXT4488VcRRnw",
    name: "Amelia — Bright & Young",
    blurb: "Young British female, clear and enthusiastic.",
  },
];

export const STUDIO_NARRATOR_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";

export function studioVoiceName(voiceId: string | null): string | null {
  if (!voiceId) return null;
  return STUDIO_VOICES.find((voice) => voice.id === voiceId)?.name ?? null;
}

/* ------------------------------------------------------------ storage */

export function studioPublicUrl(
  admin: SupabaseClient,
  path: string,
): string {
  const { data } = admin.storage.from(STUDIO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function studioUpload(
  admin: SupabaseClient,
  path: string,
  bytes: Buffer,
  contentType: string,
): Promise<string> {
  const { error } = await admin.storage
    .from(STUDIO_BUCKET)
    .upload(path, bytes, { contentType, upsert: true });
  if (error) {
    throw new Error(`Failed to store Studio file: ${error.message}`);
  }
  return studioPublicUrl(admin, path);
}

export function studioProjectPrefix(userId: string, projectId: string) {
  return `studio/${userId}/${projectId}`;
}

function imageExtension(contentType: string): string {
  if (contentType.includes("jpeg")) return "jpg";
  if (contentType.includes("webp")) return "webp";
  return "png";
}

/* ------------------------------------------------------- credit moves */

/**
 * Spend credits for one successful Studio generation, through the
 * Avatar Credits ledger. Unlimited accounts never spend. A ledger
 * failure after a successful generation is logged, never punished —
 * the member keeps what was made (the Avatar Builder's rule).
 */
export async function spendStudioCredits(
  admin: SupabaseClient,
  user: User,
  credits: AvatarCreditState,
  amount: number,
  ref: string,
): Promise<number | null> {
  if (credits.unlimited || amount <= 0) return credits.balance;
  try {
    return await applyAvatarCredit(admin, user.id, -amount, "spend", ref);
  } catch (error) {
    console.error("studio credit spend failed after success", ref, error);
    return credits.balance;
  }
}

/** Refuse-before-provider gate for a paid step. Returns an error
 * message when the member cannot pay, null when the step may run. */
export function creditGateError(
  credits: AvatarCreditState,
  amount: number,
): { code: string; error: string; status: number } | null {
  if (credits.unlimited) return null;
  if (!credits.available) {
    return {
      code: "credits_not_live",
      error:
        "Credits are still being switched on — nothing was charged. Generation opens the moment the credits ledger is live.",
      status: 503,
    };
  }
  if ((credits.balance ?? 0) < amount) {
    return {
      code: "no_credits",
      error:
        "You're out of credits — grab a pack and they'll land on this account automatically after checkout.",
      status: 402,
    };
  }
  return null;
}

/* --------------------------------------------------------- script draft */

export interface DraftLine {
  speaker: string;
  text: string;
}
export interface DraftScene {
  title: string;
  setting: string;
  description: string;
  imagePrompt: string;
  lines: DraftLine[];
}
export interface DraftCharacter {
  name: string;
  description: string;
}
export interface StudioDraft {
  title: string;
  characters: DraftCharacter[];
  scenes: DraftScene[];
}

const DRAFT_SYSTEM_PROMPT = [
  "You are the Wonder Studio script desk. You turn a member's premise",
  "or pasted script into ONE vertical micro-drama episode in the",
  "8-block shape: at most 8 scenes, 60-90 seconds of screen time.",
  "",
  "Rules:",
  "- Output ONLY a JSON object, no markdown fences, no commentary.",
  "- Shape: {\"title\": string, \"characters\": [{\"name\": string,",
  "  \"description\": string}], \"scenes\": [{\"title\": string,",
  "  \"setting\": string, \"description\": string, \"imagePrompt\": string,",
  "  \"lines\": [{\"speaker\": string, \"text\": string}]}]}",
  "- 2 to 4 characters. A character named \"Narrator\" is allowed and",
  "  needs no description.",
  `- Each scene: 1 to ${STUDIO_MAX_LINES_PER_SCENE} spoken lines. Each line at most`,
  `  ${STUDIO_MAX_LINE_CHARS} characters. Total spoken text across the episode at`,
  `  most ${STUDIO_MAX_TOTAL_SPOKEN_CHARS} characters (about 85 seconds of speech).`,
  "- Every scene needs an imagePrompt: a single vivid visual sentence",
  "  for a photoreal cinematic film still, vertical 9:16, naming which",
  "  characters appear and what they are doing.",
  "- Open on a hook in scene 1. Close scene 8 on a line that lands.",
  "- If the member pasted a script, keep their story and as much of",
  "  their wording as the limits allow; just split it into blocks.",
  "- No prices, no links, no stage directions inside spoken lines.",
].join("\n");

function clampDraft(raw: unknown): StudioDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const title =
    typeof record.title === "string" && record.title.trim()
      ? record.title.trim().slice(0, 120)
      : "Untitled episode";
  const characters: DraftCharacter[] = [];
  if (Array.isArray(record.characters)) {
    for (const entry of record.characters.slice(0, 4)) {
      const c = entry as Record<string, unknown>;
      if (typeof c?.name === "string" && c.name.trim()) {
        characters.push({
          name: c.name.trim().slice(0, 60),
          description:
            typeof c.description === "string"
              ? c.description.trim().slice(0, 400)
              : "",
        });
      }
    }
  }
  const scenes: DraftScene[] = [];
  let spoken = 0;
  if (Array.isArray(record.scenes)) {
    for (const entry of record.scenes.slice(0, STUDIO_MAX_SCENES)) {
      const s = entry as Record<string, unknown>;
      const lines: DraftLine[] = [];
      if (Array.isArray(s?.lines)) {
        for (const lineEntry of s.lines.slice(
          0,
          STUDIO_MAX_LINES_PER_SCENE,
        )) {
          const l = lineEntry as Record<string, unknown>;
          if (typeof l?.text === "string" && l.text.trim()) {
            const text = l.text.trim().slice(0, STUDIO_MAX_LINE_CHARS);
            if (spoken + text.length > STUDIO_MAX_TOTAL_SPOKEN_CHARS) {
              continue;
            }
            spoken += text.length;
            lines.push({
              speaker:
                typeof l.speaker === "string" && l.speaker.trim()
                  ? l.speaker.trim().slice(0, 60)
                  : "Narrator",
              text,
            });
          }
        }
      }
      scenes.push({
        title:
          typeof s?.title === "string" ? s.title.trim().slice(0, 80) : "",
        setting:
          typeof s?.setting === "string" ? s.setting.trim().slice(0, 200) : "",
        description:
          typeof s?.description === "string"
            ? s.description.trim().slice(0, 600)
            : "",
        imagePrompt:
          typeof s?.imagePrompt === "string"
            ? s.imagePrompt.trim().slice(0, 600)
            : "",
        lines,
      });
    }
  }
  if (scenes.length === 0) return null;
  return { title, characters, scenes };
}

/**
 * Draft (or re-draft) an episode's blocks from a premise or a pasted
 * script. FREE for members — drafting never touches credits. Returns
 * the draft plus the real provider cost of the call.
 */
export async function draftStudioScript(input: {
  premise?: string;
  script?: string;
}): Promise<{ draft: StudioDraft; costUsd: number | null }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured");
  const model = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";
  const source = input.script?.trim()
    ? `The member pasted this script. Split it into blocks:\n\n${input.script.slice(0, 6000)}`
    : `The member's premise: ${input.premise?.slice(0, 1000) ?? ""}`;

  const response = await fetchWithRetry(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://wonder-os.vercel.app",
        "X-Title": "Wonder OS - Wonder Studio (Script Desk)",
      },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        max_tokens: 2600,
        messages: [
          { role: "system", content: DRAFT_SYSTEM_PROMPT },
          { role: "user", content: source },
        ],
      }),
    },
  );
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { cost?: number };
  };
  const content = data.choices?.[0]?.message?.content?.trim() ?? "";
  const jsonStart = content.indexOf("{");
  const jsonEnd = content.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd <= jsonStart) {
    throw new Error("The script desk returned no usable draft");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(content.slice(jsonStart, jsonEnd + 1));
  } catch {
    throw new Error("The script desk returned no usable draft");
  }
  const draft = clampDraft(parsed);
  if (!draft) throw new Error("The script desk returned no usable draft");
  return {
    draft,
    costUsd: typeof data.usage?.cost === "number" ? data.usage.cost : null,
  };
}

/* ------------------------------------------------------ image generation */

/**
 * Generate ONE image through the Avatar Builder's proven OpenRouter
 * image route, optionally identity-referenced from locked character
 * portraits (the Seer method: the reference goes in as an image
 * input and the prompt orders the model to keep the same face).
 * Returns the image plus the real provider cost when OpenRouter
 * reports it.
 */
export async function generateStudioImage(input: {
  prompt: string;
  aspectRatio: "9:16" | "4:5";
  referenceDataUris?: string[];
}): Promise<{ image: GeneratedImage; costUsd: number | null }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured");
  const model =
    process.env.OPENROUTER_IMAGE_MODEL ?? "google/gemini-2.5-flash-image";

  const content: Array<Record<string, unknown>> = [
    { type: "text", text: input.prompt },
  ];
  for (const uri of input.referenceDataUris ?? []) {
    content.push({ type: "image_url", image_url: { url: uri } });
  }

  // The image model occasionally answers with text only (no image
  // part at all). One automatic retry inside the generation keeps
  // that provider quirk from reaching the member — the route still
  // charges only when an image actually lands, and the costs of
  // both attempts are summed honestly for the admin view.
  let totalCost: number | null = null;
  let imageRef: string | undefined;
  for (let attempt = 0; attempt < 2 && !imageRef; attempt++) {
    const response = await fetchWithRetry(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://wonder-os.vercel.app",
          "X-Title": "Wonder OS - Wonder Studio (Generate)",
        },
        body: JSON.stringify({
          model,
          modalities: ["image", "text"],
          image_config: { aspect_ratio: input.aspectRatio },
          messages: [{ role: "user", content }],
        }),
      },
    );
    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: unknown;
          images?: Array<{ image_url?: { url?: string } }>;
        };
      }>;
      usage?: { cost?: number };
    };
    if (typeof data.usage?.cost === "number") {
      totalCost = (totalCost ?? 0) + data.usage.cost;
    }
    const message = data.choices?.[0]?.message;
    imageRef = message?.images?.[0]?.image_url?.url;
    if (!imageRef && Array.isArray(message?.content)) {
      for (const part of message.content as Array<Record<string, unknown>>) {
        const partImage = part?.image_url as { url?: string } | undefined;
        if (partImage?.url) {
          imageRef = partImage.url;
          break;
        }
      }
    }
  }
  if (!imageRef) {
    throw new Error("Image generation returned no image data");
  }
  if (imageRef.startsWith("data:")) {
    const commaIndex = imageRef.indexOf(",");
    const header = commaIndex >= 0 ? imageRef.slice(0, commaIndex) : "";
    const headerMatch = header.match(/^data:([^;]+);base64$/);
    if (commaIndex < 0 || !headerMatch) {
      throw new Error("Image generation returned malformed data");
    }
    return {
      image: {
        bytes: Buffer.from(imageRef.slice(commaIndex + 1), "base64"),
        contentType: headerMatch[1] || "image/png",
      },
      costUsd: totalCost,
    };
  }
  const imageResponse = await fetchWithRetry(imageRef, { method: "GET" });
  const arrayBuffer = await imageResponse.arrayBuffer();
  return {
    image: {
      bytes: Buffer.from(arrayBuffer),
      contentType:
        imageResponse.headers.get("content-type")?.split(";")[0] ||
        "image/png",
    },
    costUsd: totalCost,
  };
}

/** Fetch a reference image (public URL) as a data URI for the
 * identity-referenced generation call. */
export async function fetchReferenceDataUri(
  url: string,
): Promise<string | null> {
  try {
    const response = await fetchWithRetry(url, { method: "GET" });
    const buffer = Buffer.from(await response.arrayBuffer());
    const contentType =
      response.headers.get("content-type")?.split(";")[0] || "image/jpeg";
    return `data:${contentType};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

/** The app origin for fetching shipped static assets (preset
 * portraits) from inside a route. */
export function appOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    "https://wonder-os.vercel.app"
  );
}

/* ------------------------------------------------------ voice generation */

export class StudioVoiceNotConfiguredError extends Error {
  constructor() {
    super(
      "Voice generation is still being switched on — the Studio's voice key has not been set yet. Nothing was charged.",
    );
    this.name = "StudioVoiceNotConfiguredError";
  }
}

export interface GeneratedVoiceLine {
  audio: Buffer;
  durationSec: number;
  alignment: unknown;
  characters: number;
  /** Estimated from the character count at ElevenLabs' published
   * per-character API rate for eleven_multilingual_v2 — the API
   * returns no per-call cost figure. */
  costUsdEstimate: number;
}

const ELEVENLABS_COST_PER_CHAR_USD = 0.0003;

/**
 * Generate ONE spoken line with ElevenLabs (eleven_multilingual_v2,
 * the EMZ/Seer voice system), with word timings for caption
 * placement. Needs ELEVENLABS_API_KEY in the server env.
 */
export async function generateStudioVoiceLine(input: {
  voiceId: string;
  text: string;
}): Promise<GeneratedVoiceLine> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new StudioVoiceNotConfiguredError();

  const response = await fetchWithRetry(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
      input.voiceId,
    )}/with-timestamps`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: input.text,
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    },
  );
  const data = (await response.json()) as {
    audio_base64?: string;
    alignment?: {
      characters?: string[];
      character_start_times_seconds?: number[];
      character_end_times_seconds?: number[];
    } | null;
  };
  if (!data.audio_base64) {
    throw new Error("Voice generation returned no audio");
  }
  const ends = data.alignment?.character_end_times_seconds ?? [];
  const durationSec = ends.length > 0 ? ends[ends.length - 1] : 0;
  return {
    audio: Buffer.from(data.audio_base64, "base64"),
    durationSec,
    alignment: data.alignment ?? null,
    characters: input.text.length,
    costUsdEstimate: input.text.length * ELEVENLABS_COST_PER_CHAR_USD,
  };
}

export function voiceConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY);
}

/* --------------------------------------------------------- data access */

const PROJECT_COLUMNS =
  "id, user_id, title, premise, source_script, written_by, status, " +
  "final_video_url, final_poster_url, runtime_sec, qc_report, " +
  "assembly_error, credits_spent, provider_cost_usd, created_at, updated_at";

export async function loadProject(
  admin: SupabaseClient,
  projectId: string,
  userId: string,
): Promise<StudioProject | null> {
  const { data: project, error } = await admin
    .from("studio_projects")
    .select(PROJECT_COLUMNS)
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !project) return null;

  const [charactersResult, scenesResult, linesResult] = await Promise.all([
    admin
      .from("studio_characters")
      .select(
        "id, project_id, name, kind, preset_key, description, voice_id, voice_name, reference_url, sort_order",
      )
      .eq("project_id", projectId)
      .order("sort_order", { ascending: true }),
    admin
      .from("studio_scenes")
      .select(
        "id, project_id, idx, title, description, setting, image_prompt, image_url, image_cost_usd, segment_url, duration_sec, qc_failed, qc_detail",
      )
      .eq("project_id", projectId)
      .order("idx", { ascending: true }),
    admin
      .from("studio_lines")
      .select(
        "id, scene_id, project_id, character_id, speaker, text, voice_id, audio_url, duration_sec, cost_usd, sort_order",
      )
      .eq("project_id", projectId)
      .order("sort_order", { ascending: true }),
  ]);

  const lines = (linesResult.data ?? []) as unknown as StudioLine[];
  const scenes = ((scenesResult.data ?? []) as unknown as Array<
    Omit<StudioScene, "lines">
  >).map((scene) => ({
    ...scene,
    lines: lines.filter((line) => line.scene_id === scene.id),
  }));

  return {
    ...(project as unknown as Omit<StudioProject, "characters" | "scenes">),
    characters: (charactersResult.data ??
      []) as unknown as StudioCharacter[],
    scenes,
  };
}

export async function listProjects(
  admin: SupabaseClient,
  userId: string,
): Promise<
  Array<
    Pick<
      StudioProject,
      | "id"
      | "title"
      | "status"
      | "final_video_url"
      | "final_poster_url"
      | "runtime_sec"
      | "credits_spent"
      | "created_at"
      | "updated_at"
    >
  >
> {
  const { data, error } = await admin
    .from("studio_projects")
    .select(
      "id, title, status, final_video_url, final_poster_url, runtime_sec, credits_spent, created_at, updated_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as unknown as Array<
    Pick<
      StudioProject,
      | "id"
      | "title"
      | "status"
      | "final_video_url"
      | "final_poster_url"
      | "runtime_sec"
      | "credits_spent"
      | "created_at"
      | "updated_at"
    >
  >;
}

/** Replace a project's cast + scenes + lines with a fresh draft
 * (drafting and re-drafting are free). Existing generated media is
 * discarded from the rows; the files stay in storage, orphaned but
 * harmless, exactly like superseded avatar generations. */
export async function replaceProjectDraft(
  admin: SupabaseClient,
  userId: string,
  projectId: string,
  draft: StudioDraft,
  extraCostUsd: number | null,
): Promise<void> {
  await admin.from("studio_lines").delete().eq("project_id", projectId);
  await admin.from("studio_scenes").delete().eq("project_id", projectId);
  await admin.from("studio_characters").delete().eq("project_id", projectId);

  const characterIds = new Map<string, string>();
  for (const [index, character] of draft.characters.entries()) {
    const { data, error } = await admin
      .from("studio_characters")
      .insert({
        project_id: projectId,
        user_id: userId,
        name: character.name,
        kind: "custom",
        description: character.description || null,
        sort_order: index,
      })
      .select("id")
      .single();
    if (error) throw new Error(`Failed to save cast: ${error.message}`);
    characterIds.set(character.name.toLowerCase(), (data as { id: string }).id);
  }

  for (const [sceneIndex, scene] of draft.scenes.entries()) {
    const { data: sceneRow, error } = await admin
      .from("studio_scenes")
      .insert({
        project_id: projectId,
        user_id: userId,
        idx: sceneIndex,
        title: scene.title || null,
        description: scene.description || null,
        setting: scene.setting || null,
        image_prompt: scene.imagePrompt || null,
      })
      .select("id")
      .single();
    if (error) throw new Error(`Failed to save scene: ${error.message}`);
    const sceneId = (sceneRow as { id: string }).id;
    for (const [lineIndex, line] of scene.lines.entries()) {
      const { error: lineError } = await admin.from("studio_lines").insert({
        scene_id: sceneId,
        project_id: projectId,
        user_id: userId,
        character_id:
          characterIds.get(line.speaker.toLowerCase()) ?? null,
        speaker: line.speaker,
        text: line.text,
        sort_order: sceneIndex * 10 + lineIndex,
      });
      if (lineError) {
        throw new Error(`Failed to save line: ${lineError.message}`);
      }
    }
  }

  const updates: Record<string, unknown> = {
    title: draft.title,
    status: "draft",
    final_video_url: null,
    final_poster_url: null,
    runtime_sec: null,
    qc_report: null,
    assembly_error: null,
    updated_at: new Date().toISOString(),
  };
  if (extraCostUsd) {
    const { data: current } = await admin
      .from("studio_projects")
      .select("provider_cost_usd")
      .eq("id", projectId)
      .maybeSingle();
    updates.provider_cost_usd =
      Number(
        (current as { provider_cost_usd?: number } | null)
          ?.provider_cost_usd ?? 0,
      ) + extraCostUsd;
  }
  const { error } = await admin
    .from("studio_projects")
    .update(updates)
    .eq("id", projectId)
    .eq("user_id", userId);
  if (error) throw new Error(`Failed to save draft: ${error.message}`);
}

/** Add a provider cost (real or estimated) to a project's running
 * total — the admin view's per-project real-cost figure. */
export async function addProjectCost(
  admin: SupabaseClient,
  projectId: string,
  costUsd: number | null,
): Promise<void> {
  if (!costUsd || costUsd <= 0) return;
  try {
    const { data } = await admin
      .from("studio_projects")
      .select("provider_cost_usd")
      .eq("id", projectId)
      .maybeSingle();
    const current = Number(
      (data as { provider_cost_usd?: number } | null)?.provider_cost_usd ?? 0,
    );
    await admin
      .from("studio_projects")
      .update({ provider_cost_usd: current + costUsd })
      .eq("id", projectId);
  } catch {
    // Cost bookkeeping must never break a generation.
  }
}

export async function addProjectCredits(
  admin: SupabaseClient,
  projectId: string,
  credits: number,
): Promise<void> {
  if (credits <= 0) return;
  try {
    const { data } = await admin
      .from("studio_projects")
      .select("credits_spent")
      .eq("id", projectId)
      .maybeSingle();
    const current = Number(
      (data as { credits_spent?: number } | null)?.credits_spent ?? 0,
    );
    await admin
      .from("studio_projects")
      .update({ credits_spent: current + credits })
      .eq("id", projectId);
  } catch {
    // Bookkeeping only — the ledger is the source of truth.
  }
}

export { getAvatarCreditState };
export type { AvatarCreditState };
export { imageExtension };
