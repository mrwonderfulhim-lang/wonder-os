import Link from "next/link";
import { avatarInitials, memberName, type MemberProfile } from "@/lib/social";

/**
 * A member's avatar: their photo when they have one, warm initials when
 * they don't. Optionally links to their public profile.
 */
export function MemberAvatar({
  profile,
  size = "md",
  link = false,
}: {
  profile: MemberProfile | undefined | null;
  size?: "sm" | "md" | "lg";
  link?: boolean;
}) {
  const sizeClass =
    size === "sm"
      ? "h-7 w-7 text-[10px]"
      : size === "lg"
        ? "h-20 w-20 text-2xl"
        : "h-11 w-11 text-sm";
  const name = memberName(profile);

  const inner = profile?.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={profile.avatar_url}
      alt={name}
      className={`${sizeClass} shrink-0 rounded-full border border-zinc-700 object-cover`}
    />
  ) : (
    <span
      aria-hidden
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 font-semibold text-amber-200`}
    >
      {avatarInitials(name)}
    </span>
  );

  if (link && profile) {
    return (
      <Link
        href={`/portal/members/${profile.id}`}
        aria-label={name}
        className="shrink-0 transition hover:opacity-80"
      >
        {inner}
      </Link>
    );
  }
  return inner;
}
