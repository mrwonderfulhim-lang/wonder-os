"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setError("Supabase is not configured, so sign-up is unavailable.");
      return;
    }

    setSubmitting(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    // When email confirmation is enabled, signUp returns no session and
    // the user must click the link in their inbox before signing in.
    if (data.session) {
      // Wondrissa greets every new member: fire her welcome (community
      // post) with the fresh session token. Fire-and-forget — a greeting
      // hiccup must never block a signup, and the portal re-calls the
      // greeter on load as a safety net (the route is idempotent).
      void fetch("/api/greeter/welcome", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
      }).catch(() => undefined);
      router.replace("/");
    } else {
      setConfirmSent(true);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 shadow-xl"
      >
        <h1 className="text-xl font-semibold tracking-tight">Wonder OS</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Create your account — your Heart Reset™ portal is waiting.
        </p>

        {confirmSent ? (
          <div className="mt-6 rounded-lg border border-emerald-900 bg-emerald-950/60 px-3 py-3 text-sm text-emerald-300">
            <p className="font-medium">Check your email.</p>
            <p className="mt-1">
              We sent a confirmation link to {email.trim()}. Click it, then
              sign in to enter your portal.
            </p>
            <p className="mt-3">
              <Link href="/login" className="underline underline-offset-2">
                Go to sign in
              </Link>
            </p>
          </div>
        ) : (
          <>
            <label className="mt-6 block text-sm text-zinc-300">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-zinc-500"
              />
            </label>

            <label className="mt-4 block text-sm text-zinc-300">
              Password
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-zinc-500"
              />
            </label>

            {error && (
              <p className="mt-4 rounded-lg border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating account..." : "Create account"}
            </button>

            <p className="mt-4 text-center text-sm text-zinc-400">
              Already have an account?{" "}
              <Link href="/login" className="text-white underline underline-offset-2">
                Sign in
              </Link>
            </p>
          </>
        )}
      </form>

      <footer className="mt-6 text-center text-xs text-zinc-500">
        <Link href="/privacy" className="underline-offset-2 hover:underline">
          Privacy Policy
        </Link>
        <span className="mx-3">·</span>
        <Link
          href="/delete-account"
          className="underline-offset-2 hover:underline"
        >
          Delete account
        </Link>
      </footer>
    </main>
  );
}
