"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { resolveUserRole, type UserRole } from "@/lib/portal";

type GateState = "checking" | "signed-in" | "signed-out" | "unconfigured";

/**
 * Client-side gate with a role split (V1).
 * - Signed out → /login, except the public pages (/login, /signup,
 *   /privacy, /delete-account, /claim), which render for everyone.
 * - Role "client" (profiles table) → only /portal; admin routes redirect
 *   to /portal and are never rendered for them.
 * - Role "admin", or no profiles row yet → Mission Control dashboard.
 *   (See resolveUserRole — the owner can never be locked out.)
 * The /api/ops routes stay protected server-side by MISSION_CONTROL_API_KEY.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<GateState>("checking");
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);

  const isLoginPage = pathname === "/login" || pathname === "/signup";
  // Public pages: reachable signed out (Google Play requires a public
  // privacy policy + account-deletion URL; /claim is the public Day 7
  // crossover landing for Wonder: Breathe Awaken trio-beta players) and
  // never bounced by role rules.
  const isPublicPage =
    isLoginPage ||
    pathname === "/privacy" ||
    pathname === "/delete-account" ||
    pathname === "/claim";
  const isPortalPage = pathname === "/portal" || pathname.startsWith("/portal/");

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setState("unconfigured");
      return;
    }

    let cancelled = false;

    async function applySession(nextSession: Session | null) {
      if (cancelled) return;
      setSession(nextSession);
      if (!nextSession) {
        setRole(null);
        setState("signed-out");
        return;
      }
      setState("signed-in");
      setRole(null);
      const resolved = await resolveUserRole(supabase!, nextSession.user);
      if (cancelled) return;
      setRole(resolved);
    }

    supabase.auth.getSession().then(({ data }) => {
      void applySession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void applySession(nextSession);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (state === "signed-out" && !isPublicPage) {
      router.replace("/login");
      return;
    }
    if (state !== "signed-in" || !role) return;
    if (isLoginPage) {
      router.replace(role === "client" ? "/portal" : "/");
      return;
    }
    if (role === "client" && !isPortalPage && !isPublicPage) {
      router.replace("/portal");
    }
  }, [state, role, isLoginPage, isPublicPage, isPortalPage, router]);

  if (isPublicPage) {
    return <>{children}</>;
  }

  if (state === "unconfigured") {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <p className="max-w-md text-center text-sm text-zinc-400">
          Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL /
          NEXT_PUBLIC_SUPABASE_ANON_KEY missing), so sign-in is unavailable.
        </p>
      </main>
    );
  }

  if (state !== "signed-in" || !role) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm tracking-widest text-zinc-500">INITIALIZING...</p>
      </main>
    );
  }

  // A client must never see admin chrome while the redirect fires.
  if (role === "client" && !isPortalPage && !isPublicPage) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm tracking-widest text-zinc-500">INITIALIZING...</p>
      </main>
    );
  }

  return (
    <>
      {children}
      <div className="fixed right-4 bottom-4 z-50 flex items-center gap-3 rounded-full border border-zinc-800 bg-zinc-900/90 py-1.5 pr-1.5 pl-4 shadow-lg backdrop-blur">
        <span className="max-w-48 truncate text-xs text-zinc-400">
          {session?.user.email ?? "Signed in"}
        </span>
        <button
          type="button"
          onClick={async () => {
            const supabase = getSupabaseAuthClient();
            await supabase?.auth.signOut();
            router.replace("/login");
          }}
          className="rounded-full bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-700"
        >
          Sign out
        </button>
      </div>
    </>
  );
}
