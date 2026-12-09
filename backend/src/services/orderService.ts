import { Types } from 'mongoose';
import { Address } from '../models/Address';
import { Coupon } from '../models/Coupon';
import { IOrderItem, IShippingSnapshot, Order, PaymentMethod } from '../models/Order';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { computePricing, effectivePrice } from './pricing';

interface OrderInput {
  userId: string;
  addressId?: string;
  shippingAddress?: IShippingSnapshot;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DORA-${datePart}-${rand}`;
}

export async function resolveCartAndPricing(userId: string, couponCode?: string) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, 'Account not found');
  if (!user.cart.length) throw new AppError(400, 'Your cart is empty');

  const productIds = user.cart.map((c) => c.product);
  const products = await Product.find({ _id: { $in: productIds }, status: 'published' });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const items: IOrderItem[] = [];
  for (const entry of user.cart) {
    const product = productMap.get(String(entry.product));
    if (!product) throw new AppError(400, 'One or more products in your cart are no longer available');
    if (product.stockQuantity < entry.quantity) {
      throw new AppError(400, `Only ${product.stockQuantity} left in stock for ${product.name}`);
    }
    const unitPrice = effectivePrice(product.price, product.salePrice);
    items.push({
      product: product._id as Types.ObjectId,
      name: product.name,
      slug: product.slug,
      packSize: product.packSize || 'Standard Pack',
      image: product.mainImage,
      quantity: entry.quantity,
      unitPrice,
      lineTotal: unitPrice * entry.quantity,
    });
  }

  let coupon = null;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase() });
    if (!coupon) throw new AppError(400, 'Invalid coupon code');
  }

  const pricing = computePricing(items, coupon);
  return { user, items, pricing, coupon };
}

export async function createOrderForUser(input: OrderInput) {
  const { user, items, pricing, coupon } = await resolveCartAndPricing(input.userId, input.couponCode);

  let shippingSnapshot: IShippingSnapshot | undefined = input.shippingAddress;
  if (!shippingSnapshot && input.addressId) {
    const addr = await Address.findOne({ _id: input.addressId, user: user._id });
    if (!addr) throw new AppError(404, 'Selected address not found');
    shippingSnapshot = {
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    };
  }
  if (!shippingSnapshot) {
    throw new AppError(400, 'Please provide a shipping address');
  }

  // Atomically decrement stock for each item
  const decremented: { id: Types.ObjectId; qty: number }[] = [];
  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stockQuantity: { $gte: item.quantity }, status: 'published' },
        { $inc: { stockQuantity: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(409, `${item.name} went out of stock`);
      }
      decremented.push({ id: item.product, qty: item.quantity });
    }
  } catch (err) {
    // Rollback any decremented stock
    for (const d of decremented) {
      await Product.updateOne({ _id: d.id }, { $inc: { stockQuantity: d.qty } });
    }
    throw err;
  }

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    user: user._id,
    items,
    shippingAddress: shippingSnapshot,
    subtotal: pricing.subtotal,
    discount: pricing.discount,
    shippingFee: pricing.shippingFee,
    total: pricing.total,
    couponCode: pricing.couponCode,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'pending',
    status: input.paymentMethod === 'cod' ? 'confirmed' : 'pending',
    notes: input.notes,
  });

  if (coupon) {
    await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: 1 } });
  }

  user.cart = [];
  await user.save();

  return order;
}
