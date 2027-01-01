import crypto from 'node:crypto';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export function isRazorpayConfigured(): boolean {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

function safeEqualHex(expectedHex: string, actualHex: string): boolean {
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(actualHex, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function createRazorpayOrder(amountInr: number, receipt: string) {
  if (!isRazorpayConfigured()) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(503, 'Online payment gateway is not configured yet. Please use Cash on Delivery.');
    }
    return {
      mode: 'demo' as const,
      keyId: 'rzp_test_demo',
      razorpayOrderId: `order_demo_${Date.now()}`,
      amountPaise: Math.round(amountInr * 100),
      currency: 'INR',
    };
  }

  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amountInr * 100),
      currency: 'INR',
      receipt,
    }),
  });

  if (!res.ok) {
    throw new AppError(502, 'Could not initialize payment gateway');
  }

  const data = (await res.json()) as { id: string; amount: number; currency: string };
  return {
    mode: 'live' as const,
    keyId: env.RAZORPAY_KEY_ID!,
    razorpayOrderId: data.id,
    amountPaise: data.amount,
    currency: data.currency,
  };
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!isRazorpayConfigured()) {
    if (env.NODE_ENV === 'production') return false;
    return orderId.startsWith('order_demo_') && signature === 'demo_verified';
  }
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeEqualHex(expected, signature);
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}

export async function createRazorpayRefund(paymentId: string, amountInr?: number) {
  if (!isRazorpayConfigured()) {
    throw new AppError(503, 'Razorpay credentials are not configured for refunds');
  }
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(amountInr ? { amount: Math.round(amountInr * 100) } : {}),
  });
  if (!res.ok) {
    throw new AppError(502, 'Could not process Razorpay refund');
  }
  return (await res.json()) as { id: string; status: string; amount: number };
}
