import request from 'supertest';
import { describe, expect, it } from 'vitest';

process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dora_naturals_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-string-at-least-32-characters-long';

import { app } from '../src/app';

describe('API smoke checks', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/unknown returns 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Route not found');
  });

  it('GET /api/cart without cookie returns 401', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
  });
});
