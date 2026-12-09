import { Document, Schema, model } from 'mongoose';

export interface ICoupon extends Document {
  code: string;
  description?: string;
  type: 'percent' | 'flat';
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  active: boolean;
  expiresAt?: Date;
  usageLimit?: number;
  usedCount: number;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: String,
    type: { type: String, enum: ['percent', 'flat'], required: true },
    value: { type: Number, required: true, min: 1 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    active: { type: Boolean, default: true },
    expiresAt: Date,
    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const Coupon = model<ICoupon>('Coupon', couponSchema);
