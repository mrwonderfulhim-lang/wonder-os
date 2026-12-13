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
import type { TaskStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES: readonly TaskStatus[] = [
  "inbox",
  "in_progress",
  "review",
  "done",
  "blocked",
];

/**
 * POST /api/task-update {title, status, assignee?}
 * Updates the most recently created task with that exact title.
 */
export async function POST(request: Request) {
  const denied = requireMissionControlApiKey(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (!body) return badRequest("JSON body required");
  const title = stringField(body, "title");
  const status = enumField(body, "status", STATUSES);
  if (!title || !status) {
    return badRequest("title and a valid status are required");
  }
  const assignee = stringField(body, "assignee");

  try {
    const supabase = getSupabaseAdmin();
    const { data: matches, error: lookupError } = await supabase
      .from("tasks")
      .select("id")
      .eq("title", title)
      .order("created_at", { ascending: false })
      .limit(1);
    if (lookupError) throw new Error(lookupError.message);
    if (!matches || matches.length === 0) {
      return NextResponse.json(
        { ok: false, error: `No task titled: ${title}` },
        { status: 404 },
      );
    }

    const { error } = await supabase
      .from("tasks")
      .update({
        status,
        ...(assignee !== undefined ? { assignee } : {}),
      })
      .eq("id", matches[0].id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, id: matches[0].id });
  } catch (error) {
    return serverError(error);
  }
}
