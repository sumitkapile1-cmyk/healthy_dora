import { Request, Response } from 'express';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { createOrderForUser, resolveCartAndPricing } from '../services/orderService';
import { pushAdminNotification } from '../services/notifyAdmin';
import { AppError } from '../utils/AppError';
import { createOrderSchema } from '../validators/schemas';

export async function previewOrder(req: Request, res: Response) {
  const couponCode = typeof req.query.coupon === 'string' ? req.query.coupon : undefined;
  const { items, pricing } = await resolveCartAndPricing(req.user!.id, couponCode || undefined);
  res.json({ items, pricing });
}

export async function createOrder(req: Request, res: Response) {
  const data = createOrderSchema.parse(req.body);
  const order = await createOrderForUser({
    userId: req.user!.id,
    addressId: data.addressId,
    shippingAddress: data.shippingAddress,
    couponCode: data.couponCode,
    paymentMethod: data.paymentMethod,
    notes: data.notes,
  });
  res.status(201).json({ order });
}

export async function listMyOrders(req: Request, res: Response) {
  const orders = await Order.find({ user: req.user!.id }).sort('-createdAt');
  res.json({ orders });
}

export async function getMyOrder(req: Request, res: Response) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user!.id });
  if (!order) throw new AppError(404, 'Order not found');
  res.json({ order });
}

export async function cancelMyOrder(req: Request, res: Response) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user!.id });
  if (!order) throw new AppError(404, 'Order not found');
  if (!['pending', 'confirmed'].includes(order.status)) {
    throw new AppError(400, 'Order can no longer be cancelled');
  }

  order.status = 'cancelled';
  if (order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
  }
  await order.save();

  for (const item of order.items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stockQuantity: item.quantity } });
  }

  await pushAdminNotification({
    type: 'order_cancelled',
    title: 'Order Cancelled',
    message: `Order #${order.orderNumber} (₹${order.total}) was cancelled by customer.`,
    refId: order.id,
    link: '/admin/orders',
  });

  res.json({ order });
}
