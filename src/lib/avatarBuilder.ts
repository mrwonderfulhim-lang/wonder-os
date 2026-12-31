import "server-only";

import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import agentsConfig from "../../config/agents.json";

/**
 * The Avatar Builder (owner's spec, Dec 13, 2026 — the standalone
 * "Ai Agent Avatar Builder" HTML he shared; built the Wonder OS way
 * on Dec 31, 2026 at his word: "The avatar builder can we get it
 * working efficiently?").
 *
 * The standalone file called Google directly from the browser with an
 * empty apiKey — that design is rejected here. Everything provider-
 * facing runs server-side:
 *
 * - Refine: an OpenRouter chat completion (the app's existing brain —
 *   same transport pattern as the coach's `callCoachModel`), driven by
 *   the spec's prompt-engineer system prompt. The refined text never
 *   carries `--ar` parameters; the UI re-appends the chosen aspect.
 * - Generate: an OpenRouter image model. There is no Google/Gemini key
 *   in the app's env (see .env.example), so Imagen direct is not an
 *   option without a new key; the image model rides the existing
 *   OPENROUTER_API_KEY instead (default google/gemini-2.5-flash-image,
 *   override with OPENROUTER_IMAGE_MODEL). One image per generate,
 *   with the spec's exponential-backoff retry on 429s.
 *
 * Persistence needs no migration: generated PNGs live in the public
 * `app-media` bucket under `avatars/<target>/`, and a JSON manifest at
 * `avatars/manifest.json` records each target's current avatar and
 * generation history (prompt + URL + timestamp). The Mission Control
 * dashboard reads that same public manifest and puts the portrait on
 * the agent's card in place of the emoji. Migration
 * 202602080024_agent_avatars.sql adds the durable schema
 * (agents.avatar_url + avatar_generations) for when the owner applies
 * it; the builder works fully without it.
 *
 * Targets: the 22 named agents from config/agents.json, plus the
 * owner's personal target ("mrwonderfulhim (personal)"), whose default
 * prompt is the spec's high-contrast cinematic look. Agent defaults
 * are written in the app's documentary-realism DNA — the Wonder
 * palette (crimson, indigo, plum, gold) — with no "sigma / American
 * Psycho" language; that language belongs to the owner's personal
 * spec prompt only, and even there the shipped default is the spec's
 * second, cleaner version.
 */

export const AVATAR_BUCKET = "app-media";
export const AVATAR_MANIFEST_PATH = "avatars/manifest.json";
export const AVATAR_HISTORY_LIMIT = 12;
export const SUPPORTED_ASPECTS = [
  "4:5",
  "1:1",
  "3:4",
  "2:3",
  "3:2",
  "4:3",
  "9:16",
  "16:9",
] as const;

export interface AvatarTarget {
  id: string;
  kind: "agent" | "personal";
  name: string;
  role: string;
  emoji: string;
  color: string;
  defaultPrompt: string;
}

export interface AvatarGeneration {
  url: string;
  prompt: string;
  aspectRatio: string;
  createdAt: string;
}

export interface AvatarTargetState {
  currentUrl: string | null;
  history: AvatarGeneration[];
}

export type AvatarManifest = Record<string, AvatarTargetState>;

/** Slug used for target ids and storage paths — mirrored client-side. */
export function avatarTargetId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const PERSONAL_PROMPT =
  "Portrait of a stylish man in a sharp grey suit, looking directly at " +
  "the camera with an intense, expressionless stare. High-contrast " +
  "cinematic lighting, deep shadows, strong jawline, extremely sharp " +
  "focus. The image uses a cold color palette with dark, muted tones. " +
  "--ar 4:5";

/**
 * Per-agent portrait archetypes, written in the app's documentary-
 * realism DNA. The base palette is always the Wonder palette; the
 * accent is the agent's own card color, named.
 */
const AGENT_ARCHETYPES: Record<
  string,
  { subject: string; accent: string }
