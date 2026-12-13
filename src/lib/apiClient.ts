"use client";

/** Fired after a successful UI mutation so live-data hooks refetch at once. */
export const MUTATED_EVENT = "wonder-os:mutated";

interface ApiErrorBody {
  error?: string;
}

/**
 * Call a same-origin UI API route. Writes are performed server-side with the
 * Supabase service role; the browser never writes to Supabase directly.
 */
export async function mutate<T = { ok: true }>(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: Record<string, unknown>,
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => ({}))) as T & ApiErrorBody;
  if (!response.ok) {
    throw new Error(payload.error ?? `Request failed (${response.status})`);
  }
  window.dispatchEvent(new Event(MUTATED_EVENT));
  return payload;
}
