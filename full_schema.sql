/*
  De Crab Hotel & Suites — Full Database Schema
  Paste this entire script into the Supabase SQL Editor and run it.
  Safe to re-run: all statements use IF NOT EXISTS / IF EXISTS.
*/

-- ============================================================
-- 1. CORE HOTEL TABLES
-- ============================================================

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

CREATE TABLE IF NOT EXISTS amenity (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL
);

CREATE TABLE IF NOT EXISTS feature (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS room (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title varchar NOT NULL,
  "guestsAllowed" integer NOT NULL,
  "bedType" varchar NOT NULL,
  "experienceDescription" text NOT NULL,
  "pricePerNight" numeric(10,2) NOT NULL,
  "availableCount" integer NOT NULL,
  images text,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS room_amenities_amenity (
  "roomId" uuid NOT NULL REFERENCES room(id) ON DELETE CASCADE,
  "amenityId" uuid NOT NULL REFERENCES amenity(id) ON DELETE CASCADE,
  PRIMARY KEY ("roomId", "amenityId")
);

CREATE TABLE IF NOT EXISTS room_features_feature (
  "roomId" uuid NOT NULL REFERENCES room(id) ON DELETE CASCADE,
  "featureId" uuid NOT NULL REFERENCES feature(id) ON DELETE CASCADE,
  PRIMARY KEY ("roomId", "featureId")
);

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

CREATE TABLE IF NOT EXISTS reservation (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "roomId" uuid NOT NULL REFERENCES room(id),
  "transactionId" integer NOT NULL REFERENCES transactions(id),
  "clientName" varchar NOT NULL,
  "clientEmail" varchar NOT NULL,
  "clientPhone" varchar NOT NULL,
  status varchar NOT NULL,
  "checkInDate" timestamp NOT NULL,
  "checkOutDate" timestamp NOT NULL,
  nights integer NOT NULL,
  "numGuests" integer NOT NULL,
  "numAdults" integer NOT NULL,
  "numChildren" integer NOT NULL,
  amount integer NOT NULL,
  "checkinToken" varchar,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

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

CREATE TABLE IF NOT EXISTS menu_category (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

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

CREATE TABLE IF NOT EXISTS facility (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title varchar NOT NULL,
  description text,
  image text,
  "isActive" boolean DEFAULT true NOT NULL,
  "isOpen" boolean DEFAULT true NOT NULL,
  location varchar,
  experience varchar,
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

CREATE TABLE IF NOT EXISTS service (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title varchar NOT NULL,
  description text,
  "isAvailable" boolean DEFAULT true NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- ============================================================
-- 2. OPEN KITCHEN TABLES (Custom Orders)
-- ============================================================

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

-- ============================================================
-- 3. ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE amenity ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature ENABLE ROW LEVEL SECURITY;
ALTER TABLE room ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_amenities_amenity ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_features_feature ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservation ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE drink_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE drink ENABLE ROW LEVEL SECURITY;
ALTER TABLE facility ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE service ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_eatable ENABLE ROW LEVEL SECURITY;
ALTER TABLE soup ENABLE ROW LEVEL SECURITY;
ALTER TABLE additive ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_ingredient ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_order ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_order_item ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 4. RLS POLICIES
-- (anon + authenticated full access; admin auth handled via JWT in app code)
-- ============================================================

-- admin
DROP POLICY IF EXISTS "anon_crud_admin" ON admin;
CREATE POLICY "anon_crud_admin" ON admin FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- amenity
DROP POLICY IF EXISTS "anon_crud_amenity" ON amenity;
CREATE POLICY "anon_crud_amenity" ON amenity FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- feature
DROP POLICY IF EXISTS "anon_crud_feature" ON feature;
CREATE POLICY "anon_crud_feature" ON feature FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- room
DROP POLICY IF EXISTS "anon_crud_room" ON room;
CREATE POLICY "anon_crud_room" ON room FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- room_amenities_amenity
DROP POLICY IF EXISTS "anon_crud_room_amenities" ON room_amenities_amenity;
CREATE POLICY "anon_crud_room_amenities" ON room_amenities_amenity FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- room_features_feature
DROP POLICY IF EXISTS "anon_crud_room_features" ON room_features_feature;
CREATE POLICY "anon_crud_room_features" ON room_features_feature FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- transactions
DROP POLICY IF EXISTS "anon_crud_transactions" ON transactions;
CREATE POLICY "anon_crud_transactions" ON transactions FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- reservation
DROP POLICY IF EXISTS "anon_crud_reservation" ON reservation;
CREATE POLICY "anon_crud_reservation" ON reservation FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- complaints
DROP POLICY IF EXISTS "anon_crud_complaints" ON complaints;
CREATE POLICY "anon_crud_complaints" ON complaints FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- menu_category
DROP POLICY IF EXISTS "anon_crud_menu_category" ON menu_category;
CREATE POLICY "anon_crud_menu_category" ON menu_category FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- drink_category
DROP POLICY IF EXISTS "anon_crud_drink_category" ON drink_category;
CREATE POLICY "anon_crud_drink_category" ON drink_category FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- drink
DROP POLICY IF EXISTS "anon_crud_drink" ON drink;
CREATE POLICY "anon_crud_drink" ON drink FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- facility
DROP POLICY IF EXISTS "anon_crud_facility" ON facility;
CREATE POLICY "anon_crud_facility" ON facility FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- menu
DROP POLICY IF EXISTS "anon_crud_menu" ON menu;
CREATE POLICY "anon_crud_menu" ON menu FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- service
DROP POLICY IF EXISTS "anon_crud_service" ON service;
CREATE POLICY "anon_crud_service" ON service FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- custom_eatable
DROP POLICY IF EXISTS "anon_crud_custom_eatable" ON custom_eatable;
CREATE POLICY "anon_crud_custom_eatable" ON custom_eatable FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- soup
DROP POLICY IF EXISTS "anon_crud_soup" ON soup;
CREATE POLICY "anon_crud_soup" ON soup FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- additive
DROP POLICY IF EXISTS "anon_crud_additive" ON additive;
CREATE POLICY "anon_crud_additive" ON additive FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- custom_ingredient
DROP POLICY IF EXISTS "anon_crud_custom_ingredient" ON custom_ingredient;
CREATE POLICY "anon_crud_custom_ingredient" ON custom_ingredient FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- custom_order
DROP POLICY IF EXISTS "anon_crud_custom_order" ON custom_order;
CREATE POLICY "anon_crud_custom_order" ON custom_order FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- custom_order_item
DROP POLICY IF EXISTS "anon_crud_custom_order_item" ON custom_order_item;
CREATE POLICY "anon_crud_custom_order_item" ON custom_order_item FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- 5. INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_custom_order_item_orderId
  ON custom_order_item("orderId");
