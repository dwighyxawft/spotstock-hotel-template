/*
# SpotStock phase: drop guest accounts + facility/service tables; add room_type_media

1. Dropped tables
- `users`, `email_verification_codes` (guest accounts are not part of this phase).
- `facility`, `service` (facilities and services now come from SpotStock).
- Also drops `room`, `amenity`, `feature`, `room_amenities_amenity`,
  `room_features_feature` if they still exist from an earlier state.

2. Modified tables
- `reservation`: ensures the foreign key to `room` is dropped and `roomId` is a
  nullable legacy column (idempotent re-check).

3. New tables
- `room_type_media`: local photos for SpotStock room types. One row per SpotStock
  room type id (`spotstockRoomTypeId`, integer, unique) with an `images` text
  array of Cloudinary URLs.

4. Security
- RLS enabled on `room_type_media` with deny-by-default (no public policies);
  all access goes through server-side code.
- Grants: SELECT, INSERT, UPDATE, DELETE on `room_type_media` to `service_role`
  (server-only access; anon and authenticated get nothing).

5. Notes
- Idempotent: safe to re-run (IF EXISTS / IF NOT EXISTS throughout).
- `reservation`, `transactions`, `custom_order`, `custom_order_item` and all
  menu/drink/complaint tables are intentionally kept.
*/

-- 1. Loosen reservation.roomId (before dropping room, if still present)
ALTER TABLE reservation DROP CONSTRAINT IF EXISTS "reservation_roomId_fkey";
ALTER TABLE reservation ALTER COLUMN "roomId" DROP NOT NULL;

-- 2. Drop removed tables
DROP TABLE IF EXISTS room_amenities_amenity;
DROP TABLE IF EXISTS room_features_feature;
DROP TABLE IF EXISTS room;
DROP TABLE IF EXISTS amenity;
DROP TABLE IF EXISTS feature;
DROP TABLE IF EXISTS facility;
DROP TABLE IF EXISTS service;
DROP TABLE IF EXISTS email_verification_codes;
DROP TABLE IF EXISTS users;

-- 3. Local room photos for SpotStock room types
CREATE TABLE IF NOT EXISTS room_type_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "spotstockRoomTypeId" integer NOT NULL UNIQUE,
  images text[] DEFAULT '{}' NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- 4. Lock down
ALTER TABLE room_type_media ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON room_type_media TO service_role;