> = {
  Wondrissa: {
    subject:
      "a serene, luminous woman with a warm, steady gaze — the calm face " +
      "of the house, quiet authority and deep kindness in equal measure",
    accent: "violet",
  },
  LeadSlayer: {
    subject:
      "a focused man with a closer's calm intensity, unhurried and exact",
    accent: "crimson red",
  },
  OmniKraken: {
    subject:
      "a sharp-minded operator in the glow of many screens, everywhere " +
      "at once and completely composed",
    accent: "cyan",
  },
  "Call Guardian": {
    subject:
      "a warm, reassuring presence with a headset resting at the collar — " +
      "the voice that answers first",
    accent: "sky blue",
  },
  "Commitment Commander": {
    subject:
      "a disciplined, upright figure with a drill-sergeant's posture " +
      "softened by a mentor's patience",
    accent: "orange",
  },
  Cybertron: {
    subject:
      "a composed systems thinker framed by clean geometric light, half " +
      "strategist, half machine-mind",
    accent: "indigo",
  },
  SoulLedger: {
    subject:
      "a meticulous keeper of the books, reading glasses low, numbers " +
      "reflected in warm lamplight",
    accent: "amber gold",
  },
  GroundedGuide: {
    subject:
      "a grounded guide in earth tones, hands calm — the steadiness of " +
      "someone who has sat with many storms",
    accent: "emerald green",
  },
  GrowthPilot: {
    subject:
      "an energetic marketer mid-thought, eyes on the horizon, momentum " +
      "in the posture",
    accent: "green",
  },
  HeartScribe: {
    subject:
      "a writer with ink-stained fingers and a faraway look, a notebook " +
      "held close",
    accent: "pink",
  },
  HabitForge: {
    subject:
      "a strong, patient builder at a workbench, sleeves rolled, mid-craft",
    accent: "warm orange",
  },
  QuestMaster: {
    subject:
      "a navigator with a compass at the chest, maps and starlight behind",
    accent: "blue",
  },
  MirrorMind: {
    subject:
      "a watchful researcher beside a tall mirror, seeing what others miss",
    accent: "purple",
  },
  PromptSmith: {
    subject:
      "a creative engineer sparking ideas, light bending like language " +
      "around the hands",
    accent: "yellow gold",
  },
  DataSage: {
    subject:
      "a calm analyst before soft charts of light, turning numbers into " +
      "clarity",
    accent: "teal",
  },
  BrandGuardian: {
    subject:
      "a vigilant guardian at a doorway, shield-light at the shoulder, " +
      "protective and unshaken",
    accent: "rose red",
  },
  "Shadow Work": {
    subject:
      "a quiet figure half in shadow and half in soft light, unafraid of " +
      "the dark",
    accent: "slate",
  },
  "Minister Luthor Wondrous": {
    subject:
      "a dignified minister in a dark suit with a gold accent, hands " +
      "folded, pastoral calm",
    accent: "gold",
  },
  "Lemme Wonder": {
    subject:
      "a thoughtful dreamer looking up mid-question, wonder written " +
      "plainly on the face",
    accent: "light blue",
  },
  Wondrisimo: {
    subject:
      "a theatrical, expressive performer in dramatic light, a mask " +
      "resting at the side, fully themselves",
    accent: "lavender",
  },
  "Wonder Architect": {
    subject:
      "an architect before rising columns of light, drafting the future " +
      "with steady hands",
    accent: "silver",
  },
  "Wonderful Kami": {
    subject:
      "a gentle, serene presence among soft petals of light, kind and " +
      "unhurried",
    accent: "soft pink",
  },
};

function agentDefaultPrompt(agent: {
  name: string;
  role: string;
  description: string;
}): string {
  const archetype = AGENT_ARCHETYPES[agent.name];
  const subject = archetype
    ? archetype.subject
    : `a poised professional who embodies the role "${agent.role}" — ${agent.description}`;
  const accent = archetype ? archetype.accent : "gold";
  return (
    `Documentary-realism cinematic portrait of ${subject}. This is ` +
    `${agent.name}, ${agent.role} of Wonder OS: ${agent.description}. ` +
    "Photoreal, sharp focus, deep shadows, cinematic lighting in the " +
    "Wonder palette — crimson, indigo and plum depths with warm gold " +
    `highlights, and a thread of ${accent} light at the edge of frame. ` +
    "Looking directly into the camera, calm and grounded. --ar 4:5"
  );
}

interface AgentConfigEntry {
  name: string;
  role: string;
  emoji: string;
  color: string;
  description: string;
}

export const AVATAR_TARGETS: AvatarTarget[] = [
  ...((agentsConfig.agents ?? []) as AgentConfigEntry[]).map((agent) => ({
    id: avatarTargetId(agent.name),
    kind: "agent" as const,
    name: agent.name,
    role: agent.role,
    emoji: agent.emoji,
    color: agent.color,
    defaultPrompt: agentDefaultPrompt(agent),
  })),
  {
    id: "personal",
    kind: "personal",
    name: "mrwonderfulhim",
    role: "Personal — the man himself",
    emoji: "👑",
    color: "#d4af37",
    defaultPrompt: PERSONAL_PROMPT,
  },
];

export function findAvatarTarget(id: string): AvatarTarget | undefined {
  return AVATAR_TARGETS.find((target) => target.id === id);
}

