import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const requireAuth = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const token = req.cookies?.token;
  if (!token) throw new AppError(401, 'Please log in');
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
  } catch {
    throw new AppError(401, 'Session expired, please log in again');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, 'Account not found');
  req.user = user;
  next();
});

export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  const ownerEmail = env.OWNER_ADMIN_EMAIL.trim().toLowerCase();
  const userEmail = (req.user?.email || '').trim().toLowerCase();
  if (
    !req.user ||
    !req.user.isVerified ||
    req.user.role !== 'admin' ||
    !ownerEmail ||
    userEmail !== ownerEmail
  ) {
    return next(new AppError(403, 'Owner admin access required'));
  }
  next();
};
