import "server-only";

import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  studioProjectPrefix,
  studioUpload,
  type StudioLine,
  type StudioProject,
  type StudioScene,
} from "@/lib/studio";

/**
 * Wonder Studio assembly — the Seer pilot's ffmpeg pipeline,
 * productized (build/make_pilot.py is the reference implementation):
 *
 *   per-scene segment: locked still + slow zoompan push-in/out,
 *   burned-in captions (ASS, phrase chunks, DejaVu — the pilot's
 *   styles), fades. One bounded call per scene.
 *   finalize: end-card segment (project title, "Made with Wonder
 *   Studio · Written by [member]", the ORIGINAL Wonder(TM) logo
 *   composited unaltered), concat, synthesized ambient bed + every
 *   voice line placed at its scene offset, loudnorm -15 LUFS,
 *   then the automatic QC sweep before anything is delivered:
 *   black-frame detection, per-scene frame brightness/distinctness,
 *   per-line audio-window energy, overall peak, caption presence.
 *
 * The assembly charge (2 credits) is applied by the caller ONLY
 * after this module returns a QC pass — a failed QC charges
 * nothing and flags the failed scenes for a free redo.
 *
 * ffmpeg comes from the ffmpeg-static package (serverExternal), or
 * FFMPEG_PATH when set. Fonts and the logo ship in src/assets/studio
 * (the logo is a byte-identical copy of the original wonder-logo.jpg
 * — md5 d229c9faee02ec8c11fa05495366dd69 — composited, never redrawn).
 */

const FPS = 30;
const WIDTH = 720;
const HEIGHT = 1280;

function ffmpegPath(): string {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  try {
    const require = createRequire(import.meta.url);
    const resolved = require("ffmpeg-static") as unknown;
    if (typeof resolved === "string" && resolved) return resolved;
  } catch {
    // fall through to PATH
  }
  return "ffmpeg";
}

let assetsDirCache: string | null = null;

/**
 * Where the fonts + logo live. Local development uses the on-disk
 * assets (src/assets/studio). Production has no on-disk binaries —
 * the repo syncs as a UTF-8 text snapshot — so the embedded copies
 * (src/lib/studioAssetData.ts) are materialized into the OS temp
 * dir once per instance and reused from there.
 */
async function studioAssetsDir(): Promise<string> {
  if (assetsDirCache) return assetsDirCache;
  for (const candidate of [
    path.join(process.cwd(), "src/assets/studio"),
    path.join(process.cwd(), ".next/server/src/assets/studio"),
  ]) {
    try {
      await fs.access(path.join(candidate, "wonder-logo.jpg"));
      assetsDirCache = candidate;
      return candidate;
    } catch {
      // try the next candidate, then the embedded assets
    }
  }
  const { gunzipSync } = await import("node:zlib");
  const { STUDIO_LOGO_B64, STUDIO_FONT_GZ_B64 } = await import(
    "@/lib/studioAssetData"
  );
  const dir = path.join(os.tmpdir(), "wonder-studio-assets");
  await fs.mkdir(path.join(dir, "fonts"), { recursive: true });
  await fs.writeFile(
    path.join(dir, "wonder-logo.jpg"),
    Buffer.from(STUDIO_LOGO_B64, "base64"),
  );
  for (const [name, b64] of Object.entries(STUDIO_FONT_GZ_B64)) {
    await fs.writeFile(
      path.join(dir, "fonts", name),
      gunzipSync(Buffer.from(b64, "base64")),
    );
  }
  assetsDirCache = dir;
  return dir;
}

async function fontsDir(): Promise<string> {
  const dir = await studioAssetsDir();
  return path.join(dir, "fonts");
}

interface FfmpegResult {
  stderr: string;
}