/**
 * Member auth, identical in shape to the Wondrissa/Coach routes: the
 * request carries the member's own Supabase access token as a Bearer
 * token; it is verified against Supabase Auth before anything runs.
 */
export async function authenticateMember(request: Request): Promise<
  | { admin: SupabaseClient; user: User }
  | { error: NextResponse }
> {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (!token) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Missing Authorization: Bearer <access token>" },
        { status: 401 },
      ),
    };
  }
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Invalid or expired access token" },
        { status: 401 },
      ),
    };
  }
  return { admin, user: data.user };
}

/**
 * The spec's fetchWithRetry, ported server-side: exponential backoff
 * (2^i seconds + up to 1s jitter) on HTTP 429 and on transient
 * network/5xx failures. Other 4xx responses throw immediately with
 * the provider's own message, so a real blocker (e.g. no credit)
 * surfaces fast and honestly instead of after five retries.
 */
export async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = 5,
): Promise<Response> {
  let lastError: Error | undefined;
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      const retryable =
        response.status === 429 || response.status >= 500;
      let detail = `HTTP error! status: ${response.status}`;
      try {
        const errorData = (await response.clone().json()) as {
          error?: { message?: string } | string;
        };
        if (typeof errorData.error === "string") detail = errorData.error;
        else if (errorData.error?.message) detail = errorData.error.message;
      } catch {
        // Non-JSON error body — keep the status-based message.
      }
      if (!retryable || i === retries - 1) throw new Error(detail);
      lastError = new Error(detail);
    } catch (error) {
      if (i === retries - 1) throw error;
      lastError = error instanceof Error ? error : new Error(String(error));
    }
    const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw lastError ?? new Error("Failed after repeated retries.");
}

const REFINE_SYSTEM_PROMPT =
  "You are an expert AI image prompt engineer. Rewrite the user's " +
  "prompt to be more descriptive, cinematic, and detailed for " +
  "generating a high-quality, professional, high-contrast avatar " +
  "image. Focus on visual and lighting quality. Do not add any new " +
  "subjects or styles unless you are enhancing the existing ones. " +
  "Crucially, do not include any aspect ratio or styling parameters " +
  "(like '--ar' or '--stylize') in the output.";

/** Refine a prompt via the app's OpenRouter chat transport. */
export async function refineAvatarPrompt(prompt: string): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured");
  const model = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";

  const response = await fetchWithRetry(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://wonder-os.vercel.app",
        "X-Title": "Wonder OS - Avatar Builder (Refine)",
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 600,
        messages: [
          { role: "system", content: REFINE_SYSTEM_PROMPT },
          {
            role: "user",
            content: `Refine this prompt for cinematic AI image generation: "${prompt}"`,
          },
        ],
      }),
    },
  );

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const refined = data.choices?.[0]?.message?.content?.trim();
  if (!refined) throw new Error("Refinement returned no text");
  // Defensive: the refined text must never carry parameters — the UI
  // re-appends the chosen aspect itself.
  return refined.replace(/--(ar|stylize)\s*\S+/gi, "").trim();
}

export interface GeneratedImage {
  bytes: Buffer;
  contentType: string;
}

/**
 * Generate ONE image via the OpenRouter image model. The response
 * carries the image as a data URI on message.images (OpenRouter's
 * image-generation shape); a plain image URL is handled too.
 */
