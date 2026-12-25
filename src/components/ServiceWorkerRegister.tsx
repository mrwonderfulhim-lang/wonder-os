"use client";

import { useEffect } from "react";

/**
 * Registers the minimal PWA service worker (public/sw.js). The worker only
 * caches the static brand icons and the manifest; it passes everything
 * else — pages, /portal, /api, Supabase — straight to the network.
 * Registration failure is non-fatal: installability is an enhancement.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Never break the app over a service worker.
      });
    }
  }, []);
  return null;
}
