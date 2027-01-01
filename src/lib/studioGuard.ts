import "server-only";

import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { authenticateMember } from "@/lib/avatarBuilder";
import {
  getAvatarCreditState,
  type AvatarCreditState,
} from "@/lib/avatarCredits";
import {
  resolveStudioAccess,
  studioAvailable,
  type StudioAccess,
} from "@/lib/studio";

/**
 * The shared gate for every /api/studio route: member auth (the
 * Avatar Builder's Bearer pattern), the Retention access check and
 * the migration-live check, resolved once. Routes opt into the
 * refusals they need — reads render honest locked/setup states,
 * writes refuse.
 */
export interface StudioGuardOk {
  admin: SupabaseClient;
  user: User;
  access: StudioAccess;
  credits: AvatarCreditState;
  available: boolean;
}

export async function guardStudio(
  request: Request,
  opts?: { requireAccess?: boolean; requireAvailable?: boolean },
): Promise<StudioGuardOk | { error: NextResponse }> {
  if (!hasSupabaseAdminEnv()) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Supabase admin env is not configured" },
        { status: 503 },
      ),
    };
  }
  const auth = await authenticateMember(request);
  if ("error" in auth) return { error: auth.error };

  const [access, available, credits] = await Promise.all([
    resolveStudioAccess(auth.admin, auth.user),
    studioAvailable(auth.admin),
    getAvatarCreditState(auth.admin, auth.user),
  ]);

  if (opts?.requireAccess && !access.allowed) {
    return {
      error: NextResponse.json(
        {
          ok: false,
          code: "retention_required",
          error:
            "Wonder Studio is a Retention Tier experience — the tier opens the Studio door; credits buy the film stock.",
        },
        { status: 403 },
      ),
    };
  }
  if (opts?.requireAvailable && !available) {
    return {
      error: NextResponse.json(
        {
          ok: false,
          code: "studio_not_live",
          error:
            "Wonder Studio is still being set up — nothing was charged. It opens the moment its tables go live.",
        },
        { status: 503 },
      ),
    };
  }
  return { admin: auth.admin, user: auth.user, access, credits, available };
}
