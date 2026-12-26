import "server-only";

/**
 * Transactional email via Resend (upgrade approved Dec 26, 2026).
 *
 * Wonder OS's in-app channels (DMs, push) only reach members who come
 * back; email is the channel that reaches a member who has gone
 * quiet. This module is the send path for Wondrissa's re-engagement
 * email (src/lib/greeter.ts) and the future home of any other
 * transactional send.
 *
 * Configuration is entirely env-driven, and everything fails soft:
 * - RESEND_API_KEY unset → every send is a no-op returning
 *   { sent: false, reason: "not_configured" }. The app runs exactly
 *   as before until the owner's key lands.
 * - RESEND_FROM_EMAIL unset → also a no-op ("from_not_configured"):
 *   the From address must be on the owner's verified Resend domain,
 *   so nothing sends from a guessed address.
 *
 * The Resend API is called with a plain fetch — no SDK dependency.
 * Sends are single-recipient transactional calls only; there is no
 * bulk/list machinery here by design.
 */

const RESEND_API_URL = "https://api.resend.com/emails";

export function hasResendEnv(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendEmailOutcome {
  sent: boolean;
  reason?: string;
  /** Resend's message id, when the send was accepted. */
  id?: string;
}

export async function sendEmail(
  input: SendEmailInput,
): Promise<SendEmailOutcome> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "not_configured" };
  const from = process.env.RESEND_FROM_EMAIL;
  if (!from) return { sent: false, reason: "from_not_configured" };

  try {
    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        ...(input.html ? { html: input.html } : {}),
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      return {
        sent: false,
        reason: `resend_http_${response.status}:${detail.slice(0, 160)}`,
      };
    }
    const payload = (await response.json().catch(() => null)) as {
      id?: string;
    } | null;
    return { sent: true, id: payload?.id };
  } catch (error) {
    return {
      sent: false,
      reason: `resend_fetch_failed:${(error as Error).message.slice(0, 160)}`,
    };
  }
}

const PORTAL_URL = "https://wonder-os.vercel.app/portal";

/**
 * Wondrissa's re-engagement email — the email twin of her
 * re-engagement DM (same copy heart, same moment: it only fires when
 * the DM fires, under the DM's dedupe window in greeter.ts, so a
 * member is never contacted twice in one window).
 */
export async function sendReengagementEmail(
  to: string,
): Promise<SendEmailOutcome> {
  const text =
    "It's been a few quiet days — that's alright.\n\n" +
    "Your next step is still right where you left it: today's practice " +
    "in the portal, one check-in, one breath. Come back when you're " +
    "ready; the door stays open.\n\n" +
    `Your portal: ${PORTAL_URL}\n\n` +
    "— Wondrissa, for The Wonderful YOU";
  return sendEmail({
    to,
    subject: "Your next step is still here — Wondrissa",
    text,
  });
}
