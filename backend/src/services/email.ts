import { env } from '../config/env';
import { AppError } from '../utils/AppError';

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[ch] || ch;
  });
}

async function sendResendEmail(opts: { to: string; subject: string; html: string; strict?: boolean }): Promise<void> {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (opts.strict && env.NODE_ENV === 'production') {
      throw new AppError(
        503,
        'Email OTP service is not configured yet. Please add RESEND_API_KEY in Vercel Environment Variables.'
      );
    }
    return;
  }

  const from = env.EMAIL_FROM?.trim() || 'Healthy DORA <onboarding@resend.dev>';
  let res: Response;
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
      }),
    });
  } catch (err) {
    console.error('[DORA EMAIL NETWORK ERROR]', err instanceof Error ? err.message : err);
    if (opts.strict) throw new AppError(502, 'Unable to reach email service. Please try again shortly.');
    return;
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[DORA EMAIL ERROR]', res.status, errText);
    if (!opts.strict) return;
    if (res.status === 401) {
      throw new AppError(502, 'Invalid RESEND_API_KEY configuration. Please check your Resend API key.');
    }
    if (res.status === 403) {
      throw new AppError(
        502,
        'Resend sender domain is not verified for this recipient. Verify your domain in Resend and set EMAIL_FROM.'
      );
    }
    throw new AppError(502, 'Could not send OTP email. Check RESEND_API_KEY and EMAIL_FROM settings.');
  }
}

function wrapEmail(title: string, bodyHtml: string): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#F7F3E8;border-radius:16px;border:1px solid #D6B45C;">
      <h2 style="color:#09291F;margin:0 0 6px;">DORA NATURALS</h2>
      <p style="color:#D6B45C;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 18px;">Nature, Preserved Beautifully</p>
      <h3 style="color:#09291F;margin:0 0 12px;">${escapeHtml(title)}</h3>
      ${bodyHtml}
      <p style="color:#452A18;font-size:11px;margin:20px 0 0;border-top:1px solid #E6CA82;padding-top:12px;">
        DORA Naturals by DORA Industries · Pure Dehydrated Fruits, Vegetables &amp; Superfood Powders
      </p>
    </div>
  `;
}

export async function sendOtpEmail(to: string, name: string, otp: string): Promise<void> {
  await sendResendEmail({
    to,
    subject: `${otp} is your Healthy DORA verification code`,
    strict: true,
    html: wrapEmail(
      'Verify Your Account',
      `
        <p style="color:#452A18;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(name || 'there')}, use this one-time verification code:</p>
        <div style="background:#09291F;color:#D6B45C;font-size:28px;font-weight:700;letter-spacing:8px;text-align:center;padding:14px 20px;border-radius:12px;">
          ${otp}
        </div>
        <p style="color:#452A18;font-size:12px;margin:16px 0 0;">This code expires in 10 minutes. Never share it with anyone.</p>
      `
    ),
  });
}

export async function sendOrderEmail(input: {
  to?: string;
  name?: string;
  orderNumber: string;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  heading: string;
  note?: string;
}): Promise<void> {
  if (!input.to || env.NODE_ENV === 'test') return;
  await sendResendEmail({
    to: input.to,
    subject: `${input.heading} — Order #${input.orderNumber} | DORA Naturals`,
    strict: false,
    html: wrapEmail(
      input.heading,
      `
        <p style="color:#452A18;font-size:14px;margin:0 0 12px;">Hi ${escapeHtml(input.name || 'Customer')},</p>
        <p style="color:#452A18;font-size:14px;margin:0 0 12px;">
          Order <strong>#${escapeHtml(input.orderNumber)}</strong> · Total: <strong>₹${input.total}</strong>
        </p>
        <p style="color:#452A18;font-size:13px;margin:0 0 8px;">
          Status: <strong style="text-transform:uppercase;">${escapeHtml(input.status)}</strong> ·
          Payment: <strong style="text-transform:uppercase;">${escapeHtml(input.paymentMethod)} (${escapeHtml(input.paymentStatus)})</strong>
        </p>
        ${input.note ? `<p style="color:#09291F;font-size:13px;margin:12px 0 0;">${escapeHtml(input.note)}</p>` : ''}
      `
    ),
  });
}
