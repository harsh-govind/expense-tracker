import "server-only";

import { Resend } from "resend";

import { APP_NAME } from "@/constants/app/app.constants";
import type { EmailInput } from "@/types/email/email.types";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM;
const resend = apiKey && from ? new Resend(apiKey) : null;
const isDevelopment = process.env.NODE_ENV === "development";

export const needsVerifiedEmail = resend !== null;

export const isEmailEnabled = Boolean(resend) || isDevelopment;

async function sendEmail(email: EmailInput) {
  if (!resend || !from) {
    if (!isDevelopment) {
      throw new Error("Email isn't set up.");
    }

    console.log(`[email] ${email.subject}\n${email.text}`);
    return;
  }

  const { error } = await resend.emails.send({
    from: from.includes("<") ? from : `${APP_NAME} <${from}>`,
    ...email,
  });

  if (error) {
    throw new Error(`Resend didn't send the email: ${error.message}`);
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sendLinkEmail(
  to: string,
  url: string,
  {
    subject,
    intro,
    action,
    note,
  }: { subject: string; intro: string; action: string; note: string },
) {
  await sendEmail({
    to,
    subject,
    text: `${intro}\n\n${url}\n\n${note}`,
    html: `<div style="max-width:440px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.6;color:#1c1b1a">
<p style="margin:0 0 20px;font-weight:600">${APP_NAME}</p>
<p style="margin:0 0 20px">${intro}</p>
<p style="margin:0 0 20px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#1c1b1a;color:#ffffff;font-weight:500;text-decoration:none">${action}</a></p>
<p style="margin:0;font-size:13px;color:#76726c">${note}</p>
</div>`,
  });
}

export function sendResetPasswordEmail(to: string, url: string) {
  return sendLinkEmail(to, url, {
    subject: `Reset your ${APP_NAME} password`,
    intro: `Someone asked to reset the password for your ${APP_NAME} account.`,
    action: "Choose a new password",
    note: "The link works for 1 hour. If this wasn't you, ignore this email and your password stays the same.",
  });
}

export function sendVerificationEmail(to: string, url: string) {
  return sendLinkEmail(to, url, {
    subject: `Confirm your email for ${APP_NAME}`,
    intro: `Confirm this is your email to start using ${APP_NAME}.`,
    action: "Confirm my email",
    note: "The link works for 1 hour. If you didn't sign up, ignore this email.",
  });
}
