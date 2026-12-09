import mongoose from 'mongoose';
import { env } from './env';

let connPromise: Promise<typeof mongoose> | null = null;

export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  if (!connPromise) {
    mongoose.set('strictQuery', true);
    connPromise = mongoose.connect(env.MONGODB_URI);
  }
  await connPromise;
}
