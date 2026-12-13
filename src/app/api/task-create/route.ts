import { NextResponse } from "next/server";
import { requireMissionControlApiKey } from "@/lib/apiAuth";
import {
  badRequest,
  enumField,
  readJsonBody,
  serverError,
  stringField,
} from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import type { Priority, TaskStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES: readonly TaskStatus[] = [
  "inbox",
  "in_progress",
  "review",
  "done",
  "blocked",
];
const PRIORITIES: readonly Priority[] = ["P0", "P1", "P2"];

/**
 * POST /api/task-create {title, description, status, assignee, priority}
 * status defaults to "inbox", priority to "P1" when omitted.
 */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const title = stringField(body, "title");
  const assignee = stringField(body, "assignee");
  if (!title || !assignee) {
    return badRequest("title and assignee are required");
  }
  const status = enumField(body, "status", STATUSES) ?? "inbox";
  const priority = enumField(body, "priority", PRIORITIES) ?? "P1";

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("tasks")
      .insert({
        title,
        description: stringField(body, "description") ?? "",
        status,
        assignee,
        priority,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    return serverError(error);
  }
}