export async function generateAvatarImage(
  prompt: string,
  aspectRatio: string,
): Promise<GeneratedImage> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured");
  const model =
    process.env.OPENROUTER_IMAGE_MODEL ?? "google/gemini-2.5-flash-image";

  const response = await fetchWithRetry(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://wonder-os.vercel.app",
        "X-Title": "Wonder OS - Avatar Builder (Generate)",
      },
      body: JSON.stringify({
        model,
        modalities: ["image", "text"],
        image_config: { aspect_ratio: aspectRatio },
        messages: [{ role: "user", content: prompt }],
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
  };
  const message = data.choices?.[0]?.message;
  let imageRef = message?.images?.[0]?.image_url?.url;
  if (!imageRef && Array.isArray(message?.content)) {
    for (const part of message.content as Array<Record<string, unknown>>) {
      const partImage = part?.image_url as { url?: string } | undefined;
      if (partImage?.url) {
        imageRef = partImage.url;
        break;
      }
      if (part?.type === "image_url") {
        const nested = part.image_url as { url?: string } | undefined;
        if (nested?.url) {
          imageRef = nested.url;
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
      bytes: Buffer.from(imageRef.slice(commaIndex + 1), "base64"),
      contentType: headerMatch[1] || "image/png",
    };
  }

  const imageResponse = await fetchWithRetry(imageRef, { method: "GET" });
  const arrayBuffer = await imageResponse.arrayBuffer();
  return {
    bytes: Buffer.from(arrayBuffer),
    contentType:
      imageResponse.headers.get("content-type")?.split(";")[0] ||
      "image/png",
  };
}

/** Split a trailing `--ar X:Y` off a prompt (the spec's behavior). */
export function parseAspectFromPrompt(prompt: string): {
  prompt: string;
  aspectRatio: string | null;
} {
  const match = prompt.match(/--ar\s*(\d+:\d+)/);
  if (!match) return { prompt: prompt.trim(), aspectRatio: null };
  return {
    prompt: prompt.replace(match[0], "").trim(),
    aspectRatio: match[1],
  };
}

/** Read the avatar manifest from Storage. Missing/corrupt → empty. */
export async function loadAvatarManifest(
  admin: SupabaseClient,
): Promise<AvatarManifest> {
  try {
    const { data, error } = await admin.storage
      .from(AVATAR_BUCKET)
      .download(AVATAR_MANIFEST_PATH);
    if (error || !data) return {};
    const parsed = JSON.parse(await data.text()) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const manifest: AvatarManifest = {};
    for (const [key, value] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      const state = value as Partial<AvatarTargetState> | null;
      manifest[key] = {
        currentUrl:
          typeof state?.currentUrl === "string" ? state.currentUrl : null,
        history: Array.isArray(state?.history)
          ? (state.history as AvatarGeneration[]).filter(
              (entry) =>
                entry &&
                typeof entry.url === "string" &&
                typeof entry.prompt === "string",
            )
          : [],
      };
    }
    return manifest;
  } catch {
    return {};
  }
}

async function saveAvatarManifest(
  admin: SupabaseClient,
  manifest: AvatarManifest,
): Promise<void> {
  const { error } = await admin.storage
    .from(AVATAR_BUCKET)
    .upload(AVATAR_MANIFEST_PATH, JSON.stringify(manifest, null, 2), {
      contentType: "application/json",
      upsert: true,
      cacheControl: "0",
    });
  if (error) {
    throw new Error(`Failed to save avatar manifest: ${error.message}`);
  }
}

/**
 * Upload one generated image, record it in the target's history, and
 * make it the target's current avatar. Returns the public URL and the
 * target's new state.
 */
export async function recordAvatarGeneration(
  admin: SupabaseClient,
  target: AvatarTarget,
  image: GeneratedImage,
  prompt: string,
  aspectRatio: string,
): Promise<{ url: string; state: AvatarTargetState }> {
  const extension = image.contentType.includes("jpeg")
    ? "jpg"
    : image.contentType.includes("webp")
      ? "webp"
      : "png";
  const path = `avatars/${target.id}/${Date.now()}.${extension}`;
  const { error: uploadError } = await admin.storage
    .from(AVATAR_BUCKET)
    .upload(path, image.bytes, {
      contentType: image.contentType,
      upsert: false,
    });
  if (uploadError) {
    throw new Error(`Failed to store avatar image: ${uploadError.message}`);
  }
  const { data: publicData } = admin.storage
    .from(AVATAR_BUCKET)
    .getPublicUrl(path);
  const url = publicData.publicUrl;

  const manifest = await loadAvatarManifest(admin);
  const state: AvatarTargetState = manifest[target.id] ?? {
    currentUrl: null,
    history: [],
  };
  const entry: AvatarGeneration = {
    url,
    prompt,
    aspectRatio,
    createdAt: new Date().toISOString(),
  };
  state.history = [entry, ...state.history].slice(0, AVATAR_HISTORY_LIMIT);
  state.currentUrl = url;
  manifest[target.id] = state;
  await saveAvatarManifest(admin, manifest);
  return { url, state };
}

/** Set a target's current avatar to one of its history entries. */
export async function applyAvatarFromHistory(
  admin: SupabaseClient,
  target: AvatarTarget,
  url: string,
): Promise<AvatarTargetState> {
  const manifest = await loadAvatarManifest(admin);
  const state: AvatarTargetState = manifest[target.id] ?? {
    currentUrl: null,
    history: [],
  };
  if (!state.history.some((entry) => entry.url === url)) {
    throw new Error("That image is not in this target's history");
  }
  state.currentUrl = url;
  manifest[target.id] = state;
  await saveAvatarManifest(admin, manifest);
  return state;
}

/* ------------------------------------------------------- My Avatar mode
 *
 * The client side of the builder (owner's ruling, Dec 31, 2026): a
 * signed-in member generates THEIR OWN portrait, which becomes their
 * profile avatar everywhere the app shows it (profiles.avatar_url —
 * the directory, the community, the greeter all read that one field).
 *
 * Member generations live apart from the house targets: images under
 * avatars/members/<user-id>/ and manifest state under the key
 * `member-<user-id>`, so a member's history is only ever their own.
 * Credit spending for these generations lives in avatarCredits.ts;
 * this section is storage + profile application only.
 */

export const MEMBER_AVATAR_TARGET_ID = "my-avatar";

export function memberManifestKey(userId: string): string {
  return `member-${userId}`;
}

export async function loadMemberAvatarState(
  admin: SupabaseClient,
  userId: string,
): Promise<AvatarTargetState> {
  const manifest = await loadAvatarManifest(admin);
  return (
    manifest[memberManifestKey(userId)] ?? { currentUrl: null, history: [] }
  );
}

/**
 * Make an image the member's profile avatar (profiles.avatar_url).
 * If the member has no profiles row yet (an account that predates
 * the signup trigger), one is created as a client — an existing row's
 * role is never touched.
 */
export async function setProfileAvatar(
  admin: SupabaseClient,
  userId: string,
  url: string,
): Promise<void> {
  const { data, error } = await admin
    .from("profiles")
    .update({ avatar_url: url })
    .eq("id", userId)
    .select("id");
  if (error) {
    throw new Error(`Failed to set profile avatar: ${error.message}`);
  }
  if (!data || data.length === 0) {
    const { error: insertError } = await admin
      .from("profiles")
      .insert({ id: userId, role: "client", avatar_url: url });
    if (insertError) {
      throw new Error(
        `Failed to set profile avatar: ${insertError.message}`,
      );
    }
  }
}

/** The member's current profile avatar URL, if any. */
export async function loadProfileAvatarUrl(
  admin: SupabaseClient,
  userId: string,
): Promise<string | null> {
  try {
    const { data, error } = await admin
      .from("profiles")
      .select("avatar_url")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return null;
    const url = (data as { avatar_url?: unknown }).avatar_url;
    return typeof url === "string" ? url : null;
  } catch {
    return null;
  }
}

/**
 * Upload one generated portrait for a member, record it in their own
 * history, and apply it — as their builder current AND their profile
 * avatar. Returns the public URL and their new state.
 */
export async function recordMemberAvatarGeneration(
  admin: SupabaseClient,
  userId: string,
  image: GeneratedImage,
  prompt: string,
  aspectRatio: string,
): Promise<{ url: string; state: AvatarTargetState }> {
  const extension = image.contentType.includes("jpeg")
    ? "jpg"
    : image.contentType.includes("webp")
      ? "webp"
      : "png";
  const path = `avatars/members/${userId}/${Date.now()}.${extension}`;
  const { error: uploadError } = await admin.storage
    .from(AVATAR_BUCKET)
    .upload(path, image.bytes, {
      contentType: image.contentType,
      upsert: false,
    });
  if (uploadError) {
    throw new Error(`Failed to store avatar image: ${uploadError.message}`);
  }
  const { data: publicData } = admin.storage
    .from(AVATAR_BUCKET)
    .getPublicUrl(path);
  const url = publicData.publicUrl;

  const manifest = await loadAvatarManifest(admin);
  const key = memberManifestKey(userId);
  const state: AvatarTargetState = manifest[key] ?? {
    currentUrl: null,
    history: [],
  };
  const entry: AvatarGeneration = {
    url,
    prompt,
    aspectRatio,
    createdAt: new Date().toISOString(),
  };
  state.history = [entry, ...state.history].slice(0, AVATAR_HISTORY_LIMIT);
  state.currentUrl = url;
  manifest[key] = state;
  await saveAvatarManifest(admin, manifest);
  await setProfileAvatar(admin, userId, url);
  return { url, state };
}

/** Put one of the member's own earlier generations back on their
 * profile. The URL must exist in THEIR history — nobody can apply
 * another member's (or an agent's) image as their avatar. */
export async function applyMemberAvatarFromHistory(
  admin: SupabaseClient,
  userId: string,
  url: string,
): Promise<AvatarTargetState> {
  const manifest = await loadAvatarManifest(admin);
  const key = memberManifestKey(userId);
  const state: AvatarTargetState = manifest[key] ?? {
    currentUrl: null,
    history: [],
  };
  if (!state.history.some((entry) => entry.url === url)) {
    throw new Error("That image is not in your avatar history");
  }
  state.currentUrl = url;
  manifest[key] = state;
  await saveAvatarManifest(admin, manifest);
  await setProfileAvatar(admin, userId, url);
  return state;
}
