"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";

type GateState = "checking" | "signed-in" | "signed-out" | "unconfigured";

/**
 * Client-side admin gate (V1). Dashboard routes render only with an
 * active Supabase Auth session; otherwise the user is sent to /login.
 * The /api/ops routes stay protected server-side by MISSION_CONTROL_API_KEY.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<GateState>("checking");
  const [session, setSession] = useState<Session | null>(null);

  const isLoginPage = pathname === "/login";

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setState("unconfigured");
      return;
    }

    let cancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      setState(data.session ? "signed-in" : "signed-out");
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return;
      setSession(nextSession);
      setState(nextSession ? "signed-in" : "signed-out");
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (state === "signed-out" && !isLoginPage) {
      router.replace("/login");
    }
    if (state === "signed-in" && isLoginPage) {
      router.replace("/");
    }
  }, [state, isLoginPage, router]);

  if (isLoginPage) {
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

  if (state !== "signed-in") {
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
