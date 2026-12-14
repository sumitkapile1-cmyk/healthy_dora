// One-time: creates the first admin from ADMIN_* values in backend/.env. No password is hardcoded.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../models/User';

async function main() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD in backend/.env');
  if (ADMIN_PASSWORD.length < 12) throw new Error('Use an admin password of at least 12 characters');
  await connectDB();
  if (await User.exists({ role: 'admin' })) {
    console.log('An admin already exists. Nothing to do.');
  } else {
    const email = ADMIN_EMAIL.toLowerCase();
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await User.findOneAndUpdate(
      { email },
      { name: ADMIN_NAME, email, passwordHash, role: 'admin', isVerified: true },
      { upsert: true, new: true }
    );
    console.log('Admin created and verified. Now delete ADMIN_PASSWORD from backend/.env.');
  }
  await mongoose.disconnect();
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});