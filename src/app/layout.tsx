import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthGate } from "@/components/AuthGate";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

export const metadata: Metadata = {
  metadataBase: new URL("https://wonder-os.vercel.app"),
  title: "Wonder OS Mission Control",
  description: "Wonder OS agent squad monitoring dashboard (Supabase)",
  // Social cards for the public surface (home inherits these defaults;
  // /signup and /claim override with their own). Brand image is the
  // existing Wonder logo icon served by src/app/icons/[name]/route.ts.
  openGraph: {
    title: "Wonder OS",
    description:
      "Wonder OS — the member home of The Wonderful YOU: your Heart Reset™ portal, library, community, music room and WonderSafe™.",
    url: "https://wonder-os.vercel.app",
    siteName: "Wonder OS",
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "Wonder OS",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Wonder OS",
    description:
      "Wonder OS — the member home of The Wonderful YOU: your Heart Reset™ portal, library, community, music room and WonderSafe™.",
    images: ["/icons/icon-512.png"],
  },
  // PWA: the manifest itself comes from src/app/manifest.ts (served at
  // /manifest.webmanifest and linked automatically). Icons are the original
  // Wonder logo composited unaltered on the app background, served by
  // src/app/icons/[name]/route.ts.
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Wonder OS",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased bg-[#0a0a0a] text-white">
        <AuthGate>{children}</AuthGate>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
