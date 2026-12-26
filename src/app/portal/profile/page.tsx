"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import type { MemberProfile } from "@/lib/social";
import { PortalNav } from "@/components/PortalNav";
import { MemberAvatar } from "@/components/MemberAvatar";
import { PushReminders } from "@/components/PushReminders";

type LoadState = "loading" | "ready" | "setup";

export default function ProfileEditorPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(async ({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        setLoadState("setup");
        return;
      }
      setUser(data.user);
      const { data: rows, error } = await supabase.rpc("member_profiles");
      if (cancelled) return;
      if (error || !Array.isArray(rows)) {
        setLoadState("setup");
        return;
      }
      const mine = (rows as MemberProfile[]).find(
        (row) => row.id === data.user.id,
      );
      if (mine) {
        setDisplayName(mine.display_name ?? "");
        setBio(mine.bio ?? "");
        setLocation(mine.location ?? "");
        setAvatarUrl(mine.avatar_url);
        setCreatedAt(mine.created_at);
      }
      setLoadState("ready");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const supabase = getSupabaseAuthClient();
    if (!file || !supabase || !user) return;
    setUploading(true);
    setMessage(null);
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) {
      setUploading(false);
      setMessage(
        "That photo could not be uploaded yet — profiles are still being set up. Try again soon.",
      );
      return;
    }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(data.publicUrl);
    // Persist immediately so the photo is never lost if they walk away.
    await supabase
      .from("profiles")
      .update({ avatar_url: data.publicUrl })
      .eq("id", user.id);
    setUploading(false);
    setMessage("Photo saved. Looking like yourself.");
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user) return;
    setSaving(true);
    setMessage(null);
    const fields = {
      display_name: displayName.trim() || null,
      bio: bio.trim() || null,
      location: location.trim() || null,
      avatar_url: avatarUrl,
    };
    const { data, error } = await supabase
      .from("profiles")
      .update(fields)
      .eq("id", user.id)
      .select("id");
    if (!error && (!data || data.length === 0)) {
      // No profiles row yet (account predates the signup trigger):
      // create it as a client — safe because the column grant + RLS
      // only ever allow role 'client' here.
      const { error: insertError } = await supabase
        .from("profiles")
        .insert({ id: user.id, role: "client", ...fields });
      setSaving(false);
      setMessage(
        insertError
          ? "Your profile could not be saved yet. Try again soon."
          : "Profile saved. The family can see you now.",
      );
      return;
    }
    setSaving(false);
    setMessage(
      error
        ? "Your profile could not be saved yet. Try again soon."
        : "Profile saved. The family can see you now.",
    );
  }

  async function handleDeleteAccount() {
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || deleteText !== "DELETE") return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setDeleting(false);
        setDeleteError(
          "Your session could not be verified. Sign in again and retry.",
        );
        return;
      }
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!response.ok || !payload?.ok) {
        setDeleting(false);
        setDeleteError(
          payload?.error ??
            "Your account could not be deleted. Try again, or email thewonderfulyou2@gmail.com and we will do it for you.",
        );
        return;
      }
      // Gone. Show the confirmation, then sign the (now deleted) session
      // out locally and land on the sign-in page.
      setDeleted(true);
      window.setTimeout(() => {
        void supabase.auth.signOut();
        router.replace("/login");
      }, 5000);
    } catch {
      setDeleting(false);
      setDeleteError(
        "Your account could not be deleted. Try again, or email thewonderfulyou2@gmail.com and we will do it for you.",
      );
    }
  }

  if (deleted) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-4 py-10 text-center sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight text-amber-50">
          Your account has been deleted
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-400">
          Your profile, posts, messages, and program access in Wonder OS
          are gone. We are sorry to see you go — the door is always open
          if you want to begin again.
        </p>
        <p className="mt-4 text-sm text-zinc-300 italic">
          You were never lost. Only forgotten. Remember who you are.
        </p>
        <Link
          href="/login"
          className="mt-8 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          Back to sign in
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          My Profile
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          How the family sees you. A real photo and a few honest lines go
          a long way here.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING YOUR PROFILE...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Profiles are being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Your profile page opens shortly — no action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && user && (
        <form
          onSubmit={handleSave}
          className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 pb-6"
        >
          <div className="flex flex-col items-center text-center">
            <MemberAvatar
              profile={{
                id: user.id,
                display_name: displayName || null,
                bio: null,
                avatar_url: avatarUrl,
                location: null,
                created_at: createdAt ?? user.created_at,
              }}
              size="lg"
            />
            <label className="mt-4 cursor-pointer rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-500">
              {uploading ? "Uploading..." : "Change photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(event) => void handleAvatar(event)}
              />
            </label>
          </div>

          <label className="mt-6 block text-sm font-medium text-zinc-300">
            Display name
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              maxLength={60}
              placeholder="The name the family knows you by"
              className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
            />
          </label>

          <label className="mt-5 block text-sm font-medium text-zinc-300">
            Bio
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              rows={4}
              maxLength={300}
              placeholder="Where you are in the reset, in a few honest lines."
              className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
            />
          </label>
          <p className="mt-1 text-right text-xs text-zinc-600">
            {bio.length}/300
          </p>

          <label className="mt-3 block text-sm font-medium text-zinc-300">
            Location <span className="text-zinc-500">(optional)</span>
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              maxLength={80}
              placeholder="City, State"
              className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
            />
          </label>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
            <Link
              href={`/portal/members/${user.id}`}
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              See my public profile →
            </Link>
          </div>
          {message && (
            <p className="mt-3 text-sm text-amber-200">{message}</p>
          )}
        </form>
      )}

      {loadState === "ready" && user && <PushReminders />}

      {loadState === "ready" && user && (
        <section className="mt-8 rounded-2xl border border-red-900/50 bg-red-950/10 p-6">
          <h2 className="text-lg font-medium text-red-200">
            Delete my account
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            This permanently deletes your Wonder OS account — your
            profile, community posts and comments, direct messages, coach
            conversations, and your in-app library and program access
            (entitlements). It cannot be undone. Purchase records stay
            with Square, our payment processor, under its own policies.
          </p>
          {!deleteOpen ? (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeleteText("");
                setDeleteOpen(true);
              }}
              className="mt-4 rounded-lg border border-red-800 px-4 py-2.5 text-sm font-semibold text-red-200 transition hover:border-red-500 hover:text-red-100"
            >
              Delete my account
            </button>
          ) : (
            <div className="mt-4 rounded-xl border border-red-900/60 bg-zinc-950/60 p-4">
              <p className="text-sm font-medium text-red-100">
                Are you sure? This is permanent.
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                Type <strong className="text-zinc-100">DELETE</strong>{" "}
                below, then press the red button to delete your account
                for good.
              </p>
              <input
                value={deleteText}
                onChange={(event) => setDeleteText(event.target.value)}
                placeholder="Type DELETE to confirm"
                autoComplete="off"
                className="mt-3 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-red-500/60"
              />
              {deleteError && (
                <p className="mt-3 text-sm text-red-300">{deleteError}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={deleting || deleteText !== "DELETE"}
                  onClick={() => void handleDeleteAccount()}
                  className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Permanently delete my account"}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteOpen(false)}
                  className="text-sm text-zinc-400 underline-offset-4 transition hover:text-zinc-200 hover:underline disabled:opacity-50"
                >
                  Keep my account
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