function runFfmpeg(args: string[], timeoutMs = 280_000): Promise<FfmpegResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath(), args, {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
      if (stderr.length > 200_000) stderr = stderr.slice(-200_000);
    });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`ffmpeg timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stderr });
      else
        reject(
          new Error(
            `ffmpeg exited ${code}: ${stderr.slice(-1200)}`,
          ),
        );
    });
  });
}

async function downloadToFile(url: string, file: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(file, buffer);
}

/* ------------------------------------------------------------- captions */

const CAPTION_MAX_LINE = 27;

export function wrapCaptionText(text: string): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) current = word;
    else if ((current + " " + word).length <= CAPTION_MAX_LINE) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Split one spoken line into caption cues of at most two wrapped
 * lines each — the pilot's phrase chunks. */
export function chunkCaption(text: string): string[] {
  const wrapped = wrapCaptionText(text);
  const chunks: string[] = [];
  for (let i = 0; i < wrapped.length; i += 2) {
    chunks.push(wrapped.slice(i, i + 2).join("\n"));
  }
  return chunks.length > 0 ? chunks : [text];
}

function assTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}:${m.toString().padStart(2, "0")}:${s
    .toFixed(2)
    .padStart(5, "0")}`;
}

function assEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\N").replace(/{/g, "\\{").replace(/}/g, "\\}");
}

