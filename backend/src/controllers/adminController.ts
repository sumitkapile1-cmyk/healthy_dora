import { Request, Response } from 'express';
import { Address } from '../models/Address';
import { AdminActivityLog } from '../models/AdminActivityLog';
import { AdminNotification } from '../models/AdminNotification';
import { Category } from '../models/Category';
import { Coupon } from '../models/Coupon';
import { Enquiry } from '../models/Enquiry';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { SiteContent } from '../models/SiteContent';
import { User } from '../models/User';
import { sendOrderEmail } from '../services/email';
import { pushAdminNotification } from '../services/notifyAdmin';
import { createRazorpayRefund } from '../services/payment';
import { AppError } from '../utils/AppError';
import { slugify } from '../utils/slugify';
import { couponSchema } from '../validators/schemas';

async function logAdminAction(req: Request, action: string, targetType: string, targetId: string | undefined, summary: string) {
  try {
    await AdminActivityLog.create({
      action,
      adminEmail: req.user?.email || 'owner',
      targetType,
      targetId,
      summary,
    });
  } catch {
    /* ignore log errors */
  }
}

export async function getDashboardStats(_req: Request, res: Response) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const fourteenDaysAgo = new Date(startOfToday.getTime() - 13 * 24 * 60 * 60 * 1000);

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
    activeCustomerIds,
    revenueAgg,
    todayAgg,
    monthAgg,
    yearAgg,
    recentOrders,
    categorySales,
    dailySales,
    topProducts,
    paymentBreakdown,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: 'published' }),
    Product.find({ stockQuantity: { $gt: 0, $lte: 10 }, status: { $ne: 'archived' } })
      .select('name slug stockQuantity packSize mainImage')
      .sort('stockQuantity')
      .limit(12),
    Product.countDocuments({ stockQuantity: { $lte: 0 }, status: { $ne: 'archived' } }),
    Order.countDocuments(),
    Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'] } }),
    Order.countDocuments({ status: 'delivered' }),
    Order.countDocuments({ status: { $in: ['cancelled', 'returned'] } }),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
    User.countDocuments({ role: 'customer' }),
    Order.distinct('user', { status: { $ne: 'cancelled' } }),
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
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfYear } } },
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
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          units: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 6 },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          amount: { $sum: '$total' },
        },
      },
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
      activeCustomers: activeCustomerIds.length,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      todayRevenue: todayAgg[0]?.revenue || 0,
      todayOrders: todayAgg[0]?.count || 0,
      monthlyRevenue: monthAgg[0]?.revenue || 0,
      yearlyRevenue: yearAgg[0]?.revenue || 0,
    },
    lowStockProducts,
    categorySales,
    dailySales,
    topProducts,
    paymentBreakdown,
    recentOrders,
  });
}

export async function getLiveFeed(req: Request, res: Response) {
  const sinceParam = typeof req.query.since === 'string' ? req.query.since : undefined;
  const sinceDate = sinceParam && !Number.isNaN(Date.parse(sinceParam)) ? new Date(sinceParam) : null;

  const [notifications, unreadCount, pendingOrders, totalOrders, newNotifications] = await Promise.all([
    AdminNotification.find().sort('-createdAt').limit(25),
    AdminNotification.countDocuments({ isRead: false }),
    Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'] } }),
    Order.countDocuments(),
    sinceDate
      ? AdminNotification.find({ createdAt: { $gt: sinceDate } }).sort('-createdAt').limit(10)
      : Promise.resolve([]),
  ]);

  res.json({
    notifications,
    unreadCount,
    pendingOrders,
    totalOrders,
    newNotifications,
    serverTime: new Date().toISOString(),
  });
}

export async function markNotificationRead(req: Request, res: Response) {
  const notif = await AdminNotification.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
  if (!notif) throw new AppError(404, 'Notification not found');
  res.json({ notification: notif });
}

