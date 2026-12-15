import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dora_naturals_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-string-at-least-32-characters-long';
process.env.OWNER_ADMIN_EMAIL = 'sumitkapile1@gmail.com';

import { app } from '../src/app';
import { env } from '../src/config/env';
import { Coupon } from '../src/models/Coupon';
import { User } from '../src/models/User';

function cookieFor(role: 'customer' | 'admin') {
  const token = jwt.sign({ role }, env.JWT_SECRET, { subject: '507f1f77bcf86cd799439011', expiresIn: '1h' });
  return `token=${token}`;
}

describe('Strict Owner-Only Admin Authorization (Step 13)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('denies unauthenticated users with 401', async () => {
    const res = await request(app).get('/api/admin/stats');
    expect(res.status).toBe(401);
  });

  it('grants access to verified owner email with admin role', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439011',
      email: 'sumitkapile1@gmail.com',
      role: 'admin',
      isVerified: true,
    } as any);
    vi.spyOn(Coupon, 'find').mockReturnValue({
      sort: vi.fn().mockResolvedValue([]),
    } as any);

    const res = await request(app).get('/api/admin/coupons').set('Cookie', cookieFor('admin'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ coupons: [] });
  });

  it('denies owner email when role is customer (403)', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439011',
      email: 'sumitkapile1@gmail.com',
      role: 'customer',
      isVerified: true,
    } as any);

    const res = await request(app).get('/api/admin/stats').set('Cookie', cookieFor('admin'));
    expect(res.status).toBe(403);
  });

  it('denies different email even if role is admin (403)', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439099',
      email: 'other-admin@example.com',
      role: 'admin',
      isVerified: true,
    } as any);

    const res = await request(app).get('/api/admin/stats').set('Cookie', cookieFor('admin'));
    expect(res.status).toBe(403);
  });

  it('denies unverified owner account (403)', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439011',
      email: 'sumitkapile1@gmail.com',
      role: 'admin',
      isVerified: false,
    } as any);

    const res = await request(app).get('/api/admin/stats').set('Cookie', cookieFor('admin'));
    expect(res.status).toBe(403);
  });

  it('blocks normal customer role from all /api/admin/* endpoints with 403', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439011',
      email: 'customer@example.com',
      role: 'customer',
      isVerified: true,
    } as any);

    const cookie = cookieFor('customer');
    const [stats, orders, customers, createProd] = await Promise.all([
      request(app).get('/api/admin/stats').set('Cookie', cookie),
      request(app).get('/api/admin/orders').set('Cookie', cookie),
      request(app).get('/api/admin/customers').set('Cookie', cookie),
      request(app).post('/api/admin/products').set('Cookie', cookie).send({ name: 'Test' }),
    ]);

    expect(stats.status).toBe(403);
    expect(orders.status).toBe(403);
    expect(customers.status).toBe(403);
    expect(createProd.status).toBe(403);
  });
});
