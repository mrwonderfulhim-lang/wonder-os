"use client";

import { useEffect, useState } from "react";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";

/**
 * "Reminders from Wondrissa" — the Web Push on/off toggle on
 * My Profile (Dec 26, 2026 upgrade).
 *
 * Flow: the browser holds the actual push subscription (via the
 * service worker registered by ServiceWorkerRegister); this component
 * mirrors it to the server through /api/push/subscribe, which is also
 * where the VAPID public key comes from — the private key never
 * reaches the browser.
 *
 * Everything degrades quietly: browsers without Push (or iPhones that
 * have not added Wonder OS to the Home Screen yet) see a short note
 * instead of a broken switch, and while the server side is still
 * being set up the toggle shows as unavailable.
 */

type PushState =
  | "loading"
  | "unsupported"
  | "setup"
  | "off"
  | "on"
  | "denied"
  | "busy";

interface SubscribeStateResponse {
  ok: boolean;
  configured: boolean;
  publicKey: string | null;
  storageReady: boolean;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushReminders() {
  const [state, setState] = useState<PushState>("loading");
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (!cancelled) setState("unsupported");
        return;
      }
      const supabase = getSupabaseAuthClient();
      if (!supabase) {
        if (!cancelled) setState("unsupported");
        return;
      }
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) {
          if (!cancelled) setState("unsupported");
          return;
        }
        const response = await fetch("/api/push/subscribe", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = (await response
          .json()
          .catch(() => null)) as SubscribeStateResponse | null;
        if (cancelled) return;
        if (!payload?.ok || !payload.configured || !payload.storageReady) {
          setState("setup");
          return;
        }
        if (Notification.permission === "denied") {
          setState("denied");
          return;
        }
        const registration = await navigator.serviceWorker.ready;
        const existing = await registration.pushManager.getSubscription();
        if (!cancelled) setState(existing ? "on" : "off");
      } catch {
        if (!cancelled) setState("setup");
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function authToken(): Promise<string | null> {
    const supabase = getSupabaseAuthClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }

  async function turnOn() {
    setState("busy");
    setNote(null);
    try {
      const token = await authToken();
      if (!token) {
        setState("off");
        setNote("Your session could not be verified. Sign in again and retry.");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission === "denied") {
        setState("denied");
        return;
      }
      if (permission !== "granted") {
        setState("off");
        setNote("No rush — turn reminders on whenever you're ready.");
        return;
      }
      const stateResponse = await fetch("/api/push/subscribe", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const statePayload = (await stateResponse
        .json()
        .catch(() => null)) as SubscribeStateResponse | null;
      if (!statePayload?.publicKey) {
        setState("setup");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          statePayload.publicKey,
        ) as BufferSource,
      });
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      if (!response.ok) {
        // Server could not store it — undo the browser subscription so
        // the switch never claims "on" for a device we cannot reach.
        await subscription.unsubscribe().catch(() => undefined);
        setState("setup");
        return;
      }
      setState("on");
      setNote("Reminders are on for this device. Wondrissa can reach you gently, even when the app is closed.");
    } catch {
      setState("off");
      setNote("That did not go through — try again in a moment.");
    }
  }

  async function turnOff() {
    setState("busy");
    setNote(null);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      const token = await authToken();
      if (subscription) {
        if (token) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          }).catch(() => undefined);
        }
        await subscription.unsubscribe().catch(() => undefined);
      }
      setState("off");
      setNote("Reminders are off for this device. The door stays open either way.");
    } catch {
      setState("on");
      setNote("That did not go through — try again in a moment.");
    }
  }

  const isOn = state === "on";
  const disabled =
    state === "loading" ||
    state === "busy" ||
    state === "setup" ||
    state === "unsupported" ||
    state === "denied";

  return (
    <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
      <h2 className="text-lg font-medium text-amber-50">
        Reminders from Wondrissa
      </h2>
      <p className="mt-2 text-sm leading-6 text-zinc-400">
        A gentle nudge on this device when Wondrissa checks in — a
        profile step waiting, or a quiet few days. Nothing noisy, never
        more than her messages in the portal, and off whenever you say.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={isOn}
          disabled={disabled}
          onClick={() => void (isOn ? turnOff() : turnOn())}
          className={`relative h-7 w-12 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
            isOn ? "bg-amber-400" : "bg-zinc-700"
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
              isOn ? "left-[1.375rem]" : "left-0.5"
            }`}
          />
        </button>
        <span className="text-sm text-zinc-300">
          {state === "loading" && "Checking this device..."}
          {state === "busy" && "One moment..."}
          {state === "on" && "On for this device"}
          {state === "off" && "Off"}
          {state === "denied" && "Blocked by this browser"}
          {state === "setup" && "Being set up"}
          {state === "unsupported" && "Not available here"}
        </span>
      </div>

      {state === "unsupported" && (
        <p className="mt-3 text-sm text-zinc-500">
          This browser cannot take push reminders. On iPhone, add Wonder
          OS to your Home Screen first (Share → Add to Home Screen), then
          open it from there and turn this on.
        </p>
      )}
      {state === "denied" && (
        <p className="mt-3 text-sm text-zinc-500">
          Notifications are blocked for Wonder OS in this browser. Allow
          them in the browser&apos;s site settings, then flip this on.
        </p>
      )}
      {state === "setup" && (
        <p className="mt-3 text-sm text-zinc-500">
          Reminders are still being set up on our side — check back soon,
          no action needed from you.
        </p>
      )}
      {note && <p className="mt-3 text-sm text-amber-200">{note}</p>}
    </section>
  );
}
