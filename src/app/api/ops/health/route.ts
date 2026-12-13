import { NextResponse } from "next/server";
import { hasSupabaseAdminEnv, listMissingSupabaseAdminEnv } from "@/lib/supabaseServer";
import { checkOpsDbHealth } from "@/lib/opsSummaries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/ops/health
 * Reports env readiness and (when configured) ops-table reachability.
 * Never returns secret values.
 */
export async function GET() {
  const configured = hasSupabaseAdminEnv();
  const base = {
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    services: {
      supabase: configured,
      missionControlApiKey: Boolean(process.env.MISSION_CONTROL_API_KEY),
    },
  };

  if (!configured) {
    return NextResponse.json(
      {
        ok: false,
        status: "not_configured",
        missingEnv: listMissingSupabaseAdminEnv(),
        ...base,
      },
      { status: 503 },
    );
  }

  try {
    const health = await checkOpsDbHealth();
    return NextResponse.json({ ok: true, status: "healthy", ...base, health });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        status: "degraded",
        error:
          error instanceof Error
            ? error.message
            : "Ops tables unreachable (run the ops migrations?)",
        ...base,
      },
      { status: 503 },
    );
  }
}
