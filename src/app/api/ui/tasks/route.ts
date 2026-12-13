import { NextResponse } from "next/server";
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

// TODO(auth): gate UI mutation routes behind Supabase Auth (admin role)
// before any public deploy. Until then this dashboard is local/trusted only.
const STATUSES: readonly TaskStatus[] = [
  "inbox",
  "in_progress",
  "review",
  "done",
  "blocked",
];
const PRIORITIES: readonly Priority[] = ["P0", "P1", "P2"];

/** POST /api/ui/tasks — create a task from the dashboard TaskCreator. */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const title = stringField(body, "title");
  const assignee = stringField(body, "assignee");
  if (!title || !assignee) {
    return badRequest("title and assignee are required");
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("tasks")
      .insert({
        title,
        description: stringField(body, "description") ?? "",
        status: enumField(body, "status", STATUSES) ?? "inbox",
        assignee,
        priority: enumField(body, "priority", PRIORITIES) ?? "P1",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    return serverError(error);
  }
}
