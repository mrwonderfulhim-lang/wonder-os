"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/portal", label: "Home" },
  { href: "/portal/coach", label: "Coach" },
  { href: "/portal/library", label: "My Library" },
  { href: "/portal/community", label: "Community" },
  { href: "/portal/live", label: "Live" },
] as const;

/** Shared navigation across the client portal pages. */
export function PortalNav() {
  const pathname = usePathname();
  return (
    <nav className="mt-6 flex flex-wrap justify-center gap-2">
      {LINKS.map((link) => {
        const isActive = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              isActive
                ? "rounded-full border border-amber-500/60 bg-amber-500/10 px-4 py-1.5 text-sm font-medium text-amber-200"
                : "rounded-full border border-zinc-800 bg-zinc-900/60 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
