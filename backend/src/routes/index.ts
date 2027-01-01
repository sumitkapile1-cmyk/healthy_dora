import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as address from '../controllers/addressController';
import * as adminCtrl from '../controllers/adminController';
import * as auth from '../controllers/authController';
import * as cart from '../controllers/cartController';
import * as enquiry from '../controllers/enquiryController';
import * as order from '../controllers/orderController';
import * as payment from '../controllers/paymentController';
import * as products from '../controllers/productController';
import * as wishlist from '../controllers/wishlistController';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { asyncHandler as ah } from '../utils/asyncHandler';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const enquiryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: true, legacyHeaders: false });

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Auth + OTP
router.post('/auth/register', authLimiter, ah(auth.register));
router.post('/auth/verify-otp', authLimiter, ah(auth.verifyOtp));
router.post('/auth/resend-otp', authLimiter, ah(auth.resendOtp));
router.post('/auth/login', authLimiter, ah(auth.login));
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth, auth.me);

// Public catalogue & enquiries
router.get('/categories', ah(products.listCategories));
router.get('/products', ah(products.listProducts));
router.get('/products/:slug', ah(products.getProduct));
router.get('/site-content', ah(adminCtrl.getSiteContent));
router.post('/enquiries', enquiryLimiter, ah(enquiry.submitEnquiry));
router.get('/payments/config', payment.getPaymentConfig);

// Customer cart, wishlist, addresses, orders, payments
router.get('/cart', requireAuth, ah(cart.getCart));
router.post('/cart', requireAuth, ah(cart.addToCart));
router.put('/cart/:productId', requireAuth, ah(cart.updateCartItem));
router.delete('/cart/:productId', requireAuth, ah(cart.removeCartItem));
router.delete('/cart', requireAuth, ah(cart.clearCart));

router.get('/wishlist', requireAuth, ah(wishlist.getWishlist));
router.post('/wishlist/:productId', requireAuth, ah(wishlist.toggleWishlist));

router.get('/addresses', requireAuth, ah(address.listAddresses));
router.post('/addresses', requireAuth, ah(address.createAddress));
router.put('/addresses/:id', requireAuth, ah(address.updateAddress));
router.delete('/addresses/:id', requireAuth, ah(address.deleteAddress));

router.get('/orders/preview', requireAuth, ah(order.previewOrder));
router.post('/orders', requireAuth, ah(order.createOrder));
router.get('/orders', requireAuth, ah(order.listMyOrders));
router.get('/orders/:id', requireAuth, ah(order.getMyOrder));
router.post('/orders/:id/cancel', requireAuth, ah(order.cancelMyOrder));

router.post('/payments/create-order', requireAuth, ah(payment.createPaymentOrder));
router.post('/payments/verify', requireAuth, ah(payment.verifyPayment));
router.post('/payments/webhook', ah(payment.handleWebhook));

// Admin
const admin = Router();
admin.use(requireAuth, requireAdmin);
admin.get('/stats', ah(adminCtrl.getDashboardStats));
admin.get('/live-feed', ah(adminCtrl.getLiveFeed));
admin.put('/notifications/read-all', ah(adminCtrl.markAllNotificationsRead));
admin.put('/notifications/:id/read', ah(adminCtrl.markNotificationRead));
admin.get('/products', ah(products.adminListProducts));
admin.post('/products', ah(products.adminCreateProduct));
admin.put('/products/:id', ah(products.adminUpdateProduct));
admin.put('/products/:id/stock', ah(adminCtrl.adjustProductStock));
admin.delete('/products/:id', ah(products.adminArchiveProduct));
admin.post('/categories', ah(adminCtrl.createCategory));
admin.put('/categories/:id', ah(adminCtrl.updateCategory));
admin.delete('/categories/:id', ah(adminCtrl.deleteCategory));
admin.get('/orders', ah(adminCtrl.listOrders));
admin.put('/orders/:id', ah(adminCtrl.updateOrderStatus));
admin.post('/orders/:id/refund', ah(adminCtrl.refundOrder));
admin.get('/customers', ah(adminCtrl.listCustomers));
admin.get('/customers/:id', ah(adminCtrl.getCustomerDetail));
admin.get('/payments', ah(adminCtrl.listPayments));
admin.get('/enquiries', ah(adminCtrl.listEnquiries));
admin.put('/enquiries/:id', ah(adminCtrl.updateEnquiryStatus));
admin.get('/coupons', ah(adminCtrl.listCoupons));
admin.post('/coupons', ah(adminCtrl.createCoupon));
admin.put('/coupons/:id/toggle', ah(adminCtrl.toggleCoupon));
admin.put('/site-content', ah(adminCtrl.updateSiteContent));
admin.get('/activity-logs', ah(adminCtrl.listActivityLogs));
router.use('/admin', admin);

export default router;
