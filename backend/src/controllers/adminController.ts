import { Request, Response } from 'express';
import { Coupon } from '../models/Coupon';
import { Enquiry } from '../models/Enquiry';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { couponSchema } from '../validators/schemas';

export async function getDashboardStats(_req: Request, res: Response) {
  const [totalProducts, publishedProducts, totalOrders, pendingOrders, totalEnquiries, newEnquiries, totalUsers, revenueAgg, recentOrders] =
    await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: 'published' }),
      Order.countDocuments(),
      Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'packed'] } }),
      Enquiry.countDocuments(),
      Enquiry.countDocuments({ status: 'new' }),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
      ]),
      Order.find().populate('user', 'name email').sort('-createdAt').limit(5),
    ]);

  res.json({
    stats: {
      totalProducts,
      publishedProducts,
      totalOrders,
      pendingOrders,
      totalEnquiries,
      newEnquiries,
      totalUsers,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    },
    recentOrders,
  });
}

export async function listOrders(req: Request, res: Response) {
  const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : undefined;
  const filter = status ? { status } : {};
  const orders = await Order.find(filter).populate('user', 'name email phone').sort('-createdAt').limit(100);
  res.json({ orders });
}

export async function updateOrderStatus(req: Request, res: Response) {
  const { status, paymentStatus } = req.body as { status?: string; paymentStatus?: string };
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');
  if (status) order.status = status as typeof order.status;
  if (paymentStatus) order.paymentStatus = paymentStatus as typeof order.paymentStatus;
  await order.save();
  res.json({ order });
}

export async function listEnquiries(req: Request, res: Response) {
  const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : undefined;
  const filter = status ? { status } : {};
  const enquiries = await Enquiry.find(filter).sort('-createdAt').limit(100);
  res.json({ enquiries });
}

export async function updateEnquiryStatus(req: Request, res: Response) {
  const { status, adminNote } = req.body as { status?: string; adminNote?: string };
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) throw new AppError(404, 'Enquiry not found');
  if (status) enquiry.status = status as typeof enquiry.status;
  if (adminNote !== undefined) enquiry.adminNote = adminNote;
  await enquiry.save();
  res.json({ enquiry });
}

export async function listCoupons(_req: Request, res: Response) {
  const coupons = await Coupon.find().sort('-createdAt');
  res.json({ coupons });
}

export async function createCoupon(req: Request, res: Response) {
  const data = couponSchema.parse(req.body);
  const coupon = await Coupon.create(data);
  res.status(201).json({ coupon });
}

export async function toggleCoupon(req: Request, res: Response) {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new AppError(404, 'Coupon not found');
  coupon.active = !coupon.active;
  await coupon.save();
  res.json({ coupon });
}
