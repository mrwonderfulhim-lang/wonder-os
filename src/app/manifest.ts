import type { MetadataRoute } from "next";

// Web app manifest — served by Next.js at /manifest.webmanifest and linked
// automatically from the root layout. Icons are the original Wonder logo
// composited unaltered onto the app background (#0a0a0a), served by
// src/app/icons/[name]/route.ts.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wonder OS",
    short_name: "Wonder OS",
    description:
      "The Heart Reset™ portal by mrwonderfulhim™ — your daily Reset, library, music and coach.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
