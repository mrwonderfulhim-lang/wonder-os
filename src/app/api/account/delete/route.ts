import { NextResponse } from "next/server";
import { getSupabaseAdmin, hasSupabaseAdminEnv } from "@/lib/supabaseServer";
import { serverError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Self-serve account deletion (Dec 25, 2026).
 *
 * POST /api/account/delete — deletes the CALLER's account and data.
 *
 * Safety model:
 * - The request carries the member's own Supabase access token
 *   (Authorization: Bearer <token>), verified server-side against
 *   Supabase Auth — the same pattern as /api/coach/chat.
 * - The user id is derived ONLY from that verified token. Any id in the
 *   request body is ignored, so a member can never delete anyone else.
 * - Deletion runs with the service role (server-side only): the
 *   member's rows are removed from every user table first (children
 *   before parents; every one of these tables also has ON DELETE
 *   CASCADE to auth.users as a backstop), their avatar files are
 *   removed from storage, and the Supabase Auth user is deleted last —
 *   the point of no return. If any step fails, the auth user is left
 *   in place and the request can be retried or done by email instead.
 * - Square keeps its own transaction records (see /privacy and
 *   /delete-account); only Wonder OS data is deleted here.
 */

async function authenticate(request: Request) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (!token) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Missing Authorization: Bearer <access token>" },
        { status: 401 },
      ),
    };
  }
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Invalid or expired access token" },
        { status: 401 },
      ),
    };
  }
  return { admin, user: data.user };
}

function envGuard() {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin env is not configured" },
      { status: 503 },
    );
  }
  return null;
}

type Admin = ReturnType<typeof getSupabaseAdmin>;

async function removeAvatarFiles(admin: Admin, userId: string) {
  const bucket = admin.storage.from("avatars");
  // Avatar uploads live under avatars/<user-id>/... — remove them all.
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await bucket.list(userId, {
      limit: 100,
      offset,
    });
    if (error) throw new Error(`avatar list failed: ${error.message}`);
    if (!data || data.length === 0) return;
    const paths = data.map((entry) => `${userId}/${entry.name}`);
    const { error: removeError } = await bucket.remove(paths);
    if (removeError) {
      throw new Error(`avatar remove failed: ${removeError.message}`);
    }
    if (data.length < 100) return;
  }
}

export async function POST(request: Request) {
  const guard = envGuard();
  if (guard) return guard;

  try {
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    const { admin, user } = auth;
    const uid = user.id;

    // 1) Storage first — abort cleanly (nothing else touched) if the
    //    member's own avatar files cannot be removed.
    await removeAvatarFiles(admin, uid);

    // 1b) Wonder Studio media (app-media/studio/<uid>/...) — best
    //     effort and tolerant: the Studio is newer than this route,
    //     and a missing prefix must never block an account deletion.
    try {
      const media = admin.storage.from("app-media");
      const walk = async (prefix: string, depth: number): Promise<void> => {
        if (depth > 4) return;
        const { data } = await media.list(prefix, { limit: 200 });
        const files: string[] = [];
        for (const entry of data ?? []) {
          const path = `${prefix}/${entry.name}`;
          if ((entry.metadata as { size?: number } | null)?.size != null) {
            files.push(path);
          } else {
            await walk(path, depth + 1);
          }
        }
        if (files.length > 0) await media.remove(files);
      };
      await walk(`studio/${uid}`, 0);
    } catch {
      // Studio storage cleanup never blocks account deletion.
    }

    // 1c) Wonder Studio rows (children before parents). Tolerant of
    //     the tables not existing yet — deletion must work before
    //     and after the Studio migration lands.
    const studioSteps: Array<() => PromiseLike<{ error: { message: string } | null }>> = [
      () => admin.from("studio_lines").delete().eq("user_id", uid),
      () => admin.from("studio_scenes").delete().eq("user_id", uid),
      () => admin.from("studio_characters").delete().eq("user_id", uid),
      () => admin.from("studio_projects").delete().eq("user_id", uid),
    ];
    for (const run of studioSteps) {
      const { error } = await run();
      if (
        error &&
        !/does not exist|schema cache|relation .* does not exist/i.test(
          error.message,
        )
      ) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Deletion stopped while removing your Studio projects; your account was not deleted. Please try again or email us instead.",
          },
          { status: 500 },
        );
      }
    }

    // 2) The member's rows, children before parents. Every filter is
    //    scoped to the verified uid — no other member's data is touched.
    const steps: Array<{ label: string; run: () => PromiseLike<{ error: { message: string } | null }> }> = [
      {
        label: "messages",
        run: () => admin.from("messages").delete().eq("sender_id", uid),
      },
      {
        label: "conversations",
        run: () =>
          admin
            .from("conversations")
            .delete()
            .or(`member_a.eq.${uid},member_b.eq.${uid}`),
      },
      {
        label: "notifications",
        run: () =>
          admin
            .from("notifications")
            .delete()
            .or(`user_id.eq.${uid},actor_id.eq.${uid}`),
      },
      {
        label: "community_comments",
        run: () =>
          admin.from("community_comments").delete().eq("author_id", uid),
      },
      {
        label: "community_posts",
        run: () =>
          admin.from("community_posts").delete().eq("author_id", uid),
      },
      {
        label: "coach_messages",
        run: () => admin.from("coach_messages").delete().eq("user_id", uid),
      },
      {
        label: "intensive_messages",
        run: () =>
          admin.from("intensive_messages").delete().eq("user_id", uid),
      },
      {
        label: "intensive_progress",
        run: () =>
          admin.from("intensive_progress").delete().eq("user_id", uid),
      },
      {
        label: "follows",
        run: () =>
          admin
            .from("follows")
            .delete()
            .or(`follower_id.eq.${uid},following_id.eq.${uid}`),
      },
      {
        label: "friendships",
        run: () =>
          admin
            .from("friendships")
            .delete()
            .or(`requester_id.eq.${uid},addressee_id.eq.${uid}`),
      },
      {
        label: "blocks",
        run: () =>
          admin
            .from("blocks")
            .delete()
            .or(`blocker_id.eq.${uid},blocked_id.eq.${uid}`),
      },
      {
        label: "client_checkins",
        run: () => admin.from("client_checkins").delete().eq("user_id", uid),
      },
      {
        label: "client_progress",
        run: () => admin.from("client_progress").delete().eq("user_id", uid),
      },
      {
        label: "entitlements",
        run: () => admin.from("entitlements").delete().eq("user_id", uid),
      },
      {
        label: "profiles",
        run: () => admin.from("profiles").delete().eq("id", uid),
      },
    ];

    for (const step of steps) {
      const { error } = await step.run();
      if (error) {
        // Stop before the auth user is deleted: the account still
        // exists, so the member can retry or use the email path.
        return NextResponse.json(
          {
            ok: false,
            error: `Deletion stopped while removing ${step.label}; your account was not deleted. Please try again or email us instead.`,
          },
          { status: 500 },
        );
      }
    }

    // 3) The auth user itself — the point of no return. ON DELETE
    //    CASCADE on every user table is the backstop for anything the
    //    explicit pass above could not see.
    const { error: deleteError } = await admin.auth.admin.deleteUser(uid);
    if (deleteError) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Your data was removed but the sign-in account could not be deleted. Please email us so we can finish it.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}