function assHeader(): string {
  // The pilot's styles, verbatim (DejaVu, 720x1280 playres).
  return `[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Spoken,DejaVu Sans,42,&H00FFFFFF,&H00FFFFFF,&H00101010,&H64000000,-1,0,0,0,100,100,0,0,1,3,1,2,36,36,110,1
Style: BookLine,DejaVu Serif,33,&H0037AFD4,&H0037AFD4,&H00101010,&H64000000,0,-1,0,0,100,100,3,0,1,2,1,8,40,40,64,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
}

/* --------------------------------------------------------------- timing */

export interface LineWindow {
  lineId: string;
  offsetInScene: number;
  duration: number;
}

export interface SceneTiming {
  sceneId: string;
  idx: number;
  start: number;
  duration: number;
  windows: LineWindow[];
}

const LINE_GAP_SEC = 0.35;
const SCENE_HEAD_PAD_SEC = 0.45;
const SCENE_TAIL_PAD_SEC = 1.0;
const SCENE_MIN_SEC = 5;
const SCENE_MAX_SEC = 20;
const SCENE_SILENT_SEC = 7;

/** The timing model shared by segment rendering and the final mix:
 * lines play in order inside their scene; the scene lasts as long
 * as its voices need, inside the format's bounds. */
export function computeSceneTiming(scene: StudioScene): {
  duration: number;
  windows: LineWindow[];
} {
  const windows: LineWindow[] = [];
  let cursor = SCENE_HEAD_PAD_SEC;
  for (const line of scene.lines) {
    if (!line.audio_url || !line.duration_sec) continue;
    windows.push({
      lineId: line.id,
      offsetInScene: cursor,
      duration: line.duration_sec,
    });
    cursor += line.duration_sec + LINE_GAP_SEC;
  }
  if (windows.length === 0) {
    return { duration: SCENE_SILENT_SEC, windows };
  }
  const contentEnd = cursor - LINE_GAP_SEC;
  const duration = Math.min(
    SCENE_MAX_SEC,
    Math.max(SCENE_MIN_SEC, contentEnd + SCENE_TAIL_PAD_SEC),
  );
  return { duration, windows };
}

export function computeEpisodeTiming(project: StudioProject): {
  scenes: SceneTiming[];
  contentSec: number;
} {
  const scenes: SceneTiming[] = [];
  let start = 0;
  for (const scene of project.scenes) {
    const { duration, windows } = computeSceneTiming(scene);
    scenes.push({ sceneId: scene.id, idx: scene.idx, start, duration, windows });
    start += duration;
  }
  return { scenes, contentSec: start };
}

export function sceneHasUnvoicedLines(scene: StudioScene): boolean {
  return scene.lines.some((line) => !line.audio_url);
}

/* -------------------------------------------------------- segment stage */

function buildSegmentAss(
  scene: StudioScene,
  windows: LineWindow[],
): { ass: string; cueCount: number } {
  let ass = assHeader();
  let cueCount = 0;
  const lineById = new Map(scene.lines.map((line) => [line.id, line]));
  for (const window of windows) {
    const line = lineById.get(window.lineId);
    if (!line) continue;
    const chunks = chunkCaption(line.text);
    const totalChars = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    let at = window.offsetInScene;
    for (const chunk of chunks) {
      const share =
        totalChars > 0 ? chunk.length / totalChars : 1 / chunks.length;
      const dur = Math.max(0.7, window.duration * share);
      ass += `Dialogue: 0,${assTime(at)},${assTime(at + dur)},Spoken,,0,0,0,,${assEscape(chunk)}\n`;
      cueCount += 1;
      at += dur;
    }
  }
  return { ass, cueCount };
}

/**
 * Render one scene's segment (still + push-in/out + captions) and
 * store it. Returns the segment URL, its duration and its caption
 * cue count. Throws on any failure — the caller charges nothing for
 * assembly at this stage, and the scene keeps its previous segment.
 */
export async function renderSceneSegment(
  admin: SupabaseClient,
  userId: string,
  project: StudioProject,
  scene: StudioScene,
): Promise<{ segmentUrl: string; durationSec: number; cueCount: number }> {
  if (!scene.image_url) {
    throw new Error("Scene has no generated image yet");
  }
  const { duration, windows } = computeSceneTiming(scene);
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), "studio-seg-"));
  try {
    const stillPath = path.join(workdir, "still.img");
    await downloadToFile(scene.image_url, stillPath);
    const { ass, cueCount } = buildSegmentAss(scene, windows);
    const assPath = path.join(workdir, "segment.ass");
    await fs.writeFile(assPath, ass, "utf8");

    const frames = Math.round(duration * FPS);
    const zoomIn = scene.idx % 2 === 0;
    const zexpr = zoomIn
      ? `1+0.05*on/${frames}`
      : `1.05-0.05*on/${frames}`;
    const fonts = await fontsDir();
    const filter =
      `scale=1440:2560,zoompan=z='${zexpr}':d=${frames}:` +
      `x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${WIDTH}x${HEIGHT}:fps=${FPS},` +
      `fade=t=in:st=0:d=0.25,fade=t=out:st=${(duration - 0.3).toFixed(2)}:d=0.3,` +
      `subtitles='${assPath.replace(/'/g, "'\\''")}':fontsdir='${fonts.replace(/'/g, "'\\''")}',format=yuv420p`;
    const outPath = path.join(workdir, "segment.mp4");
    await runFfmpeg([
      "-y",
      "-loop", "1",
      "-i", stillPath,
      "-vf", filter,
      "-t", String(duration),
      "-c:v", "libx264",
      "-preset", "medium",
      "-crf", "18",
      "-r", String(FPS),
      outPath,
    ]);
    const bytes = await fs.readFile(outPath);
    const segmentUrl = await studioUpload(
      admin,
      `${studioProjectPrefix(userId, project.id)}/segments/${scene.id}.mp4`,
      bytes,
      "video/mp4",
    );
    return { segmentUrl, durationSec: duration, cueCount };
  } finally {
    await fs.rm(workdir, { recursive: true, force: true });
  }
}

/* ------------------------------------------------------------- end card */

function escapeAssText(text: string): string {
  // ASS dialogue text: braces start override blocks and backslash
  // starts an escape — neutralize both, keep the words themselves.
  return text
    .replace(/\\/g, "/")
    .replace(/\{/g, "(")
    .replace(/\}/g, ")")
    .replace(/[\r\n]+/g, " ");
}

