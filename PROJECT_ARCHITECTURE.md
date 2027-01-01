# PROJECT_ARCHITECTURE.md

## Stack
- **Frontend**: React 18, Vite 5, TypeScript, Tailwind CSS 3, React Router 6
- **Backend**: Node.js, Express 4, TypeScript, Zod validation, Mongoose 8
- **Database**: MongoDB Atlas (`healthy_dora` database under `DORA Naturals` project)
- **Serverless Hosting**: Vercel (`kapile-jewellers/healthy-dora-frontend`)
  - Static SPA output: `frontend/dist`
  - Same-origin API serverless entrypoint: `api/index.ts` -> `backend/src/app.ts`
  - Rewrites configured in `vercel.json` (`/api/(.*)` -> `/api/index.ts`)
- **Email OTP**: Resend REST API (`backend/src/services/email.ts`)
- **Payments**: Cash on Delivery + Razorpay (`backend/src/services/payment.ts`, `paymentController.ts`)

## MongoDB Models
- `User`, `Category`, `Product`, `Address`, `Order`, `Coupon`, `Wishlist`, `Enquiry`, `AdminNotification`, `AdminActivityLog`, `SiteContent`
