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

## Environment Variables

Copy `.env.example` to `.env` and fill in:

```env
# SpotStock (room inventory, rates, availability, bookings)
SPOTSTOCK_ORIGIN=
SPOTSTOCK_INTEGRATION_TOKEN=

# Paystack
PAYSTACK_SECRET_KEY=

# Public site URL (used for Paystack callbacks and email links)
NEXT_PUBLIC_SITE_URL=

# Where staff booking notifications are sent
HOTEL_NOTIFICATION_EMAIL=

# Brevo email
BREVO_API_KEY=
SENDER_EMAIL=
SENDER_NAME=

# Protects the /api/cron/sync-payments endpoint
CRON_SECRET=
```

`SPOTSTOCK_ORIGIN`, `SPOTSTOCK_INTEGRATION_TOKEN` and `PAYSTACK_SECRET_KEY` are server secrets. They are only read in server-only code, never sent to the browser and never logged.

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

**Environment variables used:** `SPOTSTOCK_ORIGIN`, `SPOTSTOCK_INTEGRATION_TOKEN`, `PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `HOTEL_NOTIFICATION_EMAIL`, `BREVO_API_KEY`, `SENDER_EMAIL`, `SENDER_NAME`, `CRON_SECRET`.

Local data lives in four server-only tables: `guests` (normalized guest identity, unique SpotStock subject), `booking_requests` (the booking and its SpotStock state), `booking_payments` (one payment reference per booking), and `webhook_events` (webhook idempotency).

## Open-Kitchen custom orders

The legacy custom-order flow (menu, drinks, soups, additives, custom orders, transactions) is untouched. It uses the legacy Paystack webhook path and its own transaction table; booking payments and custom-order payments share one webhook route but are matched by reference and handled independently.

## Admin

The admin dashboard (`/admin`, JWT login unchanged) covers: bookings (the new reservations table with refresh/retry-verification actions), room photos (local images mapped to SpotStock room types), transactions, menu, drinks, categories, complaints, custom orders and admin management.

## Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Fill in `.env` (see above)
4. Start development server: `npm run dev`
5. Open `http://localhost:3000`
