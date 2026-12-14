import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export async function sendOtpEmail(to: string, name: string, otp: string): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(
        503,
        'Email OTP service is not configured yet. Please add RESEND_API_KEY in Vercel Environment Variables.'
      );
    }
    return;
  }

  const from = env.EMAIL_FROM || 'Healthy DORA <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `${otp} is your Healthy DORA verification code`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#F5F0E5;border-radius:16px;border:1px solid #C6A66B;">
          <h2 style="color:#173D30;margin:0 0 8px;">Healthy DORA</h2>
          <p style="color:#452A18;font-size:14px;margin:0 0 18px;">Hi ${name || 'there'}, use this one-time verification code to verify your account:</p>
          <div style="background:#173D30;color:#C6A66B;font-size:28px;font-weight:700;letter-spacing:8px;text-align:center;padding:14px 20px;border-radius:12px;">
            ${otp}
          </div>
          <p style="color:#452A18;font-size:12px;margin:18px 0 0;">This code expires in 10 minutes. Never share it with anyone.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[DORA EMAIL ERROR]', res.status, errText);
    throw new AppError(502, 'Could not send OTP email. Check RESEND_API_KEY and EMAIL_FROM settings.');
  }
}
