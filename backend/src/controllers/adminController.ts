import { Request, Response } from 'express';
import { Coupon } from '../models/Coupon';
import { Enquiry } from '../models/Enquiry';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { couponSchema } from '../validators/schemas';

export async function getDashboardStats(_req: Request, res: Response) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalProducts,
    publishedProducts,
    lowStockProducts,
    outOfStockCount,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
    totalEnquiries,
    newEnquiries,
    totalUsers,
    revenueAgg,
    todayAgg,
    monthAgg,
    recentOrders,
    categorySales,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: 'published' }),
    Product.find({ stockQuantity: { $gt: 0, $lte: 10 }, status: { $ne: 'archived' } })
      .select('name slug stockQuantity packSize')
      .sort('stockQuantity')
      .limit(10),
    Product.countDocuments({ stockQuantity: { $lte: 0 }, status: { $ne: 'archived' } }),
    Order.countDocuments(),
    Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'packed', 'shipped'] } }),
    Order.countDocuments({ status: 'delivered' }),
    Order.countDocuments({ status: 'cancelled' }),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
    User.countDocuments({ role: 'customer' }),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfToday } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, revenue: { $sum: '$total' } } },
    ]),
    Order.find().populate('user', 'name email phone').sort('-createdAt').limit(8),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'prod',
        },
      },
      { $unwind: { path: '$prod', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'prod.category',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$cat.name', 'Other'] },
          revenue: { $sum: '$items.lineTotal' },
          units: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
  ]);

  res.json({
    stats: {
      totalProducts,
      publishedProducts,
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalEnquiries,
      newEnquiries,
      totalUsers,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      todayRevenue: todayAgg[0]?.revenue || 0,
      todayOrders: todayAgg[0]?.count || 0,
      monthlyRevenue: monthAgg[0]?.revenue || 0,
    },
    lowStockProducts,
    categorySales,
    recentOrders,
  });
}

export async function listOrders(req: Request, res: Response) {
  const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const filter: Record<string, unknown> = status ? { status } : {};
  if (search) {
    filter.$or = [
      { orderNumber: { $regex: search, $options: 'i' } },
      { 'shippingAddress.fullName': { $regex: search, $options: 'i' } },
      { 'shippingAddress.phone': { $regex: search, $options: 'i' } },
      { 'shippingAddress.city': { $regex: search, $options: 'i' } },
    ];
  }
  const orders = await Order.find(filter).populate('user', 'name email phone').sort('-createdAt').limit(200);
  res.json({ orders });
}

export async function updateOrderStatus(req: Request, res: Response) {
  const { status, paymentStatus, courierName, trackingNumber, trackingUrl, expectedDeliveryDate, adminNote } =
    req.body as {
      status?: string;
      paymentStatus?: string;
      courierName?: string;
      trackingNumber?: string;
      trackingUrl?: string;
      expectedDeliveryDate?: string;
      adminNote?: string;
    };
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');
  if (status && status !== order.status) {
    order.status = status as typeof order.status;
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({ status, at: new Date(), note: adminNote });
  }
  if (paymentStatus) order.paymentStatus = paymentStatus as typeof order.paymentStatus;
  if (courierName !== undefined) order.courierName = courierName;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (trackingUrl !== undefined) order.trackingUrl = trackingUrl;
  if (expectedDeliveryDate !== undefined) order.expectedDeliveryDate = expectedDeliveryDate;
  if (adminNote !== undefined) order.adminNote = adminNote;
  await order.save();
  res.json({ order });
}

export async function listCustomers(_req: Request, res: Response) {
  const [users, orderAgg] = await Promise.all([
    User.find({ role: 'customer' }).select('name email phone isVerified createdAt').sort('-createdAt').limit(200),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: '$user',
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$total' },
          lastOrderAt: { $max: '$createdAt' },
        },
      },
    ]),
  ]);

  const byUser = new Map(orderAgg.map((o) => [String(o._id), o]));
  const customers = users.map((u) => {
    const agg = byUser.get(String(u._id));
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      isVerified: u.isVerified,
      createdAt: u.createdAt,
      totalOrders: agg?.totalOrders || 0,
      totalSpent: agg?.totalSpent || 0,
      lastOrderAt: agg?.lastOrderAt || null,
    };
  });

  res.json({ customers });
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
