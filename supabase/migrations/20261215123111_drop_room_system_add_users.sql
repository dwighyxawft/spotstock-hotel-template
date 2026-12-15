/*
# Drop old room system; add guest users + email verification codes

1. Dropped tables
- `room`, `amenity`, `feature`, `room_amenities_amenity`, `room_features_feature`
  (room types, rates and availability now come from the SpotStock integration).

2. Modified tables
- `reservation`: dropped the foreign key to `room`; `roomId` is now a nullable
  legacy column kept so historical reservations still load.

3. New tables
- `users`: guest accounts (separate from `admin`). Stores name, lowercase email,
  optional digits-only phone, argon2 password hash, email verification state and
  SpotStock link state (subject, status, linked-at, last error).
- `email_verification_codes`: single-use hashed 6-digit codes, 10-minute expiry,
  attempt counter and used-at timestamp; cascade-deletes with the user.

4. Security
- RLS enabled on both new tables with deny-by-default (no public policies):
  all access goes through server-side code using the privileged connection.
- Grants: SELECT/INSERT/UPDATE on both tables restricted to `service_role`
  (server-only access; anon and authenticated get nothing).

5. Notes
- Idempotent: safe to re-run (IF EXISTS / IF NOT EXISTS throughout).
- The `reservation`, `transactions`, `custom_order` and `custom_order_item`
  tables are intentionally kept until the next phase.
*/

-- 1. Loosen reservation.roomId to a nullable legacy column (before dropping room)
ALTER TABLE reservation DROP CONSTRAINT IF EXISTS "reservation_roomId_fkey";
ALTER TABLE reservation ALTER COLUMN "roomId" DROP NOT NULL;

-- 2. Drop room-related tables
DROP TABLE IF EXISTS room_amenities_amenity;
DROP TABLE IF EXISTS room_features_feature;
DROP TABLE IF EXISTS room;
DROP TABLE IF EXISTS amenity;
DROP TABLE IF EXISTS feature;

-- 3. Guest accounts
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  name varchar NOT NULL,
  email varchar NOT NULL UNIQUE,
  phone varchar(32),
  "passwordHash" varchar NOT NULL,
  "emailVerified" boolean DEFAULT false NOT NULL,
  "emailVerifiedAt" timestamp,
  "spotstockCustomerSubject" varchar(100) UNIQUE,
  "spotstockStatus" varchar DEFAULT 'not_linked' NOT NULL,
  "spotstockLinkedAt" timestamp,
  "spotstockLastError" varchar,
  "isActive" boolean DEFAULT true NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS email_verification_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "userId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "codeHash" varchar NOT NULL,
  "expiresAt" timestamp NOT NULL,
  attempts integer DEFAULT 0 NOT NULL,
  "usedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS email_verification_codes_userId_idx ON email_verification_codes ("userId");

-- 4. Lock down
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_verification_codes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON users TO service_role;
GRANT SELECT, INSERT, UPDATE ON email_verification_codes TO service_role;