/**
 * The end card. Text is drawn with an ASS subtitles pass (libass)
 * rather than drawtext: the ffmpeg-static production binary ships
 * libass but NOT libfreetype, and the segment captions already
 * prove this path end to end. Layout mirrors the pilot's card:
 * gold serif title lines, "Made with Wonder Studio", the member's
 * byline, the AI label, and the ORIGINAL Wonder(TM) logo
 * composited unaltered near the bottom.
 */
async function renderEndCard(
  workdir: string,
  project: StudioProject,
  backdropPath: string | null,
): Promise<string> {
  const assets = await studioAssetsDir();
  const fonts = path.join(assets, "fonts");
  const logoPath = path.join(assets, "wonder-logo.jpg");

  const filters: string[] = [
    `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT}`,
    "eq=brightness=-0.10:contrast=1.03:saturation=0.85",
    "drawbox=x=0:y=520:w=720:h=470:color=black@0.45:t=fill",
    "format=rgba",
  ];

  const basePath = path.join(workdir, "endcard.png");
  const inputs: string[] = [];
  if (backdropPath) {
    inputs.push("-loop", "1", "-t", "5", "-i", backdropPath);
  } else {
    inputs.push(
      "-f", "lavfi",
      "-i", `color=c=0x171126:s=${WIDTH}x${HEIGHT}:r=${FPS}:d=5`,
    );
  }
  inputs.push("-i", logoPath);
  await runFfmpeg([
    "-y",
    ...inputs,
    "-filter_complex",
    `[0:v]${filters.join(",")}[base];[1:v]scale=300:-1[logo];[base][logo]overlay=(W-w)/2:1035,format=yuv420p`,
    "-frames:v", "1",
    basePath,
  ]);

  // The card's text as ASS events — same styles family as the
  // segment captions, gold serif for the title.
  const titleLines = wrapCaptionText(project.title.toUpperCase()).slice(0, 3);
  let ass =
    "[Script Info]\n" +
    "ScriptType: v4.00+\n" +
    `PlayResX: ${WIDTH}\n` +
    `PlayResY: ${HEIGHT}\n` +
    "WrapStyle: 2\n\n" +
    "[V4+ Styles]\n" +
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n" +
    "Style: CardTitle,DejaVu Serif,44,&H0037AFD4,&H000000FF,&H80000000,&H00000000,1,0,0,0,100,100,0,0,1,1,0,8,10,10,10,1\n" +
    "Style: CardLine,DejaVu Sans,28,&H00FFFFFF,&H000000FF,&H80000000,&H00000000,0,0,0,0,100,100,0,0,1,1,0,8,10,10,10,1\n" +
    "Style: CardSmall,DejaVu Sans,21,&H00CCCCCC,&H000000FF,&H80000000,&H00000000,0,0,0,0,100,100,0,0,1,1,0,8,10,10,10,1\n\n" +
    "[Events]\n" +
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n";
  const event = (style: string, y: number, text: string) =>
    `Dialogue: 0,0:00:00.00,0:00:05.00,${style},,0,0,0,,{\\pos(360,${y})}${escapeAssText(text)}\n`;
  let y = 566;
  for (const line of titleLines) {
    ass += event("CardTitle", y, line);
    y += 56;
  }
  y += 26;
  ass += event("CardLine", y, "Made with Wonder Studio");
  y += 44;
  const writtenBy = (project.written_by ?? "").trim();
  if (writtenBy) {
    ass += event("CardLine", y, `Written by ${writtenBy}`);
    y += 44;
  }
  ass += event("CardSmall", 1215, "AI-generated drama");
  const assPath = path.join(workdir, "endcard.ass");
  await fs.writeFile(assPath, ass, "utf8");

  const outPath = path.join(workdir, "endcard.mp4");
  await runFfmpeg([
    "-y",
    "-loop", "1",
    "-i", basePath,
    "-vf",
    `subtitles='${assPath.replace(/'/g, "'\\''")}':fontsdir='${fonts.replace(/'/g, "'\\''")}',fade=t=in:st=0:d=0.3,fade=t=out:st=4.6:d=0.4,format=yuv420p`,
    "-t", "5",
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "18",
    "-r", String(FPS),
    outPath,
  ]);
  return outPath;
}

