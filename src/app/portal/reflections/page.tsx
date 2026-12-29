"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { PortalNav } from "@/components/PortalNav";
import {
  buildReflectionsExport,
  reflectionModuleTitle,
  relativeTime,
  REFLECTION_MODULES,
  type ReflectionEntry,
  type ReflectionModule,
} from "@/lib/reflections";

type LoadState = "loading" | "ready" | "setup";

function moduleTitleFor(moduleId: string | null): string {
  return reflectionModuleTitle(moduleId);
}

export default function ReflectionsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [entries, setEntries] = useState<ReflectionEntry[]>([]);
  const [draftPrompt, setDraftPrompt] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedModule, setSelectedModule] =
    useState<ReflectionModule | null>(null);
  const [moduleDraft, setModuleDraft] = useState("");
  const [moduleSaving, setModuleSaving] = useState(false);
  const [moduleSaveMessage, setModuleSaveMessage] = useState<string | null>(
    null,
  );

  const loadEntries = useCallback(async (currentUser: User) => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    const { data, error } = await supabase
      .from("reflections")
      .select("id, user_id, module_id, prompt, body, created_at, updated_at")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });
    if (error) {
      // Table missing (migration not applied yet) → friendly setup state.
      setLoadState("setup");
      return;
    }
    setEntries((data ?? []) as ReflectionEntry[]);
    setLoadState("ready");
  }, []);

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        setLoadState("setup");
        return;
      }
      setUser(data.user);
      void loadEntries(data.user);
    });
    return () => {
      cancelled = true;
    };
  }, [loadEntries]);

  const moduleFilters = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of entries) {
      if (entry.module_id) ids.add(entry.module_id);
    }
    return [...ids].sort();
  }, [entries]);

  const visibleEntries = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter === "free" && entry.module_id) return false;
      if (
        filter !== "all" &&
        filter !== "free" &&
        entry.module_id !== filter
      ) {
        return false;
      }
      if (!needle) return true;
      return (
        entry.body.toLowerCase().includes(needle) ||
        (entry.prompt ?? "").toLowerCase().includes(needle) ||
        moduleTitleFor(entry.module_id).toLowerCase().includes(needle)
      );
    });
  }, [entries, search, filter]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || !draftBody.trim()) return;
    setSaving(true);
    setSaveMessage(null);
    const { error } = await supabase.from("reflections").insert({
      user_id: user.id,
      module_id: null,
      prompt: draftPrompt.trim() || null,
      body: draftBody.trim(),
    });
    setSaving(false);
    if (error) {
      setSaveMessage(
        "That reflection could not be saved yet — your journal is still being set up. Try again soon.",
      );
      return;
    }
    setDraftPrompt("");
    setDraftBody("");
    setSaveMessage("Saved. It's yours — kept here, only for you.");
    void loadEntries(user);
  }

  async function handleModuleSave(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || !selectedModule || !moduleDraft.trim()) return;
    setModuleSaving(true);
    setModuleSaveMessage(null);
    const { error } = await supabase.from("reflections").insert({
      user_id: user.id,
      module_id: selectedModule.id,
      prompt: selectedModule.prompt,
      body: moduleDraft.trim(),
    });
    setModuleSaving(false);
    if (error) {
      setModuleSaveMessage(
        "That reflection could not be saved yet — your journal is still being set up. Try again soon.",
      );
      return;
    }
    setModuleDraft("");
    setModuleSaveMessage(null);
    setSelectedModule(null);
    setFilter(selectedModule.id);
    void loadEntries(user);
  }

  async function handleEditSave(entry: ReflectionEntry) {
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || !editBody.trim()) return;
    setBusyId(entry.id);
    const { error } = await supabase
      .from("reflections")
      .update({ body: editBody.trim(), updated_at: new Date().toISOString() })
      .eq("id", entry.id)
      .eq("user_id", user.id);
    setBusyId(null);
    if (!error) {
      setEditingId(null);
      void loadEntries(user);
    }
  }

  async function handleDelete(entry: ReflectionEntry) {
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user) return;
    setBusyId(entry.id);
    const { error } = await supabase
      .from("reflections")
      .delete()
      .eq("id", entry.id)
      .eq("user_id", user.id);
    setBusyId(null);
    if (!error) {
      setConfirmDeleteId(null);
      void loadEntries(user);
    }
  }

  function exportText() {
    const text = buildReflectionsExport(visibleEntries, moduleTitleFor);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "my-reflections.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    const win = window.open("", "_blank");
    if (!win) return;
    const escape = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    const body = visibleEntries
      .map(
        (entry) => `
          <article style="margin:0 0 28px;page-break-inside:avoid">
            <p style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8a6d2f;margin:0 0 6px">
              ${escape(moduleTitleFor(entry.module_id))} · ${escape(
                new Date(entry.created_at).toLocaleDateString(),
              )}
            </p>
            ${
              entry.prompt
                ? `<p style="font-style:italic;color:#555;margin:0 0 8px">${escape(entry.prompt)}</p>`
                : ""
            }
            <p style="white-space:pre-wrap;line-height:1.6;margin:0">${escape(entry.body)}</p>
          </article>`,
      )
      .join("");
    win.document.write(`<!doctype html><html><head><title>My Reflections</title>
      <style>body{font-family:Georgia,serif;max-width:640px;margin:40px auto;padding:0 20px;color:#222}
      h1{font-size:22px} @media print{body{margin:0}}</style></head>
      <body><h1>My Reflections — The Wonderful YOU</h1>${body}
      <p style="color:#555;font-style:italic">You were never lost. Only forgotten. Remember who you are.</p>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-violet-300/90 uppercase">
          The Wonderful YOU · Your journal
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          My Reflections
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Your words, kept. Write from a prompt or from the moment —
          nobody reads this but you.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          OPENING YOUR JOURNAL...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Your journal is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Your Reflections space is almost ready. Your saved writing
            will live here shortly — no action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <>
          <section className="mt-10 rounded-2xl border border-violet-900/50 bg-violet-950/20 p-6">
            <p className="text-xs font-semibold tracking-[0.25em] text-violet-300/90 uppercase">
              Heart Reset Reflections
            </p>
            <h2 className="mt-2 text-lg font-medium text-zinc-100">
              A gentle path forward
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
              Five self-guided reflections, ported from The Wonder
              Companion. There&apos;s no right order and no pressure to
              complete — choose what calls to you today. These are
              reflections, a doorway beside the work; the Heart Reset™
              course itself lives in your Library.
            </p>

            {!selectedModule ? (
              <div className="mt-5 space-y-3">
                {REFLECTION_MODULES.map((module) => (
                  <button
                    key={module.id}
                    type="button"
                    onClick={() => {
                      setSelectedModule(module);
                      setModuleSaveMessage(null);
                    }}
                    className="flex w-full items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 text-left transition hover:border-violet-500/50"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-2xl">
                      {module.icon}
                    </span>
                    <span className="flex-1">
                      <span className="block text-base font-medium text-zinc-100">
                        {module.title}
                      </span>
                      <span className="block text-sm text-zinc-400">
                        {module.subtitle}
                      </span>
                    </span>
                    <span className="text-zinc-500">→</span>
                  </button>
                ))}
                <p className="pt-2 text-center text-sm text-zinc-500">
                  No streaks. No scores. Just you, choosing peace.
                </p>
              </div>
            ) : (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setSelectedModule(null)}
                  className="text-sm text-zinc-400 transition hover:text-white"
                >
                  ← Back to the reflections
                </button>
                <div className="mt-4 text-center">
                  <span className="text-4xl">{selectedModule.icon}</span>
                  <h3 className="mt-2 text-2xl font-semibold text-amber-50">
                    {selectedModule.title}
                  </h3>
                  <p className="text-sm text-zinc-400">
                    {selectedModule.subtitle}
                  </p>
                </div>

                <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">
                  <p className="text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                    Reflection
                  </p>
                  <p className="mt-3 leading-relaxed text-zinc-100">
                    {selectedModule.reflection}
                  </p>
                </div>

                <div className="mt-4 rounded-2xl bg-violet-500/10 p-6">
                  <p className="text-xs font-semibold tracking-[0.2em] text-violet-300/90 uppercase">
                    Permission
                  </p>
                  <p className="mt-3 text-lg leading-relaxed text-zinc-100 italic">
                    &ldquo;{selectedModule.permission}&rdquo;
                  </p>
                </div>

                <div className="mt-4 rounded-2xl border border-violet-900/50 bg-violet-950/30 p-6">
                  <p className="text-xs font-semibold tracking-[0.2em] text-violet-300/90 uppercase">
                    Gentle prompt
                  </p>
                  <p className="mt-3 leading-relaxed text-zinc-100">
                    {selectedModule.prompt}
                  </p>
                  <form onSubmit={handleModuleSave} className="mt-4">
                    <textarea
                      value={moduleDraft}
                      onChange={(event) => setModuleDraft(event.target.value)}
                      rows={5}
                      required
                      placeholder="Write it here — it saves to your journal, only for you..."
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/60"
                    />
                    <button
                      type="submit"
                      disabled={moduleSaving || !moduleDraft.trim()}
                      className="mt-3 rounded-lg bg-violet-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {moduleSaving ? "Saving..." : "Save to my journal"}
                    </button>
                    {moduleSaveMessage && (
                      <p className="mt-3 text-sm text-amber-200">
                        {moduleSaveMessage}
                      </p>
                    )}
                  </form>
                </div>

                <p className="mt-5 text-center">
                  <Link
                    href="/portal/wondrissa"
                    className="text-sm font-medium text-violet-300 transition hover:text-violet-200"
                  >
                    ✨ Talk about this with Wondrissa
                  </Link>
                </p>
              </div>
            )}
          </section>

          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Write a reflection
            </h2>
            <form onSubmit={handleSave} className="mt-4">
              <input
                value={draftPrompt}
                onChange={(event) => setDraftPrompt(event.target.value)}
                placeholder="A prompt you're answering (optional)"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/60"
              />
              <textarea
                value={draftBody}
                onChange={(event) => setDraftBody(event.target.value)}
                rows={5}
                required
                placeholder="What's arising? Write it the way it actually sounds in you..."
                className="mt-3 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/60"
              />
              <button
                type="submit"
                disabled={saving || !draftBody.trim()}
                className="mt-3 rounded-lg bg-violet-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save reflection"}
              </button>
              {saveMessage && (
                <p className="mt-3 text-sm text-amber-200">{saveMessage}</p>
              )}
            </form>
          </section>

          {entries.length > 0 && (
            <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search your reflections..."
                  className="min-w-48 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/60"
                />
                <button
                  type="button"
                  onClick={exportText}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-500 hover:text-white"
                >
                  Export .txt
                </button>
                <button
                  type="button"
                  onClick={exportPdf}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-500 hover:text-white"
                >
                  Print / PDF
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { key: "all", label: "All" },
                  { key: "free", label: "Free writing" },
                  ...moduleFilters.map((id) => ({
                    key: id,
                    label: moduleTitleFor(id),
                  })),
                ].map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setFilter(chip.key)}
                    className={
                      filter === chip.key
                        ? "rounded-full border border-violet-400/70 bg-violet-400/15 px-3.5 py-1.5 text-sm font-medium text-violet-100"
                        : "rounded-full border border-zinc-800 bg-zinc-950/60 px-3.5 py-1.5 text-sm text-zinc-400 transition hover:border-zinc-600 hover:text-white"
                    }
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {visibleEntries.length === 0 ? (
                <p className="mt-6 text-center text-sm text-zinc-500">
                  Nothing matches that search yet.
                </p>
              ) : (
                <ul className="mt-6 space-y-4">
                  {visibleEntries.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-xs font-semibold tracking-[0.18em] text-violet-300/90 uppercase">
                          {moduleTitleFor(entry.module_id)}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {entry.updated_at !== entry.created_at
                            ? `Updated ${relativeTime(entry.updated_at)}`
                            : relativeTime(entry.created_at)}
                        </p>
                      </div>
                      {entry.prompt && (
                        <p className="mt-2 text-sm text-zinc-400 italic">
                          {entry.prompt}
                        </p>
                      )}
                      {editingId === entry.id ? (
                        <div className="mt-3">
                          <textarea
                            value={editBody}
                            onChange={(event) =>
                              setEditBody(event.target.value)
                            }
                            rows={5}
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-violet-500/60"
                          />
                          <div className="mt-2 flex gap-2">
                            <button
                              type="button"
                              disabled={busyId === entry.id || !editBody.trim()}
                              onClick={() => void handleEditSave(entry)}
                              className="rounded-lg bg-violet-400 px-3 py-2 text-sm font-semibold text-black transition hover:bg-violet-300 disabled:opacity-60"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-zinc-100">
                            {entry.body}
                          </p>
                          <div className="mt-3 flex gap-3 text-sm">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(entry.id);
                                setEditBody(entry.body);
                              }}
                              className="text-violet-300 transition hover:text-violet-200"
                            >
                              Edit
                            </button>
                            {confirmDeleteId === entry.id ? (
                              <>
                                <span className="text-zinc-400">
                                  Delete this reflection?
                                </span>
                                <button
                                  type="button"
                                  disabled={busyId === entry.id}
                                  onClick={() => void handleDelete(entry)}
                                  className="font-medium text-red-300 transition hover:text-red-200 disabled:opacity-60"
                                >
                                  Yes, delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-zinc-400 transition hover:text-white"
                                >
                                  Keep it
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(entry.id)}
                                className="text-zinc-500 transition hover:text-red-300"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {entries.length === 0 && (
            <p className="mt-6 text-center text-sm text-zinc-500">
              Nothing saved yet. Your first reflection can be one honest
              sentence.
            </p>
          )}

          <footer className="mt-10 pb-16 text-center">
            <p className="text-sm text-zinc-300 italic">
              You were never lost. Only forgotten. Remember who you are.
            </p>
          </footer>
        </>
      )}
    </main>
  );
}
