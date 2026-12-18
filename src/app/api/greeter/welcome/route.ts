import { NextResponse } from "next/server";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { serverError } from "@/lib/http";
import { welcomeNewMember } from "@/lib/greeter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/greeter/welcome
 *
 * Wondrissa's greeter job (activated Dec 18, 2026). The caller is a
 * just-signed-up member: the request carries their own Supabase access
 * token (Authorization: Bearer <token>) from the signup page (and again
 * from the portal on load while the account is under 7 days old, as a
 * safety net). The token is verified against Supabase Auth here, then the
 * service role does the privileged work in src/lib/greeter.ts:
 * a community welcome post authored by Wondrissa + a Mission Control
 * activity record. Idempotent — a member is greeted exactly once.
 */
export async function POST(request: Request) {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }

  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Missing Authorization: Bearer <access token>" },
      { status: 401 },
    );
  }

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      return NextResponse.json(
        { ok: false, error: "Invalid or expired access token" },
        { status: 401 },
      );
    }
    const outcome = await welcomeNewMember(admin, data.user);
    return NextResponse.json({ ok: true, ...outcome });
  } catch (error) {
    return serverError(error);
  }
}
