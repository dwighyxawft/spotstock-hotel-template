import "server-only";
import { randomUUID } from "crypto";
import { getDb, schema } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { isSpotStockError } from "@/lib/spotstock/errors";
import { onboardCustomer } from "@/lib/spotstock/customers";
import { normalizeName, normalizeEmail, normalizePhone } from "./normalize";

export type Guest = typeof schema.guests.$inferSelect;

export const GUEST_CONFLICT_MESSAGE =
  "We couldn't process your booking automatically. Please contact the hotel.";
const GUEST_FAILED_MESSAGE =
  "We couldn't process your booking automatically. Please try again shortly.";

/**
 * Find or create the guest for this identity. A guest is reused only when
 * email, phone AND nameKey all match; any difference means a new guest row
 * with a new SpotStock subject. INSERT ... ON CONFLICT DO NOTHING then SELECT
 * keeps simultaneous requests from creating duplicates.
 */
export async function resolveGuest(input: {
  name: string;
  email: string;
  phone: string;
}): Promise<Guest> {
  const { name, nameKey } = normalizeName(input.name);
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);

  const db = getDb();

  const [existing] = await db
    .select()
    .from(schema.guests)
    .where(and(eq(schema.guests.email, email), eq(schema.guests.phone, phone), eq(schema.guests.nameKey, nameKey)));
  if (existing) return existing;

  await db
    .insert(schema.guests)
    .values({
      name,
      nameKey,
      email,
      phone,
      spotstockSubject: randomUUID(),
    })
    .onConflictDoNothing();

  const [guest] = await db
    .select()
    .from(schema.guests)
    .where(and(eq(schema.guests.email, email), eq(schema.guests.phone, phone), eq(schema.guests.nameKey, nameKey)));
  if (!guest) throw new Error("Could not create guest record");
  return guest;
}

/**
 * Link the guest to SpotStock (idempotent). On 409 the guest is marked
 * 'conflict' and is NOT retried automatically; on other provider failures the
 * guest is marked 'failed' and may retry. Stored error messages are always
 * short and sanitized — never raw response bodies or secrets.
 */
export async function ensureGuestLinked(guest: Guest): Promise<Guest> {
  if (guest.spotstockStatus === "linked") return guest;

  const db = getDb();
  try {
    await onboardCustomer({
      customer_subject: guest.spotstockSubject,
      name: guest.name,
      email: guest.email,
      phone: guest.phone,
    });
    const [updated] = await db
      .update(schema.guests)
      .set({ spotstockStatus: "linked", spotstockLinkedAt: new Date(), spotstockLastError: null, updatedAt: new Date() })
      .where(eq(schema.guests.id, guest.id))
      .returning();
    return updated;
  } catch (error) {
    const conflict = isSpotStockError(error) && error.status === 409;
    const [updated] = await db
      .update(schema.guests)
      .set({
        spotstockStatus: conflict ? "conflict" : "failed",
        spotstockLastError: conflict ? GUEST_CONFLICT_MESSAGE : GUEST_FAILED_MESSAGE,
        updatedAt: new Date(),
      })
      .where(eq(schema.guests.id, guest.id))
      .returning();
    console.error(`Guest link failed for guest ${guest.id}: ${conflict ? "conflict" : "provider error"}`);
    return updated;
  }
}