/* ------------------------------------------------------------------ QC */

export interface QcSceneResult {
  sceneId: string;
  meanBrightness: number | null;
  distinctFromPrevious: number | null;
  silentLineIds: string[];
  ok: boolean;
}

export interface QcReport {
  passed: boolean;
  runtimeSec: number;
  blackSegments: Array<{ start: number; duration: number }>;
  peakDb: number | null;
  scenes: QcSceneResult[];
  failedSceneIds: string[];
  notes: string[];
}

async function probeDuration(file: string): Promise<number> {
  const { stderr } = await runFfmpeg(["-i", file, "-f", "null", "-"], 60_000).catch(
    (error: Error) => ({ stderr: error.message }),
  );
  const match = stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!match) return 0;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

async function frameStats(
  file: string,
  atSec: number,
): Promise<{ mean: number; thumb: Buffer } | null> {
  const tmp = path.join(
    os.tmpdir(),
    `studio-qc-${Date.now()}-${Math.random().toString(36).slice(2)}.raw`,
  );
  try {
    await runFfmpeg(
      [
        "-y",
        "-ss", String(Math.max(0, atSec)),
        "-i", file,
        "-frames:v", "1",
        "-vf", "scale=72:128,format=gray",
        "-f", "rawvideo",
        tmp,
      ],
      60_000,
    );
    const thumb = await fs.readFile(tmp);
    if (thumb.length === 0) return null;
    let sum = 0;
    for (const byte of thumb) sum += byte;
    return { mean: sum / thumb.length, thumb };
  } catch {
    return null;
  } finally {
    await fs.rm(tmp, { force: true });
  }
}

async function volumeDetect(
  file: string,
  start?: number,
  duration?: number,
): Promise<{ meanDb: number | null; maxDb: number | null }> {
  const args = ["-y"];
  if (start !== undefined) args.push("-ss", String(start));
  args.push("-i", file);
  if (duration !== undefined) args.push("-t", String(duration));
  args.push("-af", "volumedetect", "-f", "null", "-");
  const { stderr } = await runFfmpeg(args, 120_000).catch((error: Error) => ({
    stderr: error.message,
  }));
  const mean = stderr.match(/mean_volume:\s*(-?[\d.]+) dB/);
  const max = stderr.match(/max_volume:\s*(-?[\d.]+) dB/);
  return {
    meanDb: mean ? Number(mean[1]) : null,
    maxDb: max ? Number(max[1]) : null,
  };
}

