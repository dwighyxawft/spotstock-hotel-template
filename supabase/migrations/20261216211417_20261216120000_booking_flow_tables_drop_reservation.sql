/*
# Booking flow tables + remove legacy reservation system

1. New Tables
- `guests`: booking guest identity (no guest login). One row per unique
  (email, phone, name) combination, with a generated SpotStock customer
  subject and its link status (`spotstockStatus`: not_linked | linked |
  conflict | failed).
- `booking_requests`: a guest's room booking request. Stores the public,
  unguessable token used in guest URLs, local snapshots (room type name,
  dates, occupancy, estimated amount), the SpotStock identifiers
  (external reference, idempotency key, SpotStock booking id), the
  authoritative amount returned by SpotStock, the local state machine
  (`localStatus`: creating | pending_payment | paid | cancelled | expired |
  failed), and email audit timestamps.
- `booking_payments`: the single payment reference per booking (used for both
  SpotStock and Paystack), the Paystack checkout details, local payment state
  (pending | paid | failed | amount_mismatch), and the SpotStock verification
  results (verify status, receipt status, advance status, automatic failure,
  settlement status, attempts and errors).
- `webhook_events`: webhook idempotency log. `eventKey` (event + reference) is
  unique so the same webhook is never processed twice.

2. Modified Tables
- None kept. The legacy `reservation` table is DROPPED together with its
  foreign key to `transactions`. Reservations are now handled entirely through
  SpotStock booking requests (tables above); the `transactions` table is kept
  untouched for custom orders.

3. Security
- Row Level Security is ENABLED on all four new tables with no public policies:
  these tables are only touched by trusted server code (route handlers,
  server actions, admin), which uses privileged connections. The Data API has
  no role grants on them, so the anon key cannot read guest personal data.

4. Important Notes
- No guest accounts or sessions are created; guests are identified by the
  (email, phone, nameKey) combination only.
- Money columns are decimal strings; `amountMinor` is an integer of minor
  units.
- Dropping `reservation` discards legacy reservation rows; custom orders and
  their transactions are unaffected.
*/

CREATE TABLE IF NOT EXISTS guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar NOT NULL,
  "nameKey" varchar NOT NULL,
  email varchar NOT NULL,
  phone varchar NOT NULL,
  "spotstockSubject" varchar(100) NOT NULL UNIQUE,
  "spotstockStatus" varchar NOT NULL DEFAULT 'not_linked',
  "spotstockLinkedAt" timestamp,
  "spotstockLastError" varchar,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS guests_email_phone_namekey_unique
  ON guests (email, phone, "nameKey");

CREATE TABLE IF NOT EXISTS booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "publicToken" varchar NOT NULL UNIQUE,
  "guestId" uuid NOT NULL REFERENCES guests(id),
  "roomTypeId" integer,
  "roomTypeName" varchar NOT NULL,
  "numberOfRooms" integer NOT NULL,
  adults integer NOT NULL,
  children integer NOT NULL,
  "specialRequests" text,
  "checkIn" date NOT NULL,
  "checkOut" date NOT NULL,
  nights integer NOT NULL,
  "estimatedAmount" varchar NOT NULL,
  currency varchar NOT NULL,
  "externalReference" varchar NOT NULL UNIQUE,
  "idempotencyKey" varchar NOT NULL UNIQUE,
  "spotstockBookingId" integer UNIQUE,
  "spotstockStatus" varchar,
  amount varchar,
  "reservationState" varchar,
  "reservationExpiresAt" timestamp,
  "submittedAt" timestamp,
  "localStatus" varchar NOT NULL DEFAULT 'creating',
  "lastError" varchar,
  "confirmationEmailSentAt" timestamp,
  "paymentEmailSentAt" timestamp,
  "staffEmailSentAt" timestamp,
  "lastRefreshedAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS booking_requests_local_status_idx ON booking_requests ("localStatus");
CREATE INDEX IF NOT EXISTS booking_requests_created_at_idx ON booking_requests ("createdAt");

CREATE TABLE IF NOT EXISTS booking_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "bookingRequestId" uuid NOT NULL UNIQUE REFERENCES booking_requests(id),
  reference varchar NOT NULL UNIQUE,
  "amountMinor" integer NOT NULL,
  currency varchar NOT NULL,
  "paystackAuthorizationUrl" text,
  "paystackAccessCode" varchar,
  "localStatus" varchar NOT NULL DEFAULT 'pending',
  "paidAt" timestamp,
  "paystackChannel" varchar,
  "spotstockVerifyStatus" varchar NOT NULL DEFAULT 'not_verified',
  "receiptStatus" varchar,
  "advanceStatus" varchar,
  "automaticFailure" varchar,
  "settlementStatus" varchar,
  exception varchar,
  "verifyAttempts" integer NOT NULL DEFAULT 0,
  "lastVerifyError" varchar,
  "lastVerifiedAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS booking_payments_verify_status_idx ON booking_payments ("spotstockVerifyStatus");

CREATE TABLE IF NOT EXISTS webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider varchar NOT NULL,
  "eventKey" varchar NOT NULL UNIQUE,
  "receivedAt" timestamp NOT NULL DEFAULT now()
);

-- RLS: server-only tables; no policies and no Data API grants on purpose.
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;

DROP TABLE IF EXISTS reservation CASCADE;
