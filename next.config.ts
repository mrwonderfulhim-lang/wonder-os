import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // web-push is a CommonJS module with no default export; keeping it
  // external lets Node load it natively in route handlers instead of
  // webpack's ESM interop (which resolves its default import to
  // undefined and breaks page-data collection for importing routes).
  serverExternalPackages: ["web-push"],
};

export default nextConfig;
