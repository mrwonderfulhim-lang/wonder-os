import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { verifySquareSignature } from "@/lib/squareWebhook";
import { isRecord, serverError, type JsonRecord } from "@/lib/http";
import { isProgramProduct } from "@/lib/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/square/webhook
 *
 * The Square → Wonder OS bridge (Client Platform Phase 1). When a store
 * order completes, this route:
 *   1. verifies the Square webhook signature,
 *   2. reads the buyer email + line items off the order,
 *   3. maps each line item's catalog ID to a product_key (store_products table),
 *   4. finds the buyer's auth user by email — or invites a new one
 *      ("your library is ready — set your password"),
 *   5. inserts the entitlement(s), and starts program buyers at
 *      Phase 1, Day 1 in client_progress.
 *
 * Signature: SQUARE_WEBHOOK_SIGNATURE_KEY (from the Square developer
 * dashboard) is REQUIRED — while it is unset the endpoint is locked and
 * fails closed with 503 (owner's direction, Dec 17, 2026).
 * Order fetch: Square order webhooks carry IDs, not line items, so the
 * full order is fetched from the Square API when SQUARE_ACCESS_TOKEN is
 * set. Without it, only payloads that embed the order can be granted —
 * the 2-hour order watcher remains the safety net either way.
 */

interface GrantResult {
  granted: string[];
  alreadyOwned: string[];
  unmappedItemIds: string[];
  notes: string[];
}

function stringAt(record: JsonRecord | null, key: string): string | null {
  const value = record?.[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function recordAt(record: JsonRecord | null, key: string): JsonRecord | null {
  const value = record?.[key];
  return isRecord(value) ? value : null;
}

/** Pull the order id out of order.* and payment.* webhook payloads. */
function extractOrderId(data: JsonRecord | null): string | null {
  const object = recordAt(data, "object");
  if (!object) return null;
  return (
    stringAt(recordAt(object, "order_created"), "order_id") ??
    stringAt(recordAt(object, "order_updated"), "order_id") ??
    stringAt(recordAt(object, "order"), "id") ??
    stringAt(recordAt(object, "payment"), "order_id")
  );
}

/** The full order object, when the payload embeds one. */
function embeddedOrder(data: JsonRecord | null): JsonRecord | null {
  const object = recordAt(data, "object");
  if (!object) return null;
  const order = recordAt(object, "order");
  return order && Array.isArray(order.line_items) ? order : null;
}

/** Buyer email from wherever this payload shape keeps it. */
function extractBuyerEmail(
  data: JsonRecord | null,
  order: JsonRecord | null,
): string | null {
  const object = recordAt(data, "object");
  const payment = recordAt(object, "payment");
  const fromPayment = stringAt(payment, "buyer_email_address");
  if (fromPayment) return fromPayment;

  const direct = stringAt(order, "buyer_email_address");
  if (direct) return direct;

  // Online/digital orders carry the recipient on their fulfillments.
  const fulfillments = order?.fulfillments;
  if (Array.isArray(fulfillments)) {
    for (const entry of fulfillments) {
      if (!isRecord(entry)) continue;
      for (const detailsKey of [
        "pickup_details",
        "delivery_details",
        "shipment_details",
      ]) {
        const recipient = recordAt(recordAt(entry, detailsKey), "recipient");
        const email = stringAt(recipient, "email_address");
        if (email) return email;
      }
    }
  }
  return null;
}

function extractCatalogIds(order: JsonRecord | null): string[] {
  const lineItems = order?.line_items;
  if (!Array.isArray(lineItems)) return [];
  const ids: string[] = [];
  for (const item of lineItems) {
    if (!isRecord(item)) continue;
    const id = stringAt(item, "catalog_object_id");
    if (id) ids.push(id);
  }
  return ids;
}

/** Fetch the full order from Square (webhooks carry IDs, not items). */
async function fetchSquareOrder(orderId: string): Promise<JsonRecord | null> {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  if (!token) return null;
  const base = process.env.SQUARE_API_BASE_URL ?? "https://connect.squareup.com";
  const response = await fetch(`${base}/v2/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const payload: unknown = await response.json().catch(() => null);
  if (!isRecord(payload)) return null;
  return recordAt(payload, "order");
}

async function findUserByEmail(
  admin: SupabaseClient,
  email: string,
): Promise<User | null> {
  const target = email.toLowerCase();
  let page = 1;
  // Small account base — a paged scan is fine and avoids a second index.
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error || !data) return null;
    const found = data.users.find(
      (user) => user.email?.toLowerCase() === target,
    );
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

async function findOrInviteUser(
  admin: SupabaseClient,
  email: string,
): Promise<User | null> {
  const existing = await findUserByEmail(admin, email);
  if (existing) return existing;

  // Creates the account and emails the invite — the buyer sets a
  // password and lands in a library that already holds their purchase.
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { source: "square" },
  });
  if (error || !data.user) return null;

  // New buyers are portal clients (never touch an existing profile row,
  // so this can never demote the owner's admin row).
  await admin
    .from("profiles")
    .upsert(
      { id: data.user.id, role: "client" },
      { onConflict: "id", ignoreDuplicates: true },
    );
  return data.user;
}

async function grantEntitlements(
  admin: SupabaseClient,
  user: User,
  productKeys: string[],
  orderId: string | null,
  result: GrantResult,
): Promise<void> {
  for (const productKey of productKeys) {
    let existingQuery = admin
      .from("entitlements")
      .select("id")
      .eq("user_id", user.id)
      .eq("product_key", productKey);
    existingQuery = orderId
      ? existingQuery.eq("square_order_id", orderId)
      : existingQuery.is("square_order_id", null);
    const { data: existing } = await existingQuery.maybeSingle();
    if (existing) {
      result.alreadyOwned.push(productKey);
      continue;
    }

    const { error } = await admin.from("entitlements").insert({
      user_id: user.id,
      product_key: productKey,
      source: "square",
      square_order_id: orderId,
    });
    if (error) {
      result.notes.push(`entitlement insert failed for ${productKey}: ${error.message}`);
      continue;
    }
    result.granted.push(productKey);

    if (isProgramProduct(productKey)) {
      // Program buyers start the tracker at Phase 1, Day 1 — never reset
      // an existing client's progress.
      await admin
        .from("client_progress")
        .upsert(
          { user_id: user.id, phase: 1, current_day: 1 },
          { onConflict: "user_id", ignoreDuplicates: true },
        );
    }
  }
}

export async function POST(request: Request) {
  const rawBody = await request.text();

  // LOCKED (owner's direction, Dec 17, 2026): this endpoint stays shut
  // until SQUARE_WEBHOOK_SIGNATURE_KEY is set in Vercel. While the key is
  // missing the route fails closed — it grants nothing, creates no users,
  // and returns 503. Real sales are still caught by the 2-hour Square
  // order watcher, so locking costs nothing. To switch on: create the
  // webhook subscription in the Square developer dashboard and set
  // SQUARE_WEBHOOK_SIGNATURE_KEY (plus SQUARE_ACCESS_TOKEN) in Vercel.
  const signatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  if (!signatureKey) {
    return NextResponse.json(
      { error: "webhook not configured" },
      { status: 503 },
    );
  }
  if (!verifySquareSignature(request, rawBody, signatureKey)) {
    return NextResponse.json(
      { ok: false, error: "Invalid Square webhook signature" },
      { status: 401 },
    );
  }

  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request body is not valid JSON" },
      { status: 400 },
    );
  }
  if (!isRecord(payload)) {
    return NextResponse.json(
      { ok: false, error: "Request body must be a JSON object" },
      { status: 400 },
    );
  }

  const eventType = stringAt(payload, "type") ?? "";
  const isOrderEvent = eventType.startsWith("order.");
  const isPaymentEvent = eventType.startsWith("payment.");
  if (!isOrderEvent && !isPaymentEvent) {
    // Not an event this bridge grants on — acknowledge so Square stops
    // retrying it.
    return NextResponse.json({ ok: true, ignored: eventType || "unknown" });
  }

  try {
    const admin = getSupabaseAdmin();
    const data = recordAt(payload, "data");
    const orderId = extractOrderId(data);
    const order = embeddedOrder(data) ?? (orderId ? await fetchSquareOrder(orderId) : null);

    const result: GrantResult = {
      granted: [],
      alreadyOwned: [],
      unmappedItemIds: [],
      notes: [],
    };

    if (!order) {
      result.notes.push(
        orderId
          ? `Order ${orderId}: full order unavailable (no embedded order and no SQUARE_ACCESS_TOKEN fetch) — left for the order watcher.`
          : "No order id or embedded order in payload — nothing to grant.",
      );
      return NextResponse.json({ ok: true, orderId, ...result });
    }

    const catalogIds = extractCatalogIds(order);
    if (catalogIds.length === 0) {
      result.notes.push("Order carries no catalog line items — nothing to grant.");
      return NextResponse.json({ ok: true, orderId, ...result });
    }

    const { data: productRows, error: productsError } = await admin
      .from("store_products")
      .select("product_key, square_item_id")
      .not("square_item_id", "is", null);
    if (productsError) throw new Error(productsError.message);

    const keyByItemId = new Map(
      (productRows ?? []).map((row) => [row.square_item_id as string, row.product_key as string]),
    );
    const productKeys: string[] = [];
    for (const itemId of catalogIds) {
      const productKey = keyByItemId.get(itemId);
      if (productKey) {
        if (!productKeys.includes(productKey)) productKeys.push(productKey);
      } else {
        result.unmappedItemIds.push(itemId);
      }
    }

    if (productKeys.length === 0) {
      result.notes.push("No line items map to app products — nothing to grant.");
      return NextResponse.json({ ok: true, orderId, ...result });
    }

    const email = extractBuyerEmail(data, order);
    if (!email) {
      // Retrying will not invent an email — acknowledge and leave the
      // order for the watcher / manual grant path.
      result.notes.push(
        "Buyer email not found on the order — entitlement not granted; grant manually or via the order watcher.",
      );
      return NextResponse.json({ ok: true, orderId, ...result });
    }

    const user = await findOrInviteUser(admin, email);
    if (!user) {
      return NextResponse.json(
        { ok: false, error: `Could not find or invite a user for the buyer email` },
        { status: 500 },
      );
    }

    await grantEntitlements(admin, user, productKeys, orderId, result);
    return NextResponse.json({ ok: true, orderId, ...result });
  } catch (error) {
    return serverError(error);
  }
}
