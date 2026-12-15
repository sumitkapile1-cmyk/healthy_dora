import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { CookieOptions, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { IUser, User } from '../models/User';
import { sendOtpEmail } from '../services/email';
import { pushAdminNotification } from '../services/notifyAdmin';
import { AppError } from '../utils/AppError';
import { loginSchema, registerSchema, resendOtpSchema, verifyOtpSchema } from '../validators/schemas';

const isProd = env.NODE_ENV === 'production';
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const publicUser = (u: IUser) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  isVerified: u.isVerified,
});

function setSession(res: Response, user: IUser) {
  const token = jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
  res.cookie('token', token, cookieOptions);
}

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(`${otp}:${env.JWT_SECRET}`).digest('hex');
}

function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function maskContact(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const shown = local.slice(0, Math.min(2, local.length));
  return `${shown}***@${domain}`;
}

async function issueOtpForUser(user: IUser) {
  const otp = generateOtp();
  user.otpHash = hashOtp(otp);
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.otpResendAfter = new Date(Date.now() + 30 * 1000);
  user.otpAttempts = 0;
  await user.save();

  if (env.NODE_ENV !== 'production') {
    console.log(`[DORA OTP] ${user.email}: ${otp}`);
  }
  try {
    await sendOtpEmail(user.email, user.name, otp);
  } catch (err) {
    user.otpResendAfter = undefined;
    await user.save().catch(() => undefined);
    throw err;
  }
  return otp;
}

export async function register(req: Request, res: Response) {
  const data = registerSchema.parse(req.body);
  const existing = await User.findOne({ email: data.email });

  if (existing && existing.isVerified) {
    throw new AppError(409, 'Email already registered');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = existing
    ? Object.assign(existing, {
        name: data.name,
        phone: data.phone,
        passwordHash,
        isVerified: false,
      })
    : new User({
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        role: 'customer',
        isVerified: false,
      });

  const otp = await issueOtpForUser(user);

  res.status(201).json({
    requiresOtp: true,
    email: user.email,
    maskedTarget: maskContact(user.email),
    resendInSeconds: 30,
    ...(env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
  });
}

export async function verifyOtp(req: Request, res: Response) {
  const data = verifyOtpSchema.parse(req.body);
  const user = await User.findOne({ email: data.email }).select('+otpHash +otpExpiresAt +otpAttempts');
  if (!user || !user.otpHash || !user.otpExpiresAt) {
    throw new AppError(400, 'Invalid OTP. Please try again.');
  }
  if (user.otpExpiresAt.getTime() < Date.now()) {
    throw new AppError(400, 'OTP expired. Please request a new code.');
  }
  if ((user.otpAttempts ?? 0) >= 5) {
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    await user.save();
    throw new AppError(429, 'Too many invalid OTP attempts. Please request a new code.');
  }
  const incomingHash = hashOtp(data.otp);
  const a = Buffer.from(incomingHash);
  const b = Buffer.from(user.otpHash);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    user.otpAttempts = (user.otpAttempts ?? 0) + 1;
    await user.save();
    throw new AppError(400, 'Invalid OTP. Please try again.');
  }

  user.isVerified = true;
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpResendAfter = undefined;
  user.otpAttempts = 0;
  await user.save();

  if (user.role === 'customer') {
    await pushAdminNotification({
      type: 'new_customer',
      title: 'New Customer Verified',
      message: `${user.name} (${user.email}) verified their account.`,
      refId: user.id,
      link: '/admin/customers',
    });
  }

  setSession(res, user);
  res.json({ user: publicUser(user) });
}

export async function resendOtp(req: Request, res: Response) {
  const data = resendOtpSchema.parse(req.body);
  const user = await User.findOne({ email: data.email }).select('+otpResendAfter');
  if (!user) throw new AppError(404, 'Account not found');
  if (user.isVerified) throw new AppError(400, 'Account is already verified');

  if (user.otpResendAfter && user.otpResendAfter.getTime() > Date.now()) {
    const wait = Math.ceil((user.otpResendAfter.getTime() - Date.now()) / 1000);
    throw new AppError(429, `Please wait ${wait} seconds before requesting another OTP`);
  }

  const otp = await issueOtpForUser(user);
  res.json({
    message: 'OTP sent successfully',
    maskedTarget: maskContact(user.email),
    resendInSeconds: 30,
    ...(env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
  });
}

export async function login(req: Request, res: Response) {
  const data = loginSchema.parse(req.body);
  const user = await User.findOne({ email: data.email }).select('+passwordHash');
  const ok = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
  if (!user || !ok) throw new AppError(401, 'Invalid email or password');

  if (!user.isVerified) {
    const otp = await issueOtpForUser(user);
    return res.status(200).json({
      requiresOtp: true,
      email: user.email,
      maskedTarget: maskContact(user.email),
      resendInSeconds: 30,
      ...(env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    });
  }

  setSession(res, user);
  res.json({ user: publicUser(user) });
}

export function logout(_req: Request, res: Response) {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Logged out' });
}

export function me(req: Request, res: Response) {
  res.json({ user: publicUser(req.user!) });
}
