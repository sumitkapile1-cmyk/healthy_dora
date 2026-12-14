import mongoose from 'mongoose';
import { env } from './env';

let connPromise: Promise<typeof mongoose> | null = null;

export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }
  if (!connPromise) {
    mongoose.set('strictQuery', true);
    connPromise = mongoose.connect(env.MONGODB_URI).catch((err) => {
      connPromise = null;
      throw err;
    });
  }
  await connPromise;
}
