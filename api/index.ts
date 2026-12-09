import type { IncomingMessage, ServerResponse } from 'node:http';
import { app } from '../backend/src/app';
import { connectDB } from '../backend/src/config/db';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await connectDB();
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
