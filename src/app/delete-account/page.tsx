import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Delete Your Account — Wonder OS",
  description:
    "How to request deletion of your Wonder OS account and your information.",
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

export default function DeleteAccountPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight text-white">
        Delete Your Wonder OS Account
      </h1>
      <p className="mt-2 text-sm text-zinc-500">
        You can delete your account and your information at any time —
        yourself, right in the app, or by asking us. Here is exactly how,
        and what happens next.
      </p>

      <Section title="Fastest: delete it yourself, in the app">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Sign in to Wonder OS.</li>
          <li>
            Go to{" "}
            <strong className="text-zinc-200">My Profile</strong> and
            scroll to <strong className="text-zinc-200">“Delete my
            account”</strong> at the bottom of the page.
          </li>
          <li>
            Press the button, type{" "}
            <strong className="text-zinc-200">DELETE</strong> to confirm,
            and press{" "}
            <strong className="text-zinc-200">
              “Permanently delete my account”
            </strong>
            .
          </li>
        </ol>
        <p>
          This happens immediately — your sign-in, profile, posts,
          messages, conversations, and in-app access are removed right
          away, and you are signed out.
        </p>
      </Section>

      <Section title="Or ask us by email">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Send an email to{" "}
            <a
              href="mailto:thewonderfulyou2@gmail.com?subject=Delete%20my%20Wonder%20OS%20account"
              className="text-white underline underline-offset-2"
            >
              thewonderfulyou2@gmail.com
            </a>{" "}
            <strong className="text-zinc-200">
              from the email address on your Wonder OS account
            </strong>
            .
          </li>
          <li>
            Use the subject line:{" "}
            <strong className="text-zinc-200">
              “Delete my Wonder OS account”
            </strong>
            .
          </li>
          <li>
            We confirm by reply, delete your account, and email you again
            when it is done.
          </li>
        </ol>
        <p>
          Asking from your account email is how we verify the request is
          really yours — it protects your account from someone else deleting
          it.
        </p>
      </Section>

      <Section title="When it happens">
        <p>
          Deleting in the app is immediate. Email requests are completed
          within 30 days of your email, and usually much sooner.
        </p>
      </Section>

      <Section title="What gets deleted">
        <ul className="list-disc space-y-1 pl-5">
          <li>your sign-in account and email address;</li>
          <li>
            your member profile — display name, bio, location, and profile
            photo;
          </li>
          <li>your community posts and comments;</li>
          <li>your direct messages;</li>
          <li>your conversations with the AI coach and greeter;</li>
          <li>your follows, friend connections, and notifications;</li>
          <li>
            your in-app library and program access (entitlements) in Wonder
            OS.
          </li>
        </ul>
      </Section>

      <Section title="What may be kept, briefly">
        <p>
          Purchase and transaction records are kept by Square, our payment
          processor, under its own policies. We may also keep limited
          records for a short time where the law, tax rules, or fraud
          prevention require it. Anything kept this way is not used for any
          other purpose.
        </p>
      </Section>

      <Section title="Before you delete">
        <p>
          Deletion is permanent and cannot be undone. Once your account is
          deleted, your access to the portal — including books, programs,
          and other products you unlocked in Wonder OS — ends. If you only
          need a break, you can simply sign out; your account will be here
          when you come back.
        </p>
      </Section>

      <Section title="Questions">
        <p>
          Email{" "}
          <a
            href="mailto:thewonderfulyou2@gmail.com"
            className="text-white underline underline-offset-2"
          >
            thewonderfulyou2@gmail.com
          </a>{" "}
          or call{" "}
          <a
            href="tel:+19413901312"
            className="text-white underline underline-offset-2"
          >
            941-390-1312
          </a>
          . See also our{" "}
          <Link
            href="/privacy"
            className="text-white underline underline-offset-2"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </Section>

      <footer className="mt-12 border-t border-zinc-800 pt-6 text-center text-xs text-zinc-500">
        <Link href="/login" className="underline-offset-2 hover:underline">
          Sign in
        </Link>
        <span className="mx-3">·</span>
        <Link href="/privacy" className="underline-offset-2 hover:underline">
          Privacy Policy
        </Link>
      </footer>
    </main>
  );
}
