import { Document, Schema, Types, model } from 'mongoose';

export interface ICartItem {
  product: Types.ObjectId;
  quantity: number;
}

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: 'customer' | 'admin';
  isVerified: boolean;
  otpHash?: string;
  otpExpiresAt?: Date;
  otpResendAfter?: Date;
  otpAttempts?: number;
  cart: ICartItem[];
  createdAt?: Date;
  updatedAt?: Date;
}

const cartItemSchema = new Schema<ICartItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, max: 50 },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    isVerified: { type: Boolean, default: true },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    otpResendAfter: { type: Date, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    cart: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

export const User = model<IUser>('User', userSchema);
