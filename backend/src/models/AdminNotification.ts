import { Document, Schema, model } from 'mongoose';

export type AdminNotificationType =
  | 'new_order'
  | 'payment_success'
  | 'payment_failed'
  | 'order_cancelled'
  | 'new_customer'
  | 'low_stock'
  | 'out_of_stock'
  | 'new_enquiry';

export interface IAdminNotification extends Document {
  type: AdminNotificationType;
  title: string;
  message: string;
  refId?: string;
  link?: string;
  meta?: Record<string, unknown>;
  isRead: boolean;
  createdAt: Date;
}

const adminNotificationSchema = new Schema<IAdminNotification>(
  {
    type: {
      type: String,
      enum: [
        'new_order',
        'payment_success',
        'payment_failed',
        'order_cancelled',
        'new_customer',
        'low_stock',
        'out_of_stock',
        'new_enquiry',
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    refId: { type: String, index: true },
    link: String,
    meta: { type: Schema.Types.Mixed },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

adminNotificationSchema.index({ createdAt: -1 });

export const AdminNotification = model<IAdminNotification>('AdminNotification', adminNotificationSchema);
