/*
# Open Kitchen - Custom Order Schema

1. Purpose
   Creates tables for the "Open Kitchen" custom food ordering feature.
   Users can build custom meals by selecting eatables (swallow/rice), soups, additives (proteins), and ingredients.

2. New Tables
   - custom_eatable: eba, poundo yam, amala, fufu, white rice, jollof rice, spaghetti — measured in wraps or scoops
   - soup: egusi, obe ata, black soup, afang soup — price optional
   - additive: turkey, chicken laps, chicken breast, chicken wings, stock fish, smoked fish, eggs — has price
   - custom_ingredient: maggi, salt, onga — title only
   - custom_order: the assembled order with 1:1 relationship to transactions

3. Custom Order Flow
   - User selects eatable (1 only) + quantity → soup (multiple, +500 if 3+ free soups) → additives (multiple + quantity each) → ingredients (default or custom low/moderate/high)
   - Pay via Paystack or bank transfer
   - Status: pending → paid → ready_for_pickup → picked_up / cancelled
   - Pickup code generated on payment, verified at pickup
   - Emails sent on payment success and ready-for-pickup

4. Security
   - RLS enabled, anon + authenticated full access (admin auth via JWT in app code)
*/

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
  "orderDetails" jsonb NOT NULL,
  amount integer NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE custom_eatable ENABLE ROW LEVEL SECURITY;
ALTER TABLE soup ENABLE ROW LEVEL SECURITY;
ALTER TABLE additive ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_ingredient ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_order ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_crud_custom_eatable" ON custom_eatable;
CREATE POLICY "anon_crud_custom_eatable" ON custom_eatable FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_crud_soup" ON soup;
CREATE POLICY "anon_crud_soup" ON soup FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_crud_additive" ON additive;
CREATE POLICY "anon_crud_additive" ON additive FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_crud_custom_ingredient" ON custom_ingredient;
CREATE POLICY "anon_crud_custom_ingredient" ON custom_ingredient FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_crud_custom_order" ON custom_order;
CREATE POLICY "anon_crud_custom_order" ON custom_order FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);