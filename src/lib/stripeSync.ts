import "server-only";

import { getSupabaseAdmin } from "@/lib/supabaseServer";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

interface StripeCharge {
  id: string;
  amount: number;
  created: number;
  status: string;
  description?: string | null;
  metadata?: Record<string, string | undefined>;
  customer?: string | null;
  currency?: string;
}

export interface StripeSyncResult {
  success: boolean;
  syncedCharges?: number;
  error?: string;
}

function normalizeProductName(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim();
  return cleaned ? cleaned.replace(/\s+/g, " ") : undefined;
}

function inferStripeProduct(charge: StripeCharge): string {
  const metadataProduct = normalizeProductName(
    charge.metadata?.product ??
      charge.metadata?.product_name ??
      charge.metadata?.app ??
      charge.metadata?.project,
  );
  if (metadataProduct) return metadataProduct;
  return normalizeProductName(charge.description) ?? "Stripe Product";
}

async function fetchStripeCharges(
  stripeKey: string,
  createdAfterEpochSec: number,
): Promise<StripeCharge[]> {
  const allCharges: StripeCharge[] = [];
  let hasMore = true;
  let startingAfter: string | null = null;

  while (hasMore) {
    const params = new URLSearchParams({
      limit: "100",
      "created[gte]": String(createdAfterEpochSec),
    });
    if (startingAfter) params.set("starting_after", startingAfter);

    const response = await fetch(
      `https://api.stripe.com/v1/charges?${params.toString()}`,
      { headers: { Authorization: `Bearer ${stripeKey}` } },
    );
    if (!response.ok) {
      throw new Error(
        `Stripe API error: ${response.status} ${response.statusText}`,
      );
    }
    const payload = (await response.json()) as {
      data?: StripeCharge[];
      has_more?: boolean;
    };
    const page = payload.data ?? [];
    allCharges.push(...page);
    hasMore = Boolean(payload.has_more) && page.length > 0;
    startingAfter = page.length > 0 ? page[page.length - 1].id : null;
  }
  return allCharges;
}

/**
 * Sync the last 30 days of succeeded Stripe charges into the revenue table,
 * upserting by stripe_payment_id. Ported from the template's Convex action.
 * Note: Square is Wonder OS's live commerce for V1 — this stays optional.
 */
export async function syncStripeRevenue(): Promise<StripeSyncResult> {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return {
      success: false,
      error: "STRIPE_SECRET_KEY environment variable not set",
    };
  }

  try {
    const supabase = getSupabaseAdmin();
    const thirtyDaysAgo = Math.floor((Date.now() - THIRTY_DAYS_MS) / 1000);
    const charges = await fetchStripeCharges(stripeKey, thirtyDaysAgo);

    let syncedCount = 0;
    for (const charge of charges) {
      if (charge.status !== "succeeded") continue;
      const { error } = await supabase.from("revenue").upsert(
        {
          date: new Date(charge.created * 1000).toISOString().split("T")[0],
          amount: charge.amount,
          product: inferStripeProduct(charge),
          source: "stripe",
          stripe_payment_id: charge.id,
          metadata: {
            customer: charge.customer ?? undefined,
            currency: charge.currency,
          },
        },
        { onConflict: "stripe_payment_id" },
      );
      if (error) throw new Error(error.message);
      syncedCount += 1;
    }
    return { success: true, syncedCharges: syncedCount };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Stripe sync error";
    console.error("Stripe sync error:", error);
    return { success: false, error: message };
  }
}
