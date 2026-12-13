import "server-only";

import {
  enumField,
  numberField,
  stringField,
  type JsonRecord,
} from "@/lib/http";
import type { LeadSource, LeadStatus } from "@/lib/types";

export const LEAD_SOURCES: readonly LeadSource[] = [
  "cold_outreach",
  "inbound",
  "referral",
  "other",
];

export const LEAD_STATUSES: readonly LeadStatus[] = [
  "new",
  "contacted",
  "replied",
  "meeting",
  "proposal",
  "won",
  "lost",
  "nurture",
];

function isoField(body: JsonRecord, key: string): string | undefined {
  const value = body[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }
  if (typeof value === "string" && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString();
  }
  return undefined;
}

/** Build a leads insert/update payload from a request body (known fields only). */
export function leadPayload(
  body: JsonRecord,
  mode: "create" | "update",
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) payload[column] = value;
  };

  set("name", stringField(body, "name"));
  set("company", stringField(body, "company"));
  set("email", stringField(body, "email"));
  set("phone", stringField(body, "phone"));
  set("source", enumField(body, "source", LEAD_SOURCES));
  set("status", enumField(body, "status", LEAD_STATUSES));
  set("last_contact_at", isoField(body, "lastContact"));
  set("next_action", stringField(body, "nextAction"));
  set("next_action_at", isoField(body, "nextActionDate"));
  set("notes", stringField(body, "notes"));
  set("value", numberField(body, "value"));
  set("assignee", stringField(body, "assignee"));

  if (mode === "create") {
    payload.source = payload.source ?? "other";
    payload.status = payload.status ?? "new";
  }
  return payload;
}
