import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dora_naturals_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-string-at-least-32-characters-long';

import { app } from '../src/app';
import { env } from '../src/config/env';
import { User } from '../src/models/User';
import { sendOtpEmail } from '../src/services/email';

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(`${otp}:${env.JWT_SECRET}`).digest('hex');
}

describe('Email OTP and auth flow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sendOtpEmail throws 503 in production when RESEND_API_KEY is missing', async () => {
    const prevEnv = env.NODE_ENV;
    const prevKey = env.RESEND_API_KEY;
    env.NODE_ENV = 'production';
    env.RESEND_API_KEY = '';
    try {
      await expect(sendOtpEmail('user@example.com', 'Sumit', '123456')).rejects.toMatchObject({
        statusCode: 503,
      });
    } finally {
      env.NODE_ENV = prevEnv;
      env.RESEND_API_KEY = prevKey;
    }
  });

  it('sendOtpEmail sends formatted request to Resend API when configured', async () => {
    const prevKey = env.RESEND_API_KEY;
    const prevFrom = env.EMAIL_FROM;
    env.RESEND_API_KEY = 're_test_key_123';
    env.EMAIL_FROM = 'Healthy DORA <onboarding@resend.dev>';

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);

    try {
      await sendOtpEmail('user@example.com', 'Sumit', '654321');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('https://api.resend.com/emails');
      expect(init.method).toBe('POST');
      expect(init.headers.Authorization).toBe('Bearer re_test_key_123');
      const body = JSON.parse(init.body);
      expect(body.to).toEqual(['user@example.com']);
      expect(body.subject).toContain('654321');
    } finally {
      env.RESEND_API_KEY = prevKey;
      env.EMAIL_FROM = prevFrom;
    }
  });

  it('verifyOtp rejects invalid OTP and verifies valid OTP with session cookie', async () => {
    const otp = '482910';
    const userDoc: any = {
      id: '507f1f77bcf86cd799439011',
      name: 'Test Customer',
      email: 'cust@example.com',
      role: 'customer',
      isVerified: false,
      otpHash: hashOtp(otp),
      otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
      otpAttempts: 0,
      save: vi.fn().mockResolvedValue(undefined),
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(userDoc),
    } as any);

    const bad = await request(app).post('/api/auth/verify-otp').send({ email: 'cust@example.com', otp: '000000' });
    expect(bad.status).toBe(400);
    expect(userDoc.otpAttempts).toBe(1);

    const good = await request(app).post('/api/auth/verify-otp').send({ email: 'cust@example.com', otp });
    expect(good.status).toBe(200);
    expect(good.body.user.isVerified).toBe(true);
    expect(good.headers['set-cookie']).toBeDefined();
  });

  it('verifyOtp rejects expired OTP and locks after 5 failed attempts', async () => {
    const expiredDoc: any = {
      email: 'cust@example.com',
      otpHash: hashOtp('123456'),
      otpExpiresAt: new Date(Date.now() - 1000),
      otpAttempts: 0,
      save: vi.fn(),
    };
    vi.spyOn(User, 'findOne').mockReturnValueOnce({
      select: vi.fn().mockResolvedValue(expiredDoc),
    } as any);
    const expRes = await request(app).post('/api/auth/verify-otp').send({ email: 'cust@example.com', otp: '123456' });
    expect(expRes.status).toBe(400);
    expect(expRes.body.message).toContain('expired');

    const lockedDoc: any = {
      email: 'cust@example.com',
      otpHash: hashOtp('123456'),
      otpExpiresAt: new Date(Date.now() + 60000),
      otpAttempts: 5,
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(User, 'findOne').mockReturnValueOnce({
      select: vi.fn().mockResolvedValue(lockedDoc),
    } as any);
    const lockRes = await request(app).post('/api/auth/verify-otp').send({ email: 'cust@example.com', otp: '123456' });
    expect(lockRes.status).toBe(429);
    expect(lockedDoc.otpHash).toBeUndefined();
  });

  it('login returns requiresOtp with masked email for unverified users and logs in verified users', async () => {
    const hash = await bcrypt.hash('Password@1234', 10);
    const unverifiedDoc: any = {
      id: '507f1f77bcf86cd799439012',
      name: 'Owner',
      email: 'owner@example.com',
      passwordHash: hash,
      role: 'admin',
      isVerified: false,
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(User, 'findOne').mockReturnValueOnce({
      select: vi.fn().mockResolvedValue(unverifiedDoc),
    } as any);

    const otpRes = await request(app).post('/api/auth/login').send({ email: 'owner@example.com', password: 'Password@1234' });
    expect(otpRes.status).toBe(200);
    expect(otpRes.body.requiresOtp).toBe(true);
    expect(otpRes.body.maskedTarget).toBe('ow***@example.com');

    const verifiedDoc: any = {
      ...unverifiedDoc,
      isVerified: true,
    };
    vi.spyOn(User, 'findOne').mockReturnValueOnce({
      select: vi.fn().mockResolvedValue(verifiedDoc),
    } as any);
    const loginRes = await request(app).post('/api/auth/login').send({ email: 'owner@example.com', password: 'Password@1234' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.role).toBe('admin');
    expect(loginRes.headers['set-cookie']).toBeDefined();
  });
});
