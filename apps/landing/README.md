# Etthos Landing (`apps/landing`) 🌐

Corporate and clinical web portal for the Etthos ecosystem.

## Overview

- **Port**: `3001` (Dev URL: `http://localhost:3001`)
- **Domain**: `etthos.com`
- **Tech Stack**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide Icons, Zod, Nodemailer

## Key Features & Routes

- **Services**: Counselling, Psychological Consulting, Professional Training, and Research Programs (`/counselling`, `/consulting`, `/training`, `/research`, `/services`).
- **Enquiries & Contact**: Form submissions routed to SMTP inbox (`/api/contact`, `/api/enquiries`).
- **Payments Gateway**: Integrated **Razorpay** checkout and webhook/verification endpoints (`/api/payments/razorpay`, `/api/payments/razorpay/verify`).
- **Legal Compliance**: Full regulatory pages (`/privacy-policy`, `/refund-policy`, `/terms-and-conditions`).

## Environment Variables

Copy `apps/landing/.env.example` to `apps/landing/.env`:

```env
APP_URL="http://localhost:3001"
EMAIL_USER="your_email@gmail.com"
EMAIL_PASS="your_smtp_app_password"
CONTACT_INBOX_EMAIL="info@etthos.com"

# Razorpay Payments
ENABLE_RAZORPAY_PREVIEW="false"
NEXT_PUBLIC_ENABLE_RAZORPAY_PREVIEW="false"
RAZORPAY_KEY_ID="rzp_test_..."
RAZORPAY_KEY_SECRET="..."
```

## Development

Run from monorepo root:
```bash
pnpm dev --filter=landing
```
Or directly inside this workspace:
```bash
pnpm dev
```
