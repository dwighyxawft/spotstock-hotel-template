# De Crab Hotel & Suites

Full-stack hospitality app for De Crab Hotel & Suites (No 2 Dan Amadi Street, Stream View, Atali Town, Ohio Akpor LGA, Rivers State, Nigeria — 07078000030, decrab.empire@gmail.com): public visitor site, online room booking with Paystack payments, open-kitchen custom orders, and an admin dashboard.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Database | PostgreSQL via Drizzle ORM |
| Room inventory | SpotStock Integration API |
| Payments | Paystack |
| Storage | Cloudinary (images) |
| Email | Brevo (Sendinblue) API |
| Auth (admin only) | JWT (HTTP-only cookie) |
| UI | Tailwind CSS + shadcn/ui, Lucide icons |

Guests never register or log in. Booking pages are reachable only through an unguessable token in the URL. Only the admin area uses authentication, and it is untouched legacy code.

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Required server-only variables are validated at runtime by `lib/env.ts` (it reports which variable is missing, never its value).

| Name | Required | Server-only / Public | Used for | Example format |
|------|----------|----------------------|----------|----------------|
| `DATABASE_URL` | yes | server-only | PostgreSQL connection string | `postgresql://user:pass@host:5432/db?sslmode=require` |
| `SPOTSTOCK_ORIGIN` | yes | server-only | Base origin of the SpotStock Integration API | `https://spotstock.example.com` |
| `SPOTSTOCK_INTEGRATION_TOKEN` | yes | server-only | Bearer token for SpotStock | `sk_live_a1b2c3...` |
| `PAYSTACK_SECRET_KEY` | yes | server-only | Paystack initialization + webhook signature check | `sk_test_abc123...` |
| `JWT_SECRET` | yes | server-only | Signs admin session tokens | long random string |
| `NEXT_PUBLIC_SITE_URL` | yes (prod) | public | Paystack callback URL, email links | `https://your-domain.com` |
| `BREVO_API_KEY` | yes (emails) | server-only | Brevo transactional email | `xkeysib-abc123...` |
| `BREVO_SENDER_EMAIL` | no | server-only | From address (falls back to `decrab.empire@gmail.com`) | `no-reply@your-domain.com` |
| `BREVO_SENDER_NAME` | no | server-only | From display name | `De Crab Hotel & Suites` |
| `HOTEL_NOTIFICATION_EMAIL` | no | server-only | Staff notification recipient (skipped when unset) | `frontdesk@your-domain.com` |
| `CRON_SECRET` | no | server-only | Bearer for `/api/cron/sync-payments` | long random string |
| `SETUP_SECRET` | no | server-only | Guards `/api/setup` and `/api/migrate` bootstrap routes | long random string |
| `CLOUDINARY_CLOUD_NAME` | no | server-only | Menu/drink image uploads | `my-cloud` |
| `CLOUDINARY_API_KEY` | no | server-only | Menu/drink image uploads | `123456789012345` |
| `CLOUDINARY_API_SECRET` | no | server-only | Menu/drink image uploads | `abc123...` |
| `FRONTEND_URL` | no | server-only | Fallback base URL for email links when `NEXT_PUBLIC_SITE_URL` is unset | `https://your-domain.com` |

## Vercel deploy checklist

1. Set every variable from the table above in the Vercel project settings (Production environment). Server-only secrets go in the same list — Next.js only exposes `NEXT_PUBLIC_*` values to the browser.
2. Run the migrations against the production database: `npm run db:migrate` (or run `drizzle/manual/reconcile.sql` once in the Neon/Supabase SQL editor — **back up first**), then verify with `npm run db:check`.
3. In the Paystack dashboard, set the webhook URL to `https://<your-domain>/api/webhooks/paystack`.
4. Schedule a cron job (e.g. Vercel Cron or any scheduler) to call `/api/cron/sync-payments` with header `Authorization: Bearer <CRON_SECRET>`.
5. Redeploy so the new environment variables take effect.

## SpotStock integration

All rooms, rates, availability, facilities and services come from the hotel's own SpotStock account through its Integration API. The typed, server-only provider lives in `lib/spotstock`:

- `client.ts` — HTTP client (base URL `${SPOTSTOCK_ORIGIN}/api/integrations/v1`, Bearer token, 15 s timeout, optional `Idempotency-Key` header). SpotStock allows **60 requests per minute for the whole application**; the provider never retries in a loop.
- `errors.ts` — `SpotStockError` (401 invalid credential, 403 missing capability, 404 unpublished, 409 conflict, 422 invalid input, 429 rate limited).
- `hotel.ts` — room types, rates, availability, facilities, services (5-minute cache; availability is never cached).
- `customers.ts` — guest onboarding.
- `bookings.ts` — booking requests (create / get / cancel).
- `payments.ts` — payment references and verification.

**Required capabilities on the hotel's SpotStock credential** (used by this app): `hotel.catalogue.read`, `hotel.availability.read`.

Money is always a decimal string (e.g. `"12500.50"`); only `amount_minor` values are integers. Amounts shown to guests come only from SpotStock responses — never from the browser.

## Reservations and payments

The full flow in plain English:

1. A guest opens a room page and fills the booking form (name, email, phone, dates, rooms, guests). The form shows a live estimate; the final amount is confirmed by the hotel system.
2. On submit, the server validates the details, re-checks availability with SpotStock, saves the request locally, then creates the booking request in SpotStock. Guests receive a confirmation email and staff receive a notification email.
3. The guest lands on a private booking page (`/bookings/<token>`) showing the authoritative amount and a **Pay now** button. Paying opens Paystack; nothing is charged until the guest completes payment.
4. When Paystack reports the payment, a webhook (`/api/webhooks/paystack`, signature-verified) marks the booking paid locally and then verifies the payment with SpotStock. The guest receives a "Payment received" email. A successful verification does **not** mean the room is confirmed — the hotel confirms reservations in SpotStock. Check-in and check-out are not recorded anywhere in this app.
5. Payments that could not be verified immediately are retried safely by the protected cron endpoint `/api/cron/sync-payments` (Bearer `CRON_SECRET`).

**Paystack dashboard setup:** set the webhook URL to `https://<site>/api/webhooks/paystack`.

**Required SpotStock capabilities for this flow:** `hotel.catalogue.read`, `hotel.availability.read`, `hotel.bookings.manage`, `customers.onboard`, `payments.verify`.

**Environment variables used:** see the table above. Booking-specific ones are `SPOTSTOCK_ORIGIN`, `SPOTSTOCK_INTEGRATION_TOKEN`, `PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `HOTEL_NOTIFICATION_EMAIL`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `CRON_SECRET`.

Local data lives in four server-only tables: `guests` (normalized guest identity, unique SpotStock subject), `booking_requests` (the booking and its SpotStock state), `booking_payments` (one payment reference per booking), and `webhook_events` (webhook idempotency).

## Open-Kitchen custom orders

The legacy custom-order flow (menu, drinks, soups, additives, custom orders, transactions) is untouched. It uses the legacy Paystack webhook path and its own transaction table; booking payments and custom-order payments share one webhook route but are matched by reference and handled independently.

## Admin

The admin dashboard (`/admin`, JWT login unchanged) covers: booking requests, reservations (booking payments), customers, system check, menu, drinks, categories, complaints, custom orders, transactions and admin management. Room photos were removed — room data comes only from SpotStock and rooms use the placeholder images from `lib/roomImages.ts`.

## Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Fill in `.env` (see above)
4. Start development server: `npm run dev`
5. Open `http://localhost:3000`
