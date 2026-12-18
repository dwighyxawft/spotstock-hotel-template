-- Final schema reconciliation for De Crab Hotel & Suites.
-- BACK UP FIRST, this drops old tables and their data.
-- Safe to run more than once: every statement is idempotent.
-- Designed for the Neon SQL editor: run the whole file top to bottom in one pass.

-- ============================================================
-- 1. Tables that must exist (create if missing)
-- ============================================================

-- admin (staff accounts for the admin area)
CREATE TABLE IF NOT EXISTS admin (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  email varchar NOT NULL,
  password varchar NOT NULL,
  role varchar NOT NULL,
  "isActive" boolean DEFAULT true NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- transactions (custom-order payments; Paystack references)
CREATE TABLE IF NOT EXISTS transactions (
  id serial PRIMARY KEY,
  reference varchar NOT NULL,
  amount integer NOT NULL,
  currency varchar NOT NULL,
  status varchar NOT NULL,
  channel varchar NOT NULL,
  "paidAt" timestamp NOT NULL,
  "customerEmail" varchar NOT NULL,
  "acctNumber" varchar NOT NULL,
  "acctName" varchar NOT NULL,
  "bankName" varchar NOT NULL,
  "authorizationCode" varchar,
  refunded boolean DEFAULT false NOT NULL,
  "refundedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- complaints (guest messages from the contact page)
CREATE TABLE IF NOT EXISTS complaints (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "firstName" varchar NOT NULL,
  "lastName" varchar NOT NULL,
  email varchar NOT NULL,
  subject varchar NOT NULL,
  message text NOT NULL,
  status varchar NOT NULL DEFAULT 'unresolved',
  responses text[] DEFAULT '{}',
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- menu_category / menu (kitchen menu)
CREATE TABLE IF NOT EXISTS menu_category (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS menu (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title varchar NOT NULL,
  description varchar NOT NULL,
  price numeric(10,2) NOT NULL,
  "imageUrl" varchar,
  "categoryId" uuid REFERENCES menu_category(id),
  availability varchar NOT NULL DEFAULT 'available',
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- drink_category / drink (bar list)
CREATE TABLE IF NOT EXISTS drink_category (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS drink (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title varchar NOT NULL,
  description varchar NOT NULL,
  price numeric(10,2) NOT NULL,
  "imageUrl" varchar,
  "categoryId" uuid REFERENCES drink_category(id),
  availability varchar NOT NULL DEFAULT 'available',
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- guests (booking identity; no guest login)
CREATE TABLE IF NOT EXISTS guests (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  "nameKey" varchar NOT NULL,
  email varchar NOT NULL,
  phone varchar NOT NULL,
  "spotstockSubject" varchar(100) NOT NULL UNIQUE,
  "spotstockStatus" varchar NOT NULL DEFAULT 'not_linked',
  "spotstockLinkedAt" timestamp,
  "spotstockLastError" varchar,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS guests_email_phone_namekey_unique
  ON guests (email, phone, "nameKey");

-- booking_requests (guest bookings backed by SpotStock)
CREATE TABLE IF NOT EXISTS booking_requests (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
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
  "staffPaymentEmailSentAt" timestamp,
  "lastRefreshedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- booking_payments (one SpotStock/Paystack reference per booking)
CREATE TABLE IF NOT EXISTS booking_payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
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
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- webhook_events (idempotency for provider webhooks)
CREATE TABLE IF NOT EXISTS webhook_events (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  provider varchar NOT NULL,
  "eventKey" varchar NOT NULL UNIQUE,
  "receivedAt" timestamp DEFAULT now() NOT NULL
);

-- custom_eatable / soup / additive / custom_ingredient (Open Kitchen catalogue)
CREATE TABLE IF NOT EXISTS custom_eatable (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  "measuredIn" varchar NOT NULL,
  "pricePerMeasurement" numeric(10,2) NOT NULL,
  image varchar,
  availability varchar NOT NULL DEFAULT 'available',
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS soup (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  image varchar,
  price numeric(10,2),
  availability varchar NOT NULL DEFAULT 'available',
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS additive (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  image varchar,
  price numeric(10,2) NOT NULL,
  availability varchar NOT NULL DEFAULT 'available',
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_ingredient (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title varchar NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- custom_order / custom_order_item (Open Kitchen orders)
CREATE TABLE IF NOT EXISTS custom_order (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "transactionId" integer NOT NULL REFERENCES transactions(id),
  "customerName" varchar NOT NULL,
  "customerEmail" varchar NOT NULL,
  "customerPhone" varchar NOT NULL,
  status varchar NOT NULL DEFAULT 'pending',
  "pickupCode" varchar,
  amount integer NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_order_item (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "orderId" uuid NOT NULL REFERENCES custom_order(id) ON DELETE CASCADE,
  "itemType" varchar NOT NULL,
  "eatableId" uuid REFERENCES custom_eatable(id),
  "soupId" uuid REFERENCES soup(id),
  "additiveId" uuid REFERENCES additive(id),
  "ingredientId" uuid REFERENCES custom_ingredient(id),
  quantity integer NOT NULL DEFAULT 1,
  level varchar,
  "priceAtOrderTime" numeric(10,2) NOT NULL DEFAULT 0,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_custom_order_item_orderId ON custom_order_item("orderId");

-- ============================================================
-- 2. Columns that may be missing on older databases
-- ============================================================
ALTER TABLE menu ADD COLUMN IF NOT EXISTS "categoryId" uuid REFERENCES menu_category(id);
ALTER TABLE menu ADD COLUMN IF NOT EXISTS availability varchar NOT NULL DEFAULT 'available';
ALTER TABLE drink ADD COLUMN IF NOT EXISTS "categoryId" uuid REFERENCES drink_category(id);
ALTER TABLE drink ADD COLUMN IF NOT EXISTS availability varchar NOT NULL DEFAULT 'available';
ALTER TABLE complaints ADD COLUMN IF NOT EXISTS status varchar NOT NULL DEFAULT 'unresolved';
ALTER TABLE complaints ADD COLUMN IF NOT EXISTS responses text[] DEFAULT '{}';

-- booking_requests columns added after the first release
ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS "staffPaymentEmailSentAt" timestamp;
ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS "lastRefreshedAt" timestamp;
ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS "reservationExpiresAt" timestamp;
ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS "reservationState" varchar;
ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS "submittedAt" timestamp;

-- ============================================================
-- 3. Tables removed by the SpotStock restructure (drop with IF EXISTS)
--    Order matters for foreign keys: children first.
-- ============================================================
DROP TABLE IF EXISTS room_type_media;
DROP TABLE IF EXISTS reservation;
DROP TABLE IF EXISTS room_amenities_amenity;
DROP TABLE IF EXISTS room_features_feature;
DROP TABLE IF EXISTS room;
DROP TABLE IF EXISTS amenity;
DROP TABLE IF EXISTS feature;
DROP TABLE IF EXISTS facility;
DROP TABLE IF EXISTS service;
