import crypto from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';

process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dora_naturals_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-string-at-least-32-characters-long';

import { env } from '../src/config/env';
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from '../src/services/payment';

describe('Payment gateway security', () => {
  afterEach(() => {
    env.NODE_ENV = 'test';
    env.RAZORPAY_KEY_ID = undefined;
    env.RAZORPAY_KEY_SECRET = undefined;
    env.RAZORPAY_WEBHOOK_SECRET = undefined;
  });

  it('blocks simulated demo orders in production when Razorpay keys are absent', async () => {
    env.NODE_ENV = 'production';
    await expect(createRazorpayOrder(499, 'DORA-TEST-1')).rejects.toMatchObject({ statusCode: 503 });
  });

  it('rejects demo signature in production and handles malformed signature lengths safely', () => {
    env.NODE_ENV = 'production';
    expect(verifyRazorpaySignature('order_demo_123', 'pay_123', 'demo_verified')).toBe(false);

    env.RAZORPAY_KEY_ID = 'rzp_test_123';
    env.RAZORPAY_KEY_SECRET = 'secret_key_123';
    expect(verifyRazorpaySignature('order_1', 'pay_1', 'short')).toBe(false);

    const validSig = crypto
      .createHmac('sha256', 'secret_key_123')
      .update('order_1|pay_1')
      .digest('hex');
    expect(verifyRazorpaySignature('order_1', 'pay_1', validSig)).toBe(true);
  });

  it('verifies Razorpay webhook HMAC-SHA256 signature', () => {
    env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_123';
    const payload = JSON.stringify({ event: 'payment.captured' });
    const sig = crypto.createHmac('sha256', 'whsec_test_123').update(payload).digest('hex');

    expect(verifyRazorpayWebhookSignature(payload, sig)).toBe(true);
    expect(verifyRazorpayWebhookSignature(payload, 'bad_sig')).toBe(false);
  });
});
