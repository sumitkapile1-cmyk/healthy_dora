import { Request, Response } from 'express';
import { Order } from '../models/Order';
import {
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from '../services/payment';
import { pushAdminNotification } from '../services/notifyAdmin';
import { AppError } from '../utils/AppError';
import { verifyPaymentSchema } from '../validators/schemas';

export function getPaymentConfig(_req: Request, res: Response) {
  res.json({ razorpayEnabled: isRazorpayConfigured(), codEnabled: true });
}

export async function createPaymentOrder(req: Request, res: Response) {
  const order = await Order.findOne({ _id: req.body.orderId, user: req.user!.id });
  if (!order) throw new AppError(404, 'Order not found');
  if (order.paymentStatus === 'paid') throw new AppError(400, 'Order is already paid');

  const gatewayOrder = await createRazorpayOrder(order.total, order.orderNumber);
  order.razorpayOrderId = gatewayOrder.razorpayOrderId;
  await order.save();

  res.json(gatewayOrder);
}

export async function verifyPayment(req: Request, res: Response) {
  const data = verifyPaymentSchema.parse(req.body);
  const order = await Order.findOne({ _id: data.orderId, user: req.user!.id });
  if (!order) throw new AppError(404, 'Order not found');
  if (order.paymentStatus === 'paid') {
    return res.json({ order });
  }

  const valid = verifyRazorpaySignature(data.razorpayOrderId, data.razorpayPaymentId, data.razorpaySignature);
  if (!valid) {
    order.paymentStatus = 'failed';
    await order.save();
    await pushAdminNotification({
      type: 'payment_failed',
      title: 'Payment Verification Failed',
      message: `Order #${order.orderNumber} payment verification failed.`,
      refId: order.id,
      link: '/admin/payments',
    });
    throw new AppError(400, 'Payment signature verification failed');
  }

  order.paymentStatus = 'paid';
  order.razorpayOrderId = data.razorpayOrderId;
  order.razorpayPaymentId = data.razorpayPaymentId;
  order.statusHistory = order.statusHistory || [];
  order.statusHistory.push({
    status: order.status === 'pending' ? 'confirmed' : order.status,
    at: new Date(),
    note: `Online payment verified (Razorpay: ${data.razorpayPaymentId})`,
  });
  if (order.status === 'pending') order.status = 'confirmed';
  await order.save();

  await pushAdminNotification({
    type: 'payment_success',
    title: 'Payment Received',
    message: `₹${order.total} paid for Order #${order.orderNumber} via Razorpay.`,
    refId: order.id,
    link: '/admin/orders',
  });

  res.json({ order });
}

export async function handleWebhook(req: Request, res: Response) {
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = (req as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(req.body || {});
  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    throw new AppError(400, 'Invalid webhook signature');
  }

  const event = req.body?.event as string | undefined;
  const paymentEntity = req.body?.payload?.payment?.entity;
  const rzpOrderId = paymentEntity?.order_id as string | undefined;
  const rzpPaymentId = paymentEntity?.id as string | undefined;

  if (rzpOrderId && (event === 'payment.captured' || event === 'order.paid')) {
    const order = await Order.findOne({ razorpayOrderId: rzpOrderId });
    if (order && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      order.razorpayPaymentId = rzpPaymentId || order.razorpayPaymentId;
      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({
        status: order.status === 'pending' ? 'confirmed' : order.status,
        at: new Date(),
        note: `Online payment captured via Razorpay webhook${order.razorpayPaymentId ? ` (${order.razorpayPaymentId})` : ''}`,
      });
      if (order.status === 'pending') order.status = 'confirmed';
      await order.save();
      await pushAdminNotification({
        type: 'payment_success',
        title: 'Payment Received',
        message: `₹${order.total} paid for Order #${order.orderNumber} via Razorpay.`,
        refId: order.id,
        link: '/admin/orders',
      });
    }
  } else if (rzpOrderId && event === 'payment.failed') {
    const order = await Order.findOne({ razorpayOrderId: rzpOrderId });
    if (order && order.paymentStatus === 'pending') {
      order.paymentStatus = 'failed';
      await order.save();
    }
  }

  res.json({ received: true });
}
