import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { env } from '../config/env';

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ message: 'Route not found' });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: 'Invalid input', errors: err.flatten().fieldErrors });
  }
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message });
  }
  const e = err as { code?: number; name?: string; message?: string };
  if (e?.code === 11000) return res.status(409).json({ message: 'Duplicate value (already exists)' });
  if (e?.name === 'ValidationError') return res.status(400).json({ message: e.message });
  console.error(err);
  res.status(500).json({ message: env.NODE_ENV === 'production' ? 'Server error' : String(e?.message) });
}