export async function markAllNotificationsRead(_req: Request, res: Response) {
  await AdminNotification.updateMany({ isRead: false }, { isRead: true });
  res.json({ ok: true });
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
  const {
    status,
    paymentStatus,
    courierName,
    trackingNumber,
    trackingUrl,
    dispatchDate,
    expectedDeliveryDate,
    postOfficeName,
    parcelWeight,
    postageCost,
    receiptNumber,
    adminNote,
  } = req.body as {
    status?: string;
    paymentStatus?: string;
    courierName?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    dispatchDate?: string;
    expectedDeliveryDate?: string;
    postOfficeName?: string;
    parcelWeight?: string;
    postageCost?: number | string;
    receiptNumber?: string;
    adminNote?: string;
  };
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');

  if (courierName !== undefined) order.courierName = courierName.trim();
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber.trim();
  if (trackingUrl !== undefined) order.trackingUrl = trackingUrl.trim();
  if (dispatchDate !== undefined) order.dispatchDate = dispatchDate.trim();
  if (expectedDeliveryDate !== undefined) order.expectedDeliveryDate = expectedDeliveryDate.trim();
  if (postOfficeName !== undefined) order.postOfficeName = postOfficeName.trim();
  if (parcelWeight !== undefined) order.parcelWeight = parcelWeight.trim();
  if (postageCost !== undefined) {
    const parsed = Number(postageCost);
    order.postageCost = Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
  }
  if (receiptNumber !== undefined) order.receiptNumber = receiptNumber.trim();
  if (adminNote !== undefined) order.adminNote = adminNote;

  // Auto-fill India Post tracking URL when tracking number is added without custom URL
  if (
    order.trackingNumber &&
    !order.trackingUrl &&
    /post|speed/i.test(order.courierName || '')
  ) {
    order.trackingUrl = 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx';
  }

  let nextStatus = status;
  // Auto-move to shipped when tracking number is added to a pre-dispatch order
  if (
    !nextStatus &&
    trackingNumber &&
    trackingNumber.trim() &&
    ['pending', 'confirmed', 'processing', 'packed'].includes(order.status)
  ) {
    nextStatus = 'shipped';
  }

  if (nextStatus && nextStatus !== order.status) {
    order.status = nextStatus as typeof order.status;
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: nextStatus,
      at: new Date(),
      note:
        nextStatus === 'shipped' && order.trackingNumber
          ? `Dispatched via ${order.courierName || 'India Post'} (${order.trackingNumber})`
          : adminNote,
    });
  }

  if (paymentStatus) {
    order.paymentStatus = paymentStatus as typeof order.paymentStatus;
  } else if (order.status === 'delivered' && order.paymentStatus === 'pending') {
    // Auto-mark COD orders as paid once delivered
    order.paymentStatus = 'paid';
  }

  await order.save();
  await logAdminAction(
    req,
    'order_updated',
    'Order',
    order.id,
    `Updated #${order.orderNumber} (${order.status} / ${order.paymentStatus})${order.trackingNumber ? ` · Tracking: ${order.trackingNumber}` : ''}`
  );
  const orderUser = await User.findById(order.user).select('name email');
  const noteParts: string[] = [];
  if (order.trackingNumber) {
    noteParts.push(`Tracking / Consignment ID: ${order.trackingNumber} (${order.courierName || 'India Post'})`);
  }
  if (order.dispatchDate) noteParts.push(`Dispatch Date: ${order.dispatchDate}`);
  if (order.expectedDeliveryDate) noteParts.push(`Expected Delivery: ${order.expectedDeliveryDate}`);
  if (order.postOfficeName) noteParts.push(`Post Office / Branch: ${order.postOfficeName}`);
  if (order.trackingUrl) noteParts.push(`Track here: ${order.trackingUrl}`);
  await sendOrderEmail({
    to: orderUser?.email,
    name: orderUser?.name || order.shippingAddress?.fullName,
    orderNumber: order.orderNumber,
    total: order.total,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    heading: `Order ${order.status.replace(/_/g, ' ')}`,
    note: noteParts.length > 0 ? noteParts.join(' • ') : undefined,
  });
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

export async function getCustomerDetail(req: Request, res: Response) {
  const user = await User.findOne({ _id: req.params.id, role: 'customer' }).select(
    'name email phone isVerified createdAt'
  );
  if (!user) throw new AppError(404, 'Customer not found');

  const [orders, addresses] = await Promise.all([
    Order.find({ user: user._id }).sort('-createdAt').limit(50),
    Address.find({ user: user._id }).sort('-isDefault -createdAt'),
  ]);

  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  res.json({
    customer: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      totalOrders: orders.length,
      totalSpent,
    },
    orders,
    addresses,
  });
}

export async function createCategory(req: Request, res: Response) {
  const { name, description, image } = req.body as { name?: string; description?: string; image?: string };
  const trimmed = (name || '').trim();
  if (!trimmed) throw new AppError(400, 'Category name is required');
  const slug = slugify(trimmed);
  const exists = await Category.exists({ $or: [{ name: trimmed }, { slug }] });
  if (exists) throw new AppError(409, 'Category with this name already exists');
  const category = await Category.create({
    name: trimmed,
    slug,
    description: (description || '').trim() || undefined,
    image: (image || '').trim() || undefined,
  });
  await logAdminAction(req, 'category_created', 'Category', category.id, `Created category ${category.name}`);
  res.status(201).json({ category });
}

export async function updateCategory(req: Request, res: Response) {
  const { name, description, image } = req.body as { name?: string; description?: string; image?: string };
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError(404, 'Category not found');
  if (name !== undefined && name.trim()) category.name = name.trim();
  if (description !== undefined) category.description = description;
  if (image !== undefined) category.image = image;
  await category.save();
  await logAdminAction(req, 'category_updated', 'Category', category.id, `Updated category ${category.name}`);
  res.json({ category });
}

export async function deleteCategory(req: Request, res: Response) {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError(404, 'Category not found');
  const count = await Product.countDocuments({ category: category._id });
  if (count > 0) {
    throw new AppError(400, `Cannot delete "${category.name}" because ${count} product(s) are assigned to it. Reassign or delete those products first.`);
  }
  await category.deleteOne();
  await logAdminAction(req, 'category_deleted', 'Category', category.id, `Deleted category ${category.name}`);
  res.json({ deleted: true, id: category.id });
}

