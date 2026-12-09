import { describe, expect, it } from 'vitest';
import { computePricing, effectivePrice, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from '../src/services/pricing';
import { ICoupon } from '../src/models/Coupon';

describe('Pricing service', () => {
  it('picks salePrice when lower than regular price', () => {
    expect(effectivePrice(349, 299)).toBe(299);
    expect(effectivePrice(349, null)).toBe(349);
  });

  it('adds standard shipping below threshold and free shipping at/above threshold', () => {
    const low = computePricing([{ unitPrice: 300, quantity: 2 }]);
    expect(low.subtotal).toBe(600);
    expect(low.shippingFee).toBe(STANDARD_SHIPPING_FEE);
    expect(low.total).toBe(600 + STANDARD_SHIPPING_FEE);

    const free = computePricing([{ unitPrice: 500, quantity: 2 }]);
    expect(free.subtotal).toBe(1000);
    expect(free.subtotal).toBeGreaterThanOrEqual(FREE_SHIPPING_THRESHOLD);
    expect(free.shippingFee).toBe(0);
    expect(free.total).toBe(1000);
  });

  it('applies percentage coupon with cap', () => {
    const coupon = {
      code: 'DORA10',
      type: 'percent',
      value: 10,
      minOrderAmount: 499,
      maxDiscount: 150,
      active: true,
      usedCount: 0,
    } as unknown as ICoupon;

    const summary = computePricing([{ unitPrice: 1000, quantity: 2 }], coupon);
    expect(summary.discount).toBe(150);
    expect(summary.total).toBe(1850);
  });
});
