/*
# Replace JSON orderDetails with relational custom_order_item table

## What changes
The previous custom_order table stored the entire order contents (eatable, soups, additives, ingredients) as a single JSONB blob in an `orderDetails` column. This migration replaces that with a proper relational structure so order items have real foreign-key relationships to the eatable, soup, additive, and custom_ingredient tables.

## New Tables
1. `custom_order_item` — one row per item in a custom order
   - `id` (uuid PK)
   - `orderId` (uuid FK → custom_order.id ON DELETE CASCADE) — which order this item belongs to
   - `itemType` (varchar) — 'eatable' | 'soup' | 'additive' | 'ingredient' — which entity this row references
   - `eatableId` (uuid FK → custom_eatable.id, nullable) — set when itemType = 'eatable'
   - `soupId` (uuid FK → soup.id, nullable) — set when itemType = 'soup'
   - `additiveId` (uuid FK → additive.id, nullable) — set when itemType = 'additive'
   - `ingredientId` (uuid FK → custom_ingredient.id, nullable) — set when itemType = 'ingredient'
   - `quantity` (integer) — how many of this item (e.g. 2 wraps, 3 soups)
   - `level` (varchar, nullable) — for ingredients: 'low' | 'moderate' | 'high'
   - `priceAtOrderTime` (numeric) — unit price captured at the time of ordering (so historical orders stay correct even if menu prices change)
   - `createdAt` (timestamp)

## Modified Tables
- `custom_order`: drops the `orderDetails` JSONB column (replaced by the relational table above)

## Security
- No RLS changes (this app uses an admin-auth pattern via JWT middleware, not Supabase auth — the API routes handle authorization)

## Important Notes
1. Exactly one of eatableId/soupId/additiveId/ingredientId is set per row (the others are null), determined by `itemType`.
2. `priceAtOrderTime` captures the price when the order was placed so historical orders remain accurate even if item prices change later.
3. The `ingredientMode` ('default' | 'custom') is NOT stored per-item; it's implicit: if no rows with itemType='ingredient' exist, the order used default seasoning.
*/

-- 1. Create the new relational table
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

-- 2. Add an index for fast lookup by order
CREATE INDEX IF NOT EXISTS idx_custom_order_item_orderId ON custom_order_item("orderId");

-- 3. Drop the old JSONB column from custom_order (data is being replaced by the relational table)
ALTER TABLE custom_order DROP COLUMN IF EXISTS "orderDetails";
