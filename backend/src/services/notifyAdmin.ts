import mongoose from 'mongoose';
import { AdminNotification, AdminNotificationType } from '../models/AdminNotification';

export async function pushAdminNotification(input: {
  type: AdminNotificationType;
  title: string;
  message: string;
  refId?: string;
  link?: string;
  meta?: Record<string, unknown>;
}) {
  if (mongoose.connection.readyState !== 1) return;
  try {
    await AdminNotification.create(input);
  } catch (err) {
    // Notification logging must never block customer checkout/registration
    if (process.env.NODE_ENV !== 'test') {
      console.error('[ADMIN_NOTIFY_ERROR]', err instanceof Error ? err.message : err);
    }
  }
}