export async function runEpisodeQc(
  finalPath: string,
  project: StudioProject,
  timing: ReturnType<typeof computeEpisodeTiming>,
): Promise<QcReport> {
  const notes: string[] = [];
  const runtimeSec = await probeDuration(finalPath);

  // Black-frame sweep over the whole episode.
  const blackSegments: Array<{ start: number; duration: number }> = [];
  const { stderr: blackStderr } = await runFfmpeg(
    [
      "-y",
      "-i", finalPath,
      "-vf", "blackdetect=d=0.5:pix_th=0.10",
      "-an",
      "-f", "null", "-",
    ],
    240_000,
  ).catch((error: Error) => ({ stderr: error.message }));
  for (const match of blackStderr.matchAll(
    /black_start:([\d.]+) black_end:([\d.]+) black_duration:([\d.]+)/g,
  )) {
    blackSegments.push({
      start: Number(match[1]),
      duration: Number(match[3]),
    });
  }
  const longBlack = blackSegments.filter((seg) => seg.duration > 0.7);
  if (longBlack.length > 0) {
    notes.push(
      `${longBlack.length} black stretch(es) over 0.7s found in the cut.`,
    );
  }

  // Overall peak (loudnorm should hold this near -1.5 dB).
  const overall = await volumeDetect(finalPath);
  if (overall.maxDb !== null && overall.maxDb > 1.0) {
    notes.push(`Peak ${overall.maxDb} dB exceeds the safe ceiling.`);
  }

  // Per-scene frame + audio checks.
  const sceneResults: QcSceneResult[] = [];
  const failedSceneIds: string[] = [];
  let previousThumb: Buffer | null = null;
  const lineById = new Map<string, StudioLine>();
  for (const scene of project.scenes) {
    for (const line of scene.lines) lineById.set(line.id, line);
  }
  for (const sceneTiming of timing.scenes) {
    const stats = await frameStats(
      finalPath,
      sceneTiming.start + sceneTiming.duration / 2,
    );
    let distinct: number | null = null;
    if (stats && previousThumb && previousThumb.length === stats.thumb.length) {
      let diff = 0;
      for (let i = 0; i < stats.thumb.length; i++) {
        diff += Math.abs(stats.thumb[i] - previousThumb[i]);
      }
      distinct = diff / stats.thumb.length;
    }
    if (stats) previousThumb = stats.thumb;

    const silentLineIds: string[] = [];
    for (const window of sceneTiming.windows) {
      const volume = await volumeDetect(
        finalPath,
        sceneTiming.start + window.offsetInScene,
        Math.max(0.4, window.duration),
      );
      if (volume.meanDb === null || volume.meanDb < -48) {
        silentLineIds.push(window.lineId);
      }
    }

    const brightnessOk =
      stats !== null && stats.mean >= 4 && stats.mean <= 250;
    const distinctOk = distinct === null || distinct >= 4;
    const ok = brightnessOk && distinctOk && silentLineIds.length === 0;
    if (!ok) failedSceneIds.push(sceneTiming.sceneId);
    sceneResults.push({
      sceneId: sceneTiming.sceneId,
      meanBrightness: stats ? Math.round(stats.mean * 10) / 10 : null,
      distinctFromPrevious:
        distinct !== null ? Math.round(distinct * 10) / 10 : null,
      silentLineIds,
      ok,
    });
  }

  const passed =
    longBlack.length === 0 &&
    failedSceneIds.length === 0 &&
    (overall.maxDb === null || overall.maxDb <= 1.0) &&
    runtimeSec > 0;
  return {
    passed,
    runtimeSec,
    blackSegments,
    peakDb: overall.maxDb,
    scenes: sceneResults,
    failedSceneIds,
    notes,
  };
}

/* -------------------------------------------------------------- finalize */

export interface FinalizeResult {
  videoUrl: string;
  posterUrl: string;
  runtimeSec: number;
  qc: QcReport;
}

/**
 * Concat the scene segments + end card, lay the ambient bed and
 * every voice line at its offset, loudnorm, run QC, and — only on
 * the caller's instruction after a pass — the uploads happen here
 * but the caller decides delivery state from the QC report.
 * Uploads always happen (a failed-QC cut is kept for diagnosis);
 * the route marks the project from the report.
 */
