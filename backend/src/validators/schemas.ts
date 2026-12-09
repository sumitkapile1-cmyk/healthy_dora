import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number').optional(),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
});

export const resendOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const productSchema = z.object({
  name: z.string().trim().min(2),
  sku: z.string().trim().optional(),
  category: z.string().min(1),
  description: z.string().optional(),
  ingredients: z.string().optional(),
  packSize: z.string().optional(),
  price: z.number().min(0).optional(),
  salePrice: z.number().min(0).optional(),
  stockQuantity: z.number().int().min(0).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  mainImage: z.string().optional(),
  gallery: z.array(z.string()).optional(),
  storageInstructions: z.string().optional(),
  allergenInfo: z.string().optional(),
  nutritionInfo: z.string().optional(),
  badges: z.array(z.string()).optional(),
  isFeatured: z.boolean().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).default('Home'),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  line1: z.string().trim().min(4).max(160),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  isDefault: z.boolean().optional(),
});

export const createOrderSchema = z.object({
  addressId: z.string().optional(),
  shippingAddress: addressSchema.optional(),
  couponCode: z.string().trim().toUpperCase().optional(),
  paymentMethod: z.enum(['cod', 'razorpay']).default('cod'),
  notes: z.string().trim().max(300).optional(),
});

export const enquirySchema = z.object({
  type: z.enum(['contact', 'bulk']).default('contact'),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(20).optional(),
  company: z.string().trim().max(100).optional(),
  productInterest: z.string().trim().max(160).optional(),
  quantityKg: z.coerce.number().min(0).max(100000).optional(),
  message: z.string().trim().min(5).max(2000),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(24),
  description: z.string().trim().max(160).optional(),
  type: z.enum(['percent', 'flat']),
  value: z.number().min(1),
  minOrderAmount: z.number().min(0).default(0),
  maxDiscount: z.number().min(0).optional(),
  active: z.boolean().default(true),
  usageLimit: z.number().int().min(1).optional(),
});
