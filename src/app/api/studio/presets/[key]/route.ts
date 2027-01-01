import { NextResponse } from "next/server";
import { STUDIO_PRESET_JPEG_B64 } from "@/lib/studioPresetData";

export const runtime = "nodejs";

/**
 * GET /api/studio/presets/:key — serves one house-cast portrait.
 * The portraits ship embedded as base64 (the repo syncs as a UTF-8
 * text snapshot, so binaries ride as data modules); this route is
 * their public URL for <img> tags and for the scene generator's
 * identity-reference fetch. House assets only — no member data.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> },
) {
  const { key } = await context.params;
  const b64 = STUDIO_PRESET_JPEG_B64[key];
  if (!b64) {
    return NextResponse.json(
      { ok: false, error: "Unknown preset" },
      { status: 404 },
    );
  }
  return new NextResponse(Buffer.from(b64, "base64"), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}
