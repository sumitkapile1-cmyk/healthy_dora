import crypto from 'node:crypto';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export function isRazorpayConfigured(): boolean {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

export async function createRazorpayOrder(amountInr: number, receipt: string) {
  if (!isRazorpayConfigured()) {
    // Clean sandbox/demo order ID when keys are not configured in local dev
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
    return orderId.startsWith('order_demo_') && signature === 'demo_verified';
  }
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
