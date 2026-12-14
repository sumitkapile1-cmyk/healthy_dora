// One-time: creates or promotes the first admin from ADMIN_* values in backend/.env. No password is hardcoded.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../models/User';

async function main() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL) {
    throw new Error('Set ADMIN_NAME and ADMIN_EMAIL in backend/.env');
  }

  await connectDB();

  if (await User.exists({ role: 'admin' })) {
    console.log('An admin already exists. Nothing to do.');
    await mongoose.disconnect();
    return;
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    if (!existing.isVerified) {
      throw new Error('Existing owner account is not OTP-verified yet. Verify OTP first before promoting to admin.');
    }
    existing.role = 'admin';
    await existing.save();
    console.log(`Promoted verified owner account (${email}) to role="admin".`);
  } else {
    if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
      throw new Error('Set ADMIN_PASSWORD (at least 12 characters) in backend/.env to create a new admin.');
    }
    await User.create({
      name: ADMIN_NAME,
      email,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      role: 'admin',
      isVerified: true,
    });
    console.log(`Admin (${email}) created and verified. Now delete ADMIN_PASSWORD from backend/.env.`);
  }

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
