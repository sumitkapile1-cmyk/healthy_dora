# SECURITY_AUDIT.md

## Findings & Status
1. **Exposed Credentials Check**:
   - `git ls-files` confirms only `backend/.env.example` (placeholder values) is tracked; `.env` and `.env.*` are ignored by `.gitignore`.
   - **Rotation Advisory**: Credentials previously shared in chat (`MONGODB_URI` DB password and `RESEND_API_KEY`) should be rotated in MongoDB Atlas / Resend and updated in Vercel Environment Variables before public commercial launch.
2. **Owner-Only Admin Authorization**:
   - `requireAuth` verifies HttpOnly JWT cookie against MongoDB user record.
   - `requireAdmin` enforces `req.user.isVerified === true`, `req.user.role === 'admin'`, and `req.user.email === OWNER_ADMIN_EMAIL` (`sumitkapile1@gmail.com`).
   - Public `Admin Dashboard` link removed from customer `Account.tsx`.
3. **Payment Security (Fixed in Phase 2)**:
   - Removed demo-payment bypass in `NODE_ENV === 'production'` so production never accepts simulated `order_demo_*` / `demo_verified` payments.
   - Fixed `crypto.timingSafeEqual` buffer length check in `verifyRazorpaySignature` to prevent `RangeError` on malformed signatures.
   - Added Razorpay webhook signature verification (`RAZORPAY_WEBHOOK_SECRET`) with idempotent order confirmation.
4. **Auth & OTP**:
   - OTPs are SHA-256 hashed with `JWT_SECRET` salt, expire in 10 minutes, enforce 30s resend cooldown, and lock after 5 failed attempts.
