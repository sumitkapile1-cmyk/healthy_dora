import { ICoupon } from '../models/Coupon';
import { AppError } from '../utils/AppError';

export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 69;

export interface PricedLineInput {
  unitPrice: number;
  quantity: number;
}

export interface PricingSummary {
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  couponCode?: string;
}

export function effectivePrice(price: number, salePrice?: number | null): number {
  if (salePrice != null && salePrice > 0 && salePrice < price) return salePrice;
  return price;
}

export function computePricing(lines: PricedLineInput[], coupon?: ICoupon | null): PricingSummary {
  const subtotal = lines.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  let discount = 0;
  let couponCode: string | undefined;

  if (coupon) {
    if (!coupon.active) throw new AppError(400, 'Coupon is inactive');
    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      throw new AppError(400, 'Coupon has expired');
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new AppError(400, 'Coupon usage limit reached');
    }
    if (subtotal < coupon.minOrderAmount) {
      throw new AppError(400, `Minimum order of ₹${coupon.minOrderAmount} required for ${coupon.code}`);
    }

    if (coupon.type === 'percent') {
      discount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = coupon.value;
    }
    discount = Math.min(discount, subtotal);
    couponCode = coupon.code;
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shippingFee = afterDiscount === 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = afterDiscount + shippingFee;

  return { subtotal, discount, shippingFee, total, couponCode };
}
