# DORA_SECURITY_AUDIT.md

1. **Strict Owner-Only Admin Protection**:
   - `requireAuth` validates HttpOnly JWT cookie against MongoDB user record.
   - `requireAdmin` enforces `isVerified === true`, `role === 'admin'`, and normalized email === `OWNER_ADMIN_EMAIL` (`sumitkapile1@gmail.com`).
   - Public `Admin Dashboard` link removed from customer `Account.tsx`; zero public admin registration routes exist.
2. **Authentication & OTP Hardening**:
   - Passwords hashed with `bcryptjs` (cost 12).
   - OTPs SHA-256 hashed with `JWT_SECRET` salt, 10-minute expiry, 30s resend cooldown, and 5-attempt lockout (`429`).
3. **API & Input Security**:
   - `helmet`, strict `cors` (`CLIENT_ORIGIN`, `credentials: true`), `express-rate-limit` on `/auth/*` and `/enquiries`, `zod` schema validation, `escapeRegex` for search queries, and `express.json({ limit: '1mb' })`.
4. **Secrets & Credential Rotation**:
   - `git ls-files` confirms zero `.env` files committed (only `backend/.env.example`).
   - **Action Required**: Rotate MongoDB Atlas `dora_admin` password and `RESEND_API_KEY` previously shared in chat and update them in Vercel Environment Variables.
