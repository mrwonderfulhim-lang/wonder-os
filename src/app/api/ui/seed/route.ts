import { NextResponse } from "next/server";
import agentsConfig from "../../../../../config/agents.json";
import { serverError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// TODO(auth): gate UI mutation routes behind Supabase Auth (admin role)
// before any public deploy. Until then this dashboard is local/trusted only.

/**
 * POST /api/ui/seed — deploy the Wonder OS agents (22 named: 13 core incl. Wild 5 overlaps, Wild 5 backbone, specialists) from config/agents.json
 * plus starter metrics. No-op when agents already exist (template behavior).
 */
export async function POST() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: lookupError } = await supabase
      .from("agents")
      .select("id")
      .limit(1);
    if (lookupError) throw new Error(lookupError.message);
    if (existing && existing.length > 0) {
      return NextResponse.json({ ok: true, message: "Already seeded" });
    }

    const now = new Date().toISOString();
    const { error: agentsError } = await supabase.from("agents").insert(
      agentsConfig.agents.map((agent) => ({
        name: agent.name,
        role: agent.role,
        emoji: agent.emoji,
        color: agent.color,
        tier: agent.tier,
        status: "idle",
        current_task: "Waiting for assignment",
        last_seen: now,
      })),
    );
    if (agentsError) throw new Error(agentsError.message);

    const { error: metricsError } = await supabase.from("metrics").upsert(
      [
        { key: "emails_sent", value: 0 },
        { key: "tweets_posted", value: 0 },
        { key: "products_shipped", value: 0 },
        { key: "revenue", value: 0 },
        { key: "active_tasks", value: 0 },
      ],
      { onConflict: "key", ignoreDuplicates: true },
    );
    if (metricsError) throw new Error(metricsError.message);

    const { error: activityError } = await supabase.from("activities").insert({
      agent: "Wondrissa",
      action: "Mission Control initialized",
      detail: "Wonder OS agent squad deployed to Supabase.",
    });
    if (activityError) throw new Error(activityError.message);

    return NextResponse.json({ ok: true, message: "Seeded successfully" });
  } catch (error) {
    return serverError(error);
  }
}
