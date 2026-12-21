"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  COUPLES_CALM_PATH,
  COUPLES_CALM_PRODUCT_KEY,
  EMZ_DOMAIN_PATH,
  EMZ_DOMAIN_PRODUCT_KEY,
  JOURNEY_PATH,
  JOURNEY_PRODUCT_KEY,
  SEVEN_ADDICTIONS_PATH,
  SEVEN_ADDICTIONS_PRODUCT_KEY,
  SEVEN_SIGNS_PATH,
  SEVEN_SIGNS_PRODUCT_KEY,
  STORE_URL,
  UNBOTHERED_AUDIO_PATH,
  UNBOTHERED_AUDIO_PRODUCT_KEY,
  UNBOTHERED_INTENSIVE_PATH,
  UNBOTHERED_INTENSIVE_PRODUCT_KEY,
  UNBOTHERED_PATH,
  UNBOTHERED_PRODUCT_KEY,
  UNBOTHERED_WORKBOOK_PATH,
  UNBOTHERED_WORKBOOK_PRODUCT_KEY,
  WONDERSAFE_PATH,
  WONDERSAFE_PRODUCT_KEY,
  builtInProductFor,
  contentLinksFor,
  drivePreviewUrl,
  driveViewUrl,
  isAlwaysAvailable,
  mergeCatalogProducts,
} from "@/lib/products";
import { PortalNav } from "@/components/PortalNav";

interface Product {
  product_key: string;
  title: string;
  description: string;
  content_ref: string | null;
  sort_order: number;
  /** Code-side display fields — present on built-in rows, and filled in
   * from the built-in entry when a database row (which never carries
   * them) wins the catalog merge. */
  author?: string;
  collection?: string;
  price_label?: string;
  cover_url?: string;
}

interface Entitlement {
  product_key: string;
  expires_at: string | null;
}

type LoadState = "loading" | "ready" | "setup";

