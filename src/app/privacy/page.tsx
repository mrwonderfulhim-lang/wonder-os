import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy — Wonder OS",
  description:
    "How Wonder OS (The Wonderful YOU) collects, uses, and protects your information.",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-6 text-zinc-400">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight text-white">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-zinc-500">
        Wonder OS · Effective December 25, 2026
      </p>

      <div className="mt-6 space-y-3 text-sm leading-6 text-zinc-400">
        <p>
          Wonder OS is the member portal of The Wonderful YOU, run by
          mrwonderfulhim (DBA mrwonderfulhim). This page explains, in plain
          language, what information the app collects, how it is used, and
          the choices you have.
        </p>
      </div>

      <Section title="What we collect">
        <p>
          <strong className="text-zinc-200">Account information.</strong>{" "}
          When you sign up, we collect your email address and a password.
          Your password is stored in encrypted (hashed) form by our sign-in
          provider — we never see or store it in plain text.
        </p>
        <p>
          <strong className="text-zinc-200">Profile information.</strong>{" "}
          Anything you choose to add to your member profile: a display name,
          a short bio, a location, and a profile photo.
        </p>
        <p>
          <strong className="text-zinc-200">Content you create.</strong>{" "}
          Community posts and comments, direct messages you send to other
          members, the members you follow or connect with, notifications
          about your activity, and your conversations with the Wonder OS
          coach (GroundedGuide) and greeter (Wondrissa). Coach conversations
          are saved to your account so the coach can keep context between
          visits.
        </p>
        <p>
          <strong className="text-zinc-200">Purchase records.</strong>{" "}
          When you buy a book, program, or other product, payment is handled
          by Square. We receive your email address and a record of what you
          bought so we can unlock it in your library. We never see or store
          your full card number.
        </p>
        <p>
          <strong className="text-zinc-200">Sign-in storage.</strong> The
          app keeps a sign-in token in your browser&apos;s local storage so
          you stay signed in between visits. We do not use advertising or
          cross-site tracking cookies.
        </p>
      </Section>

      <Section title="How we use it">
        <p>Your information is used only to run Wonder OS:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>to create and secure your account and sign you in;</li>
          <li>
            to give you the portal — your library, programs, music room,
            and WonderSafe™;
          </li>
          <li>to deliver the products you buy and unlock them in the app;</li>
          <li>
            to run the community features — profiles, the member directory,
            follows and friends, direct messages, and notifications;
          </li>
          <li>
            to generate replies from the AI coach and greeter when you chat
            with them;
          </li>
          <li>
            to respond when you contact us, and to keep the service safe
            and working.
          </li>
        </ul>
      </Section>

      <Section title="Who processes it for us">
        <p>
          We use a small number of service providers to run the app. They
          process information only to provide their service to us:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="text-zinc-200">Supabase</strong> — account
            sign-in and the database and file storage where member data
            lives.
          </li>
          <li>
            <strong className="text-zinc-200">Vercel</strong> — hosting for
            the website and app.
          </li>
          <li>
            <strong className="text-zinc-200">Square</strong> — payment
            processing for purchases. Your card details go to Square, never
            to us.
          </li>
          <li>
            <strong className="text-zinc-200">OpenRouter</strong> — when you
            chat with the AI coach or greeter, your message is sent through
            OpenRouter to the AI model that writes the reply.
          </li>
        </ul>
      </Section>

      <Section title="What we never do">
        <p>
          We do not sell your personal information. We do not share it with
          advertisers, and Wonder OS carries no advertising.
        </p>
      </Section>

      <Section title="Your choices">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            You can view and update your profile information in the app at
            any time.
          </li>
          <li>
            You can ask us what information we hold about you, or ask us to
            correct it, by emailing us at the address below.
          </li>
          <li>
            You can ask us to delete your account and your information at
            any time — see the{" "}
            <Link
              href="/delete-account"
              className="text-white underline underline-offset-2"
            >
              account deletion page
            </Link>
            .
          </li>
        </ul>
      </Section>

      <Section title="Children">
        <p>
          Wonder OS is built for adults. We do not knowingly collect
          information from children under 13.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          If this policy changes, we will update this page and change the
          effective date above.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          The Wonderful YOU (mrwonderfulhim)
          <br />
          Email:{" "}
          <a
            href="mailto:thewonderfulyou2@gmail.com"
            className="text-white underline underline-offset-2"
          >
            thewonderfulyou2@gmail.com
          </a>
          <br />
          Phone:{" "}
          <a
            href="tel:+19413901312"
            className="text-white underline underline-offset-2"
          >
            941-390-1312
          </a>
        </p>
      </Section>

      <footer className="mt-12 border-t border-zinc-800 pt-6 text-center text-xs text-zinc-500">
        <Link href="/login" className="underline-offset-2 hover:underline">
          Sign in
        </Link>
        <span className="mx-3">·</span>
        <Link
          href="/delete-account"
          className="underline-offset-2 hover:underline"
        >
          Delete account
        </Link>
      </footer>
    </main>
  );
}
