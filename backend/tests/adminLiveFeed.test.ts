import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dora_naturals_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-string-at-least-32-characters-long';

import { app } from '../src/app';
import { env } from '../src/config/env';
import { AdminNotification } from '../src/models/AdminNotification';
import { Order } from '../src/models/Order';
import { Product } from '../src/models/Product';
import { User } from '../src/models/User';

function cookieFor(role: 'customer' | 'admin') {
  const token = jwt.sign({ role }, env.JWT_SECRET, { subject: '507f1f77bcf86cd799439012', expiresIn: '1h' });
  return `token=${token}`;
}

describe('Admin real-time live-feed and inventory', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('blocks customers from /api/admin/live-feed with 403', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439012',
      email: 'cust@example.com',
      role: 'customer',
      isVerified: true,
    } as any);

    const res = await request(app).get('/api/admin/live-feed').set('Cookie', cookieFor('customer'));
    expect(res.status).toBe(403);
  });

  it('returns unread notifications and new order alerts on /api/admin/live-feed for admin', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439012',
      email: 'sumitkapile1@gmail.com',
      role: 'admin',
      isVerified: true,
    } as any);

    const sampleNotif = {
      _id: '607f1f77bcf86cd799439099',
      type: 'new_order',
      title: 'NEW ORDER RECEIVED!',
      message: '#DORA-261214-1001 · Sumit · 2 item(s) · ₹598',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    vi.spyOn(AdminNotification, 'find')
      .mockReturnValueOnce({ sort: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([sampleNotif]) }) } as any)
      .mockReturnValueOnce({ sort: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([sampleNotif]) }) } as any);
    vi.spyOn(AdminNotification, 'countDocuments').mockResolvedValue(1);
    vi.spyOn(Order, 'countDocuments').mockResolvedValueOnce(2).mockResolvedValueOnce(5);

    const res = await request(app)
      .get(`/api/admin/live-feed?since=${encodeURIComponent(new Date(Date.now() - 5000).toISOString())}`)
      .set('Cookie', cookieFor('admin'));

    expect(res.status).toBe(200);
    expect(res.body.unreadCount).toBe(1);
    expect(res.body.pendingOrders).toBe(2);
    expect(res.body.newNotifications).toHaveLength(1);
    expect(res.body.newNotifications[0].title).toBe('NEW ORDER RECEIVED!');
  });

  it('rejects negative stock adjustments atomically', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      id: '507f1f77bcf86cd799439012',
      email: 'sumitkapile1@gmail.com',
      role: 'admin',
      isVerified: true,
    } as any);
    vi.spyOn(Product, 'findById').mockResolvedValue({ _id: 'p1', name: 'Dehydrated Mango', stockQuantity: 2 } as any);
    vi.spyOn(Product, 'findOneAndUpdate').mockResolvedValue(null);

    const res = await request(app)
      .put('/api/admin/products/p1/stock')
      .set('Cookie', cookieFor('admin'))
      .send({ delta: -5 });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('negative');
  });
});