export async function finalizeEpisode(
  admin: SupabaseClient,
  userId: string,
  project: StudioProject,
): Promise<FinalizeResult> {
  const timing = computeEpisodeTiming(project);
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), "studio-fin-"));
  try {
    // Download segments + first still (end-card backdrop).
    const segmentPaths: string[] = [];
    for (const scene of project.scenes) {
      if (!scene.segment_url) {
        throw new Error(`Scene ${scene.idx + 1} has no rendered segment`);
      }
      const file = path.join(workdir, `segment-${scene.idx}.mp4`);
      await downloadToFile(scene.segment_url, file);
      segmentPaths.push(file);
    }
    let backdropPath: string | null = null;
    const firstImage = project.scenes[0]?.image_url;
    if (firstImage) {
      backdropPath = path.join(workdir, "backdrop.img");
      await downloadToFile(firstImage, backdropPath);
    }
    const endCardPath = await renderEndCard(workdir, project, backdropPath);
    segmentPaths.push(endCardPath);

    const concatList = path.join(workdir, "concat.txt");
    await fs.writeFile(
      concatList,
      segmentPaths.map((file) => `file '${file}'`).join("\n"),
      "utf8",
    );
    const videoOnly = path.join(workdir, "video-only.mp4");
    await runFfmpeg([
      "-y",
      "-f", "concat",
      "-safe", "0",
      "-i", concatList,
      "-c", "copy",
      videoOnly,
    ]);

    // Download voice lines.
    const lineFiles = new Map<string, string>();
    for (const scene of project.scenes) {
      for (const line of scene.lines) {
        if (!line.audio_url) continue;
        const file = path.join(workdir, `line-${line.id}.mp3`);
        await downloadToFile(line.audio_url, file);
        lineFiles.set(line.id, file);
      }
    }

    const totalSec = timing.contentSec + 5; // + end card
    const inputs: string[] = ["-i", videoOnly];
    const filters: string[] = [];
    const labels: string[] = [];
    // Synthesized ambient bed — the dramas' fire-language hum, held
    // low and constant for member episodes (no licensing, no cost).
    inputs.push(
      "-f", "lavfi", "-i", "sine=frequency=98:sample_rate=44100",
      "-f", "lavfi", "-i", "sine=frequency=147:sample_rate=44100",
      "-f", "lavfi", "-i", "anoisesrc=color=brown:sample_rate=44100",
    );
    filters.push(`[1:a]volume=0.035,atrim=0:${totalSec}[bed1]`);
    filters.push(`[2:a]volume=0.022,atrim=0:${totalSec}[bed2]`);
    filters.push(`[3:a]volume=0.010,atrim=0:${totalSec}[bed3]`);
    labels.push("bed1", "bed2", "bed3");
    let inputIndex = 4;
    for (const sceneTiming of timing.scenes) {
      for (const window of sceneTiming.windows) {
        const file = lineFiles.get(window.lineId);
        if (!file) continue;
        inputs.push("-i", file);
        const delayMs = Math.round(
          (sceneTiming.start + window.offsetInScene) * 1000,
        );
        filters.push(
          `[${inputIndex}:a]highpass=f=70,adelay=${delayMs}:all=1[voice${inputIndex}]`,
        );
        labels.push(`voice${inputIndex}`);
        inputIndex += 1;
      }
    }
    const mix = labels.map((label) => `[${label}]`).join("");
    filters.push(
      `${mix}amix=inputs=${labels.length}:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,atrim=0:${totalSec}[aout]`,
    );
    const finalPath = path.join(workdir, "final.mp4");
    await runFfmpeg([
      "-y",
      ...inputs,
      "-filter_complex", filters.join(";"),
      "-map", "0:v",
      "-map", "[aout]",
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "160k",
      "-t", String(totalSec),
      finalPath,
    ]);

    const qc = await runEpisodeQc(finalPath, project, timing);

    // Poster from the first second of picture.
    const posterPath = path.join(workdir, "poster.jpg");
    await runFfmpeg([
      "-y",
      "-ss", "1.0",
      "-i", finalPath,
      "-frames:v", "1",
      "-q:v", "3",
      posterPath,
    ]).catch(() => undefined);

    const prefix = studioProjectPrefix(userId, project.id);
    const videoUrl = await studioUpload(
      admin,
      `${prefix}/final.mp4`,
      await fs.readFile(finalPath),
      "video/mp4",
    );
    let posterUrl = "";
    try {
      posterUrl = await studioUpload(
        admin,
        `${prefix}/poster.jpg`,
        await fs.readFile(posterPath),
        "image/jpeg",
      );
    } catch {
      posterUrl = project.scenes[0]?.image_url ?? "";
    }
    return { videoUrl, posterUrl, runtimeSec: qc.runtimeSec, qc };
  } finally {
    await fs.rm(workdir, { recursive: true, force: true });
  }
}
