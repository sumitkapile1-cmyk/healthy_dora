import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dora_naturals_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-string-at-least-32-characters-long';

import { app } from '../src/app';
import { env } from '../src/config/env';
import { Coupon } from '../src/models/Coupon';
import { User } from '../src/models/User';

function cookieFor(role: 'customer' | 'admin') {
  const token = jwt.sign({ role }, env.JWT_SECRET, { subject: '507f1f77bcf86cd799439011', expiresIn: '1h' });
  return `token=${token}`;
}

describe('Admin API authorization checks', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('blocks unauthenticated requests to /api/admin/* with 401', async () => {
    const res = await request(app).get('/api/admin/stats');
    expect(res.status).toBe(401);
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

  it('allows verified admin role to access /api/admin/* endpoints', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439012',
      email: 'sumitkapile1@gmail.com',
      role: 'admin',
      isVerified: true,
    } as any);
    vi.spyOn(Coupon, 'find').mockReturnValue({
      sort: vi.fn().mockResolvedValue([]),
    } as any);

    const cookie = cookieFor('admin');
    const res = await request(app).get('/api/admin/coupons').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ coupons: [] });
  });
});
