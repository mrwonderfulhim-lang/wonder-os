import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // web-push is a CommonJS module with no default export; keeping it
  // external lets Node load it natively in route handlers instead of
  // webpack's ESM interop (which resolves its default import to
  // undefined and breaks page-data collection for importing routes).
  // ffmpeg-static is a native binary the Wonder Studio assembly
  // route spawns — it must load from node_modules, never bundle.
  serverExternalPackages: ["web-push", "ffmpeg-static"],
  // The Studio assembly route needs the ffmpeg binary plus its
  // bundled assets (fonts, the original Wonder™ logo) traced into
  // the serverless function.
  outputFileTracingIncludes: {
    "/api/studio/projects/[id]/assemble": [
      "./node_modules/ffmpeg-static/ffmpeg",
      "./src/assets/studio/**/*",
    ],
  },
};

export default nextConfig;
