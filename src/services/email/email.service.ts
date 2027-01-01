import "server-only";

import { APP_NAME } from "@/constants/app/app.constants";
import {
  CLOUDFLARE_API_URL,
  EMAIL_TIMEOUT_MS,
} from "@/constants/email/email.constants";
import type {
  CloudflareEmailResponse,
  EmailInput,
} from "@/types/email/email.types";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = process.env.CLOUDFLARE_EMAIL_TOKEN;
const from = process.env.EMAIL_FROM;
const isConfigured = Boolean(accountId && apiToken && from);
const isDevelopment = process.env.NODE_ENV === "development";

export const isEmailEnabled = isConfigured || isDevelopment;

async function sendEmail(email: EmailInput) {
  if (!isConfigured) {
    if (!isDevelopment) {
      throw new Error("Email isn't set up.");
    }

    console.log(`[email] ${email.subject}\n${email.text}`);
    return;
  }

  const response = await fetch(
    `${CLOUDFLARE_API_URL}/accounts/${accountId}/email/sending/send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, ...email }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    },
  );
  const body: CloudflareEmailResponse = await response
    .json()
    .catch(() => ({}));
  const isRejected = Boolean(
    body.result?.permanent_bounces?.length ||
      body.result?.suppressed_recipients?.length,
  );

  if (!response.ok || !body.success || isRejected) {
    const reason = body.errors
      ?.map(({ code, message }) => `${code} ${message}`)
      .join(", ");
    throw new Error(
      `Cloudflare didn't send the email (${response.status}): ${reason || "recipient rejected"}`,
    );
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendResetPasswordEmail(to: string, url: string) {
  const intro = `Someone asked to reset the password for your ${APP_NAME} account.`;
  const note =
    "The link works for 1 hour. If this wasn't you, ignore this email and your password stays the same.";

  await sendEmail({
    to,
    subject: `Reset your ${APP_NAME} password`,
    text: `${intro}\n\n${url}\n\n${note}`,
    html: `<div style="max-width:440px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.6;color:#1c1b1a">
<p style="margin:0 0 20px;font-weight:600">${APP_NAME}</p>
<p style="margin:0 0 20px">${intro}</p>
<p style="margin:0 0 20px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#1c1b1a;color:#ffffff;font-weight:500;text-decoration:none">Choose a new password</a></p>
<p style="margin:0;font-size:13px;color:#76726c">${note}</p>
</div>`,
  });
}
