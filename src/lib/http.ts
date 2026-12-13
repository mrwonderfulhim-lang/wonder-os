import "server-only";

import { NextResponse } from "next/server";

export type JsonRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function readJsonBody(
  request: Request,
): Promise<JsonRecord | null> {
  const body: unknown = await request.json().catch(() => null);
  return isRecord(body) ? body : null;
}

export function badRequest(error: string): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 400 });
}

export function serverError(error: unknown): NextResponse {
  const message =
    error instanceof Error ? error.message : "Unexpected server error";
  const status = message.startsWith("Missing required Supabase env var")
    ? 503
    : 500;
  return NextResponse.json({ ok: false, error: message }, { status });
}

/** Trimmed non-empty string field, or undefined. */
export function stringField(
  body: JsonRecord,
  key: string,
): string | undefined {
  const value = body[key];
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}

export function numberField(
  body: JsonRecord,
  key: string,
): number | undefined {
  const value = body[key];
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

export function enumField<T extends string>(
  body: JsonRecord,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const value = body[key];
  return typeof value === "string" &&
    (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}