export async function adjustProductStock(req: Request, res: Response) {
  const { stockQuantity, delta } = req.body as { stockQuantity?: number; delta?: number };
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found');

  let updated;
  if (typeof delta === 'number' && Number.isFinite(delta)) {
    updated = await Product.findOneAndUpdate(
      { _id: product._id, stockQuantity: { $gte: delta < 0 ? Math.abs(delta) : 0 } },
      { $inc: { stockQuantity: Math.trunc(delta) } },
      { new: true }
    );
    if (!updated) throw new AppError(400, 'Resulting stock cannot be negative');
  } else if (typeof stockQuantity === 'number' && Number.isFinite(stockQuantity) && stockQuantity >= 0) {
    updated = await Product.findByIdAndUpdate(
      product._id,
      { $set: { stockQuantity: Math.trunc(stockQuantity) } },
      { new: true }
    );
  } else {
    throw new AppError(400, 'Provide valid stockQuantity or delta');
  }

  if (updated && updated.stockQuantity === 0) {
    await pushAdminNotification({
      type: 'out_of_stock',
      title: 'Out of Stock Alert',
      message: `${updated.name} stock updated to 0.`,
      refId: updated.id,
      link: '/admin/inventory',
    });
  } else if (updated && updated.stockQuantity <= 10) {
    await pushAdminNotification({
      type: 'low_stock',
      title: 'Low Stock Alert',
      message: `${updated.name} has ${updated.stockQuantity} units remaining.`,
      refId: updated.id,
      link: '/admin/inventory',
    });
  }

  res.json({ product: updated });
}

export async function listPayments(_req: Request, res: Response) {
  const orders = await Order.find()
    .select('orderNumber total paymentMethod paymentStatus razorpayOrderId razorpayPaymentId status createdAt shippingAddress.fullName user')
    .populate('user', 'name email')
    .sort('-createdAt')
    .limit(200);
  res.json({ payments: orders });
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
  await logAdminAction(req, 'coupon_created', 'Coupon', coupon.id, `Created coupon ${coupon.code}`);
  res.status(201).json({ coupon });
}

export async function toggleCoupon(req: Request, res: Response) {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new AppError(404, 'Coupon not found');
  coupon.active = !coupon.active;
  await coupon.save();
  await logAdminAction(req, 'coupon_toggled', 'Coupon', coupon.id, `Toggled coupon ${coupon.code} (${coupon.active ? 'active' : 'paused'})`);
  res.json({ coupon });
}

export async function getSiteContent(_req: Request, res: Response) {
  let content = await SiteContent.findOne({ key: 'main' });
  if (!content) content = await SiteContent.create({ key: 'main' });
  res.json({ content });
}

export async function updateSiteContent(req: Request, res: Response) {
  const allowed = [
    'announcement',
    'heroTitle',
    'heroSubtitle',
    'contactEmail',
    'supportPhone',
    'businessAddress',
    'instagramUrl',
    'whatsappUrl',
    'promoBannerTitle',
    'promoBannerImage',
    'promoBannerLink',
    'promoVideoUrl',
  ] as const;
  const patch: Record<string, string> = {};
  for (const k of allowed) {
    if (typeof req.body?.[k] === 'string') patch[k] = req.body[k].trim();
  }
  const content = await SiteContent.findOneAndUpdate({ key: 'main' }, { $set: patch }, { upsert: true, new: true });
  await logAdminAction(req, 'site_content_updated', 'SiteContent', content.id, 'Published website content & banner settings');
  res.json({ content });
}

export async function refundOrder(req: Request, res: Response) {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');
  if (order.paymentStatus !== 'paid' || !order.razorpayPaymentId) {
    throw new AppError(400, 'Order does not have a verified online payment to refund');
  }
  const refund = await createRazorpayRefund(order.razorpayPaymentId, order.total);
  order.paymentStatus = 'refunded';
  order.status = 'cancelled';
  order.statusHistory = order.statusHistory || [];
  order.statusHistory.push({ status: 'cancelled', at: new Date(), note: `Refunded via Razorpay (${refund.id})` });
  await order.save();
  await logAdminAction(req, 'order_refunded', 'Order', order.id, `Refunded #${order.orderNumber} (${refund.id})`);
  const orderUser = await User.findById(order.user).select('name email');
  await sendOrderEmail({
    to: orderUser?.email,
    name: orderUser?.name || order.shippingAddress?.fullName,
    orderNumber: order.orderNumber,
    total: order.total,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    heading: 'Refund Processed',
    note: `Refund Reference: ${refund.id}`,
  });
  res.json({ order, refund });
}

export async function listActivityLogs(_req: Request, res: Response) {
  const logs = await AdminActivityLog.find().sort('-createdAt').limit(100);
  res.json({ logs });
}
