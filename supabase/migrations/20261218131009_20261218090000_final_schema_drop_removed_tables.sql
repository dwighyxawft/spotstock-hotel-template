-- Final schema: drop removed room-management tables, add staffPaymentEmailSentAt.
-- Idempotent; safe on databases where some changes are already applied.

-- 1. Columns that must exist
ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS "staffPaymentEmailSentAt" timestamp;

-- 2. Tables removed by the SpotStock restructure (children before parents)
DROP TABLE IF EXISTS room_type_media;
DROP TABLE IF EXISTS reservation;
DROP TABLE IF EXISTS room_amenities_amenity;
DROP TABLE IF EXISTS room_features_feature;
DROP TABLE IF EXISTS room;
DROP TABLE IF EXISTS amenity;
DROP TABLE IF EXISTS feature;
DROP TABLE IF EXISTS facility;
DROP TABLE IF EXISTS service;
