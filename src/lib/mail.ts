/**
 * Minimal transactional email via Resend's HTTP API — no extra dependency.
 *
 * Configure `RESEND_API_KEY` and optionally `RESEND_FROM` in .env.
 * When mail is not configured the helpers fail closed (return false) so a
 * school claim can never be auto-approved without an email proof; such claims
 * stay PENDING for manual review by an admin.
 */
const API = 'https://api.resend.com/emails';

function key(): string {
  return process.env.RESEND_API_KEY?.trim() || '';
}

export function mailConfigured(): boolean {
  return key().length > 0;
}

export async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  const apiKey = key();
  if (!apiKey) {
    console.warn('[mail] RESEND_API_KEY not configured — email skipped');
    return false;
  }
  const from = process.env.RESEND_FROM?.trim() || 'ZevPdf <no-reply@zevpdf.com>';
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      console.error('[mail] Resend rejected:', res.status, (await res.text()).slice(0, 200));
      return false;
    }
    return true;
  } catch (err) {
    console.error('[mail] send failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

// Email clients do not load site CSS/favicons: the logo must be an <img> with
// an absolute HTTPS URL and explicit width/alt (works in Gmail, Outlook, Apple
// Mail). The public asset is immutable-cached and already live.
const LOGO_URL = 'https://zevpdf.com/branding/logo-header.webp';

const wrap = (title: string, body: string) =>
  `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#2a0a1a;padding:8px 0">` +
  `<div style="padding:0 0 18px;text-align:center">` +
  `<img src="${LOGO_URL}" width="140" alt="ZevPdf" style="display:inline-block;width:140px;height:auto;border:0;outline:none;text-decoration:none"/>` +
  `</div>` +
  `<div style="border-top:3px solid #c8a45c"></div>` +
  `<h2 style="color:#5c0632;margin:18px 0 10px;font-size:20px">${title}</h2><p style="font-size:14px;line-height:1.6">${body}</p>` +
  `<hr style="border:none;border-top:1px solid #ecd8e1;margin:24px 0"/>` +
  `<p style="font-size:12px;color:#8a6b7b">ZevPdf Schools · info@zevpdf.com</p></div>`;

export function claimVerificationEmail(schoolName: string, link: string): { subject: string; html: string } {
  return {
    subject: `Verify your email to claim ${schoolName} on ZevPdf`,
    html: wrap(
      'Confirm your school email',
      `You (or someone using your address) asked to manage the <strong>${schoolName}</strong> profile on ZevPdf. ` +
      `Confirm that this is your work email by opening the link below. The link expires in 24 hours.<br/><br/>` +
      `<a href="${link}" style="background:#5c0632;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Verify email</a>` +
      `<br/><br/>If you did not request this, you can ignore this email.`,
    ),
  };
}

export function claimStatusEmail(schoolName: string, status: 'APPROVED' | 'REJECTED', note?: string | null): { subject: string; html: string } {
  const approved = status === 'APPROVED';
  return {
    subject: `${schoolName} claim ${approved ? 'approved' : 'not approved'} on ZevPdf`,
    html: wrap(
      approved ? 'Your school profile is yours' : 'Update on your claim',
      approved
        ? `Your ownership claim for <strong>${schoolName}</strong> was approved. You can now edit the profile, reply to reviews and see parent leads in the owner console.<br/><br/><a href="https://zevpdf.com/owner">Open owner console</a>`
        : `We could not verify your claim for <strong>${schoolName}</strong>.${note ? ` Reason: ${note}` : ' If this was a mistake, reply to this email with proof of your role.'}`,
    ),
  };
}
