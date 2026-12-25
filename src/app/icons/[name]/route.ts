import { ICONS } from "@/lib/iconData";

// Serves the PWA brand icons (PNG bytes live as base64 in src/lib/iconData.ts
// because the GitHub snapshot deploy path carries text files only).
// Static, public, and safe to cache hard: the bytes only change when the
// brand mark changes.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const base64 = ICONS[name];
  if (!base64) {
    return new Response("Not found", { status: 404 });
  }
  const bytes = Buffer.from(base64, "base64");
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
