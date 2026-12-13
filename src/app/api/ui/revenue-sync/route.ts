import { NextResponse } from "next/server";
import { syncStripeRevenue } from "@/lib/stripeSync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// TODO(auth): gate UI mutation routes behind Supabase Auth (admin role)
// before any public deploy. Until then this dashboard is local/trusted only.

/** POST /api/ui/revenue-sync — sync Stripe charges into the revenue table. */
export async function POST() {
  const result = await syncStripeRevenue();
  return NextResponse.json(result, { status: result.success ? 200 : 502 });
}
