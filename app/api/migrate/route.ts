export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { sql } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const secret = request.headers.get("x-migration-secret") || "";
    if (secret !== process.env.SETUP_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const db = getDb();

    // ── 1. admin ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS admin (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL,
      email varchar NOT NULL,
      password varchar NOT NULL,
      role varchar NOT NULL,
      "isActive" boolean DEFAULT true NOT NULL,
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    // ── 2. amenity ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS amenity (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL
    )`);

    // ── 3. feature ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS feature (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL,
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    // ── 4. room ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS room (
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
    )`);

    // ── 5. room join tables ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS room_amenities_amenity (
      "roomId" uuid NOT NULL REFERENCES room(id) ON DELETE CASCADE,
      "amenityId" uuid NOT NULL REFERENCES amenity(id) ON DELETE CASCADE,
      PRIMARY KEY ("roomId", "amenityId")
    )`);

    await db.execute(sql`CREATE TABLE IF NOT EXISTS room_features_feature (
      "roomId" uuid NOT NULL REFERENCES room(id) ON DELETE CASCADE,
      "featureId" uuid NOT NULL REFERENCES feature(id) ON DELETE CASCADE,
      PRIMARY KEY ("roomId", "featureId")
    )`);

    // ── 6. transactions ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS transactions (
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
    )`);

    // ── 7. reservation ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS reservation (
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
    )`);

    // ── 8. complaints ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS complaints (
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
    )`);

    // ── 9. menu_category ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS menu_category (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL,
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    // ── 10. drink_category ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS drink_category (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL,
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    // ── 11. drink ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS drink (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      title varchar NOT NULL,
      description varchar NOT NULL,
      price numeric(10,2) NOT NULL,
      "imageUrl" varchar,
      "categoryId" uuid REFERENCES drink_category(id),
      availability varchar NOT NULL DEFAULT 'available',
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    // ── 12. facility ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS facility (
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
    )`);

    // ── 13. menu ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS menu (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      title varchar NOT NULL,
      description varchar NOT NULL,
      price numeric(10,2) NOT NULL,
      "imageUrl" varchar,
      "categoryId" uuid REFERENCES menu_category(id),
      availability varchar NOT NULL DEFAULT 'available',
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    // ── 14. service ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS service (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      title varchar NOT NULL,
      description text,
      "isAvailable" boolean DEFAULT true NOT NULL,
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    // ── Ensure columns exist on tables that may have been created earlier ──
    // menu additions
    await db.execute(sql`ALTER TABLE menu ADD COLUMN IF NOT EXISTS "categoryId" uuid REFERENCES menu_category(id)`);
    await db.execute(sql`ALTER TABLE menu ADD COLUMN IF NOT EXISTS availability varchar NOT NULL DEFAULT 'available'`);
    // drink additions
    await db.execute(sql`ALTER TABLE drink ADD COLUMN IF NOT EXISTS "categoryId" uuid REFERENCES drink_category(id)`);
    await db.execute(sql`ALTER TABLE drink ADD COLUMN IF NOT EXISTS availability varchar NOT NULL DEFAULT 'available'`);
    // reservation additions
    await db.execute(sql`ALTER TABLE reservation ADD COLUMN IF NOT EXISTS "checkinToken" varchar`);
    await db.execute(sql`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS status varchar NOT NULL DEFAULT 'unresolved'`);
    await db.execute(sql`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS responses text[] DEFAULT '{}'`);

    // ── 9. Open Kitchen: Custom Order Tables ──
    await db.execute(sql`CREATE TABLE IF NOT EXISTS custom_eatable (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL,
      "measuredIn" varchar NOT NULL,
      "pricePerMeasurement" numeric(10,2) NOT NULL,
      image varchar,
      availability varchar NOT NULL DEFAULT 'available',
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    await db.execute(sql`CREATE TABLE IF NOT EXISTS soup (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL,
      image varchar,
      price numeric(10,2),
      availability varchar NOT NULL DEFAULT 'available',
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    await db.execute(sql`CREATE TABLE IF NOT EXISTS additive (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      name varchar NOT NULL,
      image varchar,
      price numeric(10,2) NOT NULL,
      availability varchar NOT NULL DEFAULT 'available',
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    await db.execute(sql`CREATE TABLE IF NOT EXISTS custom_ingredient (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      title varchar NOT NULL,
      "createdAt" timestamp DEFAULT now() NOT NULL,
      "updatedAt" timestamp DEFAULT now() NOT NULL
    )`);

    await db.execute(sql`CREATE TABLE IF NOT EXISTS custom_order (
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
    )`);

    await db.execute(sql`CREATE TABLE IF NOT EXISTS custom_order_item (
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
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_custom_order_item_orderId ON custom_order_item("orderId")`);
    await db.execute(sql`ALTER TABLE custom_order DROP COLUMN IF EXISTS "orderDetails"`);

    // ── Data migration: confirmed → paid_not_checked_in ──
    await db.execute(sql`UPDATE reservation SET status = 'paid_not_checked_in' WHERE status = 'confirmed'`);

    return NextResponse.json({ success: true, message: "Full schema migration applied successfully" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
