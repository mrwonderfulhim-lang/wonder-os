import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Claim Your Place — Wonder OS",
  description:
    "You crossed the valley in Wonder: Breathe Awaken. Claim your Wonder OS account and bring your trio home — your library, community, music room and WonderSafe™ are waiting.",
  openGraph: {
    title: "Claim Your Place — Wonder OS",
    description:
      "Your valley was only the beginning. Claim your place in Wonder OS.",
    url: "https://wonder-os.vercel.app/claim",
    siteName: "Wonder OS",
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "Wonder OS",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Claim Your Place — Wonder OS",
    description:
      "Your valley was only the beginning. Claim your place in Wonder OS.",
    images: ["/icons/icon-512.png"],
  },
};

const CREDENTIALS_LINE =
  "Ordained Minister · Master Life Coach · Master NLP · Master Breathwork Coach · IICT Accreditation · CCE ICF International Accreditation · AI and Automation Masters Certification";

/** Query params arrive from the game's Day 7 crossover link. Keep them
 *  short and plain — they are reflected in copy, never trusted as markup. */
function cleanParam(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  const cleaned = raw.trim().slice(0, 60);
  return cleaned.length > 0 ? cleaned : null;
}

export default async function ClaimPage({
  searchParams,
}: {
  searchParams: Promise<{ path?: string | string[]; trio?: string | string[] }>;
}) {
  const params = await searchParams;
  const path = cleanParam(params.path);
  const trio = cleanParam(params.trio);

  const signupParams = new URLSearchParams();
  if (path) signupParams.set("path", path);
  if (trio) signupParams.set("trio", trio);
  const signupHref = signupParams.toString()
    ? `/signup?${signupParams.toString()}`
    : "/signup";

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-16">
      {/* Brand wash: crimson → indigo → plum, kept quiet behind the card. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 0%, rgba(153,27,27,0.55) 0%, transparent 60%), radial-gradient(55% 45% at 85% 15%, rgba(49,46,129,0.7) 0%, transparent 60%), radial-gradient(70% 55% at 50% 110%, rgba(88,28,78,0.55) 0%, transparent 65%)",
        }}
      />
      <div className="relative w-full max-w-xl rounded-2xl border border-amber-900/50 bg-zinc-950/80 p-8 text-center shadow-2xl sm:p-10">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          Wonder: Breathe Awaken · Day 7
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-amber-50 sm:text-4xl">
          Your valley was only the beginning — claim your place in Wonder OS.
        </h1>

        <div className="mt-5 space-y-3 text-base leading-7 text-zinc-300">
          <p>
            Seven days ago you stepped into the valley. You breathed, you
            tranced, you remembered. The game was the doorway — this is the
            house on the other side of it.
          </p>
          {path && (
            <p>
              You walked the valley as a{" "}
              <span className="font-semibold text-amber-200">{path}</span>.
              That path continues here.
            </p>
          )}
          {trio && (
            <p>
              Your trio —{" "}
              <span className="font-semibold text-amber-200">{trio}</span> —
              crossed with you. Claim your account and bring them home.
            </p>
          )}
          <p>
            Inside Wonder OS: your library, the community, the music room,
            the dramas, and WonderSafe™ — everything The Wonderful YOU
            builds, in one place, under your name.
          </p>
        </div>

        <Link
          href={signupHref}
          className="mt-8 inline-block rounded-lg bg-amber-400 px-6 py-3 text-base font-semibold text-black transition hover:bg-amber-300"
        >
          Claim your account
        </Link>

        <p className="mt-5 text-sm text-zinc-400">
          Already a member?{" "}
          <Link
            href="/login"
            className="text-amber-200 underline-offset-4 transition hover:underline"
          >
            Sign in
          </Link>
        </p>

        <footer className="mt-10 border-t border-zinc-800 pt-6">
          <p className="text-sm text-zinc-300">
            by <span className="font-semibold text-white">mrwonderfulhim™</span>
          </p>
          <p className="mt-2 text-xs leading-5 text-zinc-500">
            {CREDENTIALS_LINE}
          </p>
          <p className="mt-4 text-xs tracking-wide text-zinc-500 italic">
            “You were never lost. Only forgotten. Remember who you are.”
          </p>
        </footer>
      </div>
    </main>
  );
}
