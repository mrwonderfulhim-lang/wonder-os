import type { Metadata } from "next";

// The signup page itself is a client component, so its social metadata
// lives here in the segment layout (rendered server-side, page untouched).
export const metadata: Metadata = {
  title: "Create your account — Wonder OS",
  description:
    "Create your Wonder OS account — your Heart Reset™ portal, library, community, music room and WonderSafe™, all in one place.",
  openGraph: {
    title: "Create your account — Wonder OS",
    description:
      "Your Heart Reset™ portal is waiting. Create your Wonder OS account.",
    url: "https://wonder-os.vercel.app/signup",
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
    title: "Create your account — Wonder OS",
    description:
      "Your Heart Reset™ portal is waiting. Create your Wonder OS account.",
    images: ["/icons/icon-512.png"],
  },
};

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
