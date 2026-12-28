import { Resend } from 'resend';
import { createEmailToken } from '@/lib/email-tokens';

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM = 'Vuxi <noreply@vuxi.ai>';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://vuxi.ai';

export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export async function sendReportReadyEmail({
  to,
  reportId,
  websiteUrl,
  score,
  previousScore,
}: {
  to: string;
  reportId: number;
  websiteUrl: string;
  score?: number | null;
  previousScore?: number | null;
}) {
  if (!resend) {
    console.warn('RESEND_API_KEY not set — skipping report-ready email');
    return;
  }

  const reportUrl = `${APP_URL}/report/${reportId}`;
  const changed = score != null && previousScore != null && score !== previousScore;
  const before = changed ? ` (was ${previousScore}/10)` : '';
  const scoreText = score != null ? `Overall score: <strong>${score}/10</strong>${before}<br>` : '';

  await resend.emails.send({
    from: FROM,
    to,
    subject: changed
      ? `${websiteUrl} went from ${previousScore} to ${score} out of 10`
      : `Your Vuxi report for ${websiteUrl} is ready`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#1e293b">
        <h2 style="margin-bottom:8px">Your UX report is ready</h2>
        <p style="color:#475569;margin-top:0">
          The analysis for <strong>${escapeHtml(websiteUrl)}</strong> has completed.
        </p>
        <p style="color:#475569">
          ${scoreText}
        </p>
        <a href="${reportUrl}"
           style="display:inline-block;margin-top:8px;padding:12px 24px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">
          View Report
        </a>
        <p style="margin-top:32px;font-size:12px;color:#94a3b8">
          You're receiving this because you ran an analysis on Vuxi.
        </p>
      </div>
    `,
  });
}

/** A short message with one button. Unlike the report email, the reader is waiting for it, so failing is an error. */
async function sendActionEmail({ to, subject, text, button, url }: { to: string; subject: string; text: string; button: string; url: string }) {
  if (!resend) {
    if (process.env.NODE_ENV === 'production') throw new Error('RESEND_API_KEY not set');
    console.warn(`RESEND_API_KEY not set — "${subject}" would link to ${url}`);
    return;
  }
  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#1e293b">
        <h2 style="margin-bottom:8px">${escapeHtml(subject)}</h2>
        <p style="color:#475569">${escapeHtml(text)}</p>
        <a href="${url}"
           style="display:inline-block;margin-top:8px;padding:12px 24px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">
          ${button}
        </a>
      </div>
    `,
  });
  if (error) throw new Error(error.message);
}

type Recipient = { id: number; email: string; passwordHash: string | null };

export async function sendVerificationEmail(user: Recipient) {
  const token = await createEmailToken('verify-email', user);
  await sendActionEmail({
    to: user.email,
    subject: 'Confirm your email address',
    text: 'Confirm your address to get your free credit and run your first analysis. If you did not sign up for Vuxi, ignore this email.',
    button: 'Confirm email',
    url: `${APP_URL}/api/auth/verify-email?token=${token}`,
  });
}

export async function sendPasswordResetEmail(user: Recipient) {
  const token = await createEmailToken('reset-password', user);
  await sendActionEmail({
    to: user.email,
    subject: 'Reset your Vuxi password',
    text: 'This link works once, for one hour. If you did not ask for it, ignore this email: your password stays the same.',
    button: 'Choose a new password',
    url: `${APP_URL}/reset-password?token=${token}`,
  });
}

export async function sendRescansStoppedEmail({ to, websiteUrl }: { to: string; websiteUrl: string }) {
  await sendActionEmail({
    to,
    subject: 'Your monthly re-scans have stopped',
    text: `We could not re-scan ${websiteUrl} because you have no credits left. Add a credit, then turn re-scans on again from your dashboard.`,
    button: 'Open dashboard',
    url: `${APP_URL}/dashboard`,
  });
}
