import type { IncomingMessage, ServerResponse } from 'node:http';
import { app } from '../backend/src/app';
import { connectDB } from '../backend/src/config/db';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const url = req.url || '';
  if (!url.startsWith('/api/health') && !url.startsWith('/api/payments/config')) {
    try {
      await connectDB();
    } catch (err) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          message: err instanceof Error ? err.message : 'Database connection failed',
        })
      );
      return;
    }
  }
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
