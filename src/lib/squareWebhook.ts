import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Square webhook signature verification.
 *
 * Square signs each notification with HMAC-SHA256 over
 * (notification URL + raw request body), keyed by the webhook's signature
 * key, and sends the base64 digest in the
 * `x-square-hmacsha256-signature` header.
 *
 * The notification URL must match the URL configured in the Square
 * developer dashboard byte-for-byte. Set SQUARE_WEBHOOK_URL when the
 * public URL differs from the request URL (e.g. behind a proxy);
 * otherwise the request URL is used.
 */
export function verifySquareSignature(
  request: Request,
  rawBody: string,
  signatureKey: string,
): boolean {
  const provided = request.headers.get("x-square-hmacsha256-signature");
  if (!provided) return false;

  const notificationUrl = process.env.SQUARE_WEBHOOK_URL ?? request.url;
  const expected = createHmac("sha256", signatureKey)
    .update(notificationUrl + rawBody)
    .digest("base64");

  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(providedBuffer, expectedBuffer);
}
