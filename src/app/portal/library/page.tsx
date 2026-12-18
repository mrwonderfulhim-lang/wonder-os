"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  STORE_URL,
  WONDERSAFE_PATH,
  WONDERSAFE_PRODUCT_KEY,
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
    // Built-in free products (WonderSafe™) are guaranteed by the app
    // itself — merged in here so they show even before their catalog
    // migration is applied. See src/lib/products.ts.
    setProducts(mergeCatalogProducts((productsResult.data ?? []) as Product[]));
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
                  <div className="min-w-0">
                    <h2 className="text-lg font-medium text-zinc-100">
                      {product.title}
                    </h2>
                    <p className="mt-1 text-sm text-zinc-400">
                      {product.description}
                    </p>
                  </div>
                  {owned ? (
                    <span className="rounded-full border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200">
                      In your library
                    </span>
                  ) : (
                    <a
                      href={STORE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-amber-400 px-4 py-1.5 text-xs font-semibold text-black transition hover:bg-amber-300"
                    >
                      Get it in the store
                    </a>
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

                {owned &&
                  links.length === 0 &&
                  product.product_key !== WONDERSAFE_PRODUCT_KEY && (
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
