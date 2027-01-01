# DORA_PAYMENT_GATEWAY_REPORT.md

1. **Razorpay Integration**:
   - `POST /api/payments/create-order`: Server-side amount calculation from MongoDB `Order.total`, creates Razorpay order in paise (`INR`). Demo mode is **blocked (`503`)** when `NODE_ENV === 'production'` and keys are absent.
   - `POST /api/payments/verify`: HMAC-SHA256 signature verification (`crypto.timingSafeEqual` with length check) + idempotent guard if already `paid`.
   - `POST /api/payments/webhook`: Verifies `x-razorpay-signature` using `RAZORPAY_WEBHOOK_SECRET`, handles `payment.captured`, `order.paid`, and `payment.failed` idempotently.
   - `POST /api/admin/orders/:id/refund`: Owner-only Razorpay refund API integration (`createRazorpayRefund`) + refund email notification.
2. **Cash on Delivery (COD)**:
   - Server-calculated totals, atomic stock decrement (`Product.findOneAndUpdate`), `paymentStatus: 'pending'`, and admin collection status updates.
3. **Pending Environment Variables for Razorpay**:
   - `RAZORPAY_KEY_ID` (Test Mode key first)
   - `RAZORPAY_KEY_SECRET` (Test Mode secret)
   - `RAZORPAY_WEBHOOK_SECRET`