export default function LibraryPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [products, setProducts] = useState<Product[]>([]);
  const [ownedKeys, setOwnedKeys] = useState<Set<string>>(new Set());
  const [openKey, setOpenKey] = useState<string | null>(null);

  const loadData = useCallback(async (currentUser: User) => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }

    const [productsResult, entitlementsResult] = await Promise.all([
      supabase
        .from("store_products")
        .select("product_key, title, description, content_ref, sort_order")
        .order("sort_order", { ascending: true }),
      supabase
        .from("entitlements")
        .select("product_key, expires_at")
        .eq("user_id", currentUser.id),
    ]);

    // Tables missing (migrations not applied yet) → friendly setup state.
    if (productsResult.error || entitlementsResult.error) {
      setLoadState("setup");
      return;
    }

    const now = Date.now();
    const owned = new Set(
      ((entitlementsResult.data ?? []) as Entitlement[])
        .filter(
          (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
        )
        .map((row) => row.product_key),
    );
    setOwnedKeys(owned);
    // Built-in products (WonderSafe™, EMZ Domain, Couples Calm,
    // 7 Addictions, 7 Signs) are guaranteed by the
    // app itself — merged in here so they show even before their catalog
    // migrations are applied. See src/lib/products.ts. Database rows win
    // the merge but never carry the code-side display fields (author,
    // collection, price, cover), so those are filled back in from the
    // built-in entry here.
    const merged = mergeCatalogProducts(
      (productsResult.data ?? []) as Product[],
    ).map((product) => {
      const builtIn = builtInProductFor(product.product_key);
      if (!builtIn) return product;
      return {
        ...product,
        author: product.author ?? builtIn.author,
        collection: product.collection ?? builtIn.collection,
        price_label: product.price_label ?? builtIn.price_label,
        cover_url: product.cover_url ?? builtIn.cover_url,
      };
    });
    setProducts(merged);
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
      void loadData(data.user);
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          My Library
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Everything you own, in one place. You are safe while changing.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING YOUR LIBRARY...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Your library is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Your books and programs will appear here shortly — no action
            needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-10 space-y-4 pb-16">
          <section className="rounded-2xl border border-amber-500/60 bg-zinc-900/60 p-6">
            <p className="text-[0.65rem] font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
              Free for every member
            </p>
            <h2 className="mt-1 text-lg font-medium text-zinc-100">
              Music by mrwonderfulhim™
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              The sound of the Reset — every track written from the
              journey. Stream them all in the Music room.
            </p>
            <div className="mt-4">
              <Link
                href="/portal/music"
                className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Open the Music room
              </Link>
            </div>
          </section>

          {products.map((product) => {
            // Free products (WonderSafe™) belong to every member — no
            // entitlement row needed.
            const owned =
              ownedKeys.has(product.product_key) ||
              isAlwaysAvailable(product.product_key);
            const links = contentLinksFor(product.product_key);
            const isOpen = openKey === product.product_key;
            return (
              <section
                key={product.product_key}
                className={
                  owned
                    ? "rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6"
                    : "rounded-2xl border border-zinc-800/70 bg-zinc-900/30 p-6 opacity-80"
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  {product.cover_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.cover_url}
                      alt={`${product.title} — cover`}
                      className="w-20 shrink-0 rounded-md border border-zinc-800 shadow"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    {product.collection && (
                      <p className="text-[0.65rem] font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                        {product.collection}
                      </p>
                    )}
                    <h2 className="text-lg font-medium text-zinc-100">
                      {product.title}
                    </h2>
                    {product.author && (
                      <p className="mt-0.5 text-xs text-zinc-500">
                        by {product.author}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-zinc-400">
                      {product.description}
                    </p>
                  </div>
                  {owned ? (
                    <span className="rounded-full border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200">
                      In your library
                    </span>
                  ) : (
                    <div className="flex flex-col items-end gap-1.5">
                      <a
                        href={STORE_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-amber-400 px-4 py-1.5 text-xs font-semibold text-black transition hover:bg-amber-300"
                      >
                        Get it in the store
                      </a>
                      {product.price_label && (
                        <span className="text-xs font-medium text-amber-200">
                          {product.price_label}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {owned && links.length > 0 && (
                  <div className="mt-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenKey(isOpen ? null : product.product_key)}
                        className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                      >
                        {isOpen ? "Close reader" : "Read in the app"}
                      </button>
                      {links.map((link) => (
                        <a
                          key={link.driveFileId}
                          href={driveViewUrl(link.driveFileId)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:border-zinc-500"
                        >
                          {link.label} ↗
                        </a>
                      ))}
                    </div>
                    {isOpen && (
                      <iframe
                        title={product.title}
                        src={drivePreviewUrl(links[0].driveFileId)}
                        className="mt-4 h-[70vh] w-full rounded-xl border border-zinc-800 bg-zinc-950"
                        allow="autoplay"
                      />
                    )}
                  </div>
                )}

                {owned && product.product_key === WONDERSAFE_PRODUCT_KEY && (
                  <div className="mt-4">
                    <Link
                      href={WONDERSAFE_PATH}
                      className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                    >
                      Open WonderSafe™
                    </Link>
                  </div>
                )}

                {owned && product.product_key === EMZ_DOMAIN_PRODUCT_KEY && (
                  <div className="mt-4">
                    <Link
                      href={EMZ_DOMAIN_PATH}
                      className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                    >
                      Read in the app
                    </Link>
                  </div>
                )}

                {owned &&
                  product.product_key === SEVEN_ADDICTIONS_PRODUCT_KEY && (
                    <div className="mt-4">
                      <Link
                        href={SEVEN_ADDICTIONS_PATH}
                        className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                      >
                        Read in the app
                      </Link>
                    </div>
                  )}

                {owned && product.product_key === SEVEN_SIGNS_PRODUCT_KEY && (
                  <div className="mt-4">
                    <Link
                      href={SEVEN_SIGNS_PATH}
                      className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                    >
                      Read in the app
                    </Link>
                  </div>
                )}

                {owned && product.product_key === UNBOTHERED_PRODUCT_KEY && (
                  <div className="mt-4">
                    <Link
                      href={UNBOTHERED_PATH}
                      className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                    >
                      Read in the app
                    </Link>
                  </div>
                )}

                {owned && product.product_key === JOURNEY_PRODUCT_KEY && (
                  <div className="mt-4">
                    <Link
                      href={JOURNEY_PATH}
                      className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                    >
                      Read in the app
                    </Link>
                  </div>
                )}

                {owned &&
                  product.product_key === UNBOTHERED_WORKBOOK_PRODUCT_KEY && (
                    <div className="mt-4">
                      <Link
                        href={UNBOTHERED_WORKBOOK_PATH}
                        className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                      >
                        Open the Workbook
                      </Link>
                    </div>
                  )}

                {owned &&
                  product.product_key === UNBOTHERED_AUDIO_PRODUCT_KEY && (
                    <div className="mt-4">
                      <Link
                        href={UNBOTHERED_AUDIO_PATH}
                        className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                      >
                        Open the Audio Experience
                      </Link>
                    </div>
                  )}

                {owned &&
                  product.product_key === UNBOTHERED_INTENSIVE_PRODUCT_KEY && (
                    <div className="mt-4">
                      <Link
                        href={UNBOTHERED_INTENSIVE_PATH}
                        className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                      >
                        Enter the Intensive
                      </Link>
                    </div>
                  )}

                {owned && product.product_key === COUPLES_CALM_PRODUCT_KEY && (
                  <div className="mt-4">
                    <Link
                      href={COUPLES_CALM_PATH}
                      className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                    >
                      Open the deck
                    </Link>
                  </div>
                )}

                {owned &&
                  links.length === 0 &&
                  product.product_key !== WONDERSAFE_PRODUCT_KEY &&
                  product.product_key !== EMZ_DOMAIN_PRODUCT_KEY &&
                  product.product_key !== COUPLES_CALM_PRODUCT_KEY &&
                  product.product_key !== SEVEN_ADDICTIONS_PRODUCT_KEY &&
                  product.product_key !== SEVEN_SIGNS_PRODUCT_KEY &&
                  product.product_key !== UNBOTHERED_PRODUCT_KEY &&
                  product.product_key !== JOURNEY_PRODUCT_KEY &&
                  product.product_key !== UNBOTHERED_WORKBOOK_PRODUCT_KEY &&
                  product.product_key !== UNBOTHERED_AUDIO_PRODUCT_KEY &&
                  product.product_key !== UNBOTHERED_INTENSIVE_PRODUCT_KEY && (
                    <p className="mt-4 text-sm text-zinc-400">
                      This one lives in your portal — check your phase tracker
                      on Home, and join us in Community and Live.
                    </p>
                  )}
              </section>
            );
          })}

          <footer className="pt-6 text-center">
            <p className="text-sm text-zinc-300 italic">
              You were never lost. Only forgotten. Remember who you are.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
