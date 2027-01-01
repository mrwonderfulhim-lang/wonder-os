import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serverError } from "@/lib/http";
import { authenticateMember } from "@/lib/avatarBuilder";
import { STUDIO_BUCKET } from "@/lib/studio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface OpenRouterKeyInfo {
  usageUsd: number | null;
  limitUsd: number | null;
  limitRemainingUsd: number | null;
  isFreeTier: boolean | null;
}

/** The OpenRouter key's own usage/limit — the drafting + stills headroom. */
async function openRouterKeyInfo(): Promise<OpenRouterKeyInfo | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const response = await fetch("https://openrouter.ai/api/v1/auth/key", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      data?: {
        usage?: number;
        limit?: number | null;
        limit_remaining?: number | null;
        is_free_tier?: boolean;
      };
    };
    return {
      usageUsd: payload.data?.usage ?? null,
      limitUsd: payload.data?.limit ?? null,
      limitRemainingUsd: payload.data?.limit_remaining ?? null,
      isFreeTier: payload.data?.is_free_tier ?? null,
    };
  } catch {
    return null;
  }
}

/** Sum stored bytes under the studio/ prefix (bounded walk). */
async function studioStorageBytes(
  admin: SupabaseClient,
): Promise<{ bytes: number; files: number }> {
  let bytes = 0;
  let files = 0;
  const walk = async (prefix: string, depth: number): Promise<void> => {
    if (depth > 4 || files > 5000) return;
    const { data } = await admin.storage
      .from(STUDIO_BUCKET)
      .list(prefix, { limit: 200 });
    for (const entry of data ?? []) {
      const size = (entry.metadata as { size?: number } | null)?.size;
      if (typeof size === "number") {
        bytes += size;
        files += 1;
      } else if (entry.name) {
        await walk(prefix ? `${prefix}/${entry.name}` : entry.name, depth + 1);
      }
    }
  };
  await walk("studio", 0);
  return { bytes, files };
}

/**
 * GET /api/studio/admin — owner-only operations view: every Studio
 * project with its credits and real provider cost, the credit
 * liability outstanding, the OpenRouter key headroom and the
 * Studio's storage footprint. The plan's rule: at ~$0.04 an image
 * and ~$0.003 a voice line, the pack economics only hold if
 * somebody watches the real numbers.
 */
export async function GET(request: Request) {
  try {
    const auth = await authenticateMember(request);
    if ("error" in auth) return auth.error;
    const admin = auth.admin;

    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", auth.user.id)
      .maybeSingle();
    if ((profile as { role?: string } | null)?.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Admins only" },
        { status: 403 },
      );
    }

    const { data: projects, error } = await admin
      .from("studio_projects")
      .select(
        "id, user_id, title, status, credits_spent, provider_cost_usd, runtime_sec, created_at, updated_at",
      )
      .order("updated_at", { ascending: false })
      .limit(200);
    if (error) {
      // The migration has not landed yet — say so honestly.
      return NextResponse.json({
        ok: true,
        available: false,
        projects: [],
        totals: null,
        openRouter: await openRouterKeyInfo(),
        storage: null,
        creditLiability: null,
      });
    }

    const rows = (projects ?? []) as Array<{
      id: string;
      user_id: string;
      title: string;
      status: string;
      credits_spent: number;
      provider_cost_usd: number;
      runtime_sec: number | null;
      created_at: string;
      updated_at: string;
    }>;

    const emailById = new Map<string, string>();
    try {
      const { data: users } = await admin.auth.admin.listUsers({
        perPage: 200,
      });
      for (const u of users?.users ?? []) {
        if (u.email) emailById.set(u.id, u.email);
      }
    } catch {
      // emails are a nicety, not a requirement
    }

    const { data: accounts } = await admin
      .from("avatar_credit_accounts")
      .select("balance");
    const creditLiability = (accounts ?? []).reduce(
      (sum, row) =>
        sum + ((row as { balance?: number }).balance ?? 0),
      0,
    );

    const [openRouter, storage] = await Promise.all([
      openRouterKeyInfo(),
      studioStorageBytes(admin),
    ]);

    return NextResponse.json({
      ok: true,
      available: true,
      projects: rows.map((row) => ({
        ...row,
        ownerEmail: emailById.get(row.user_id) ?? null,
      })),
      totals: {
        projects: rows.length,
        episodesDone: rows.filter((r) => r.status === "done").length,
        creditsSpent: rows.reduce((s, r) => s + (r.credits_spent ?? 0), 0),
        providerCostUsd: rows.reduce(
          (s, r) => s + (r.provider_cost_usd ?? 0),
          0,
        ),
      },
      openRouter,
      storage,
      creditLiability,
    });
  } catch (error) {
    return serverError(error);
  }
}
