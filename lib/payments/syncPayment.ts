import "server-only";
import { getDb, schema } from "@/lib/db";
import { eq, and, sql } from "drizzle-orm";
import { spotstock } from "@/lib/spotstock";
import { isSpotStockError } from "@/lib/spotstock/errors";

/**
 * A successful SpotStock verify does NOT mean staff confirmed the room.
 * Check advance_status and automatic_failure: automatic confirmation depends
 * on the hotel's SpotStock settings. We only record payment status locally.
 * We do NOT record check-in or check-out anywhere.
 */
export async function syncPayment(reference: string): Promise<void> {
  const db = getDb();
  const [payment] = await db
    .select()
    .from(schema.bookingPayments)
    .where(eq(schema.bookingPayments.reference, reference));
  if (!payment) return;

  const [booking] = await db
    .select()
    .from(schema.bookingRequests)
    .where(eq(schema.bookingRequests.id, payment.bookingRequestId));

  // Refresh booking status from SpotStock, throttled to at most once per 15s
  // per booking (SpotStock allows only 60 requests/minute for the whole app).
  if (booking?.spotstockBookingId) {
    const last = booking.lastRefreshedAt?.getTime() ?? 0;
    if (Date.now() - last > 15_000) {
      try {
        const remote = await spotstock.bookings.getBookingRequest(booking.spotstockBookingId);
        await db
          .update(schema.bookingRequests)
          .set({
            spotstockStatus: remote.status,
            amount: remote.amount,
            currency: remote.currency,
            reservationState: remote.reservation?.state ?? null,
            reservationExpiresAt: remote.reservation?.expires_at ? new Date(remote.reservation.expires_at) : null,
            submittedAt: remote.submitted_at ? new Date(remote.submitted_at) : booking.submittedAt,
            lastRefreshedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.bookingRequests.id, booking.id));
      } catch (error) {
        console.error(`Booking refresh failed for ${booking.externalReference}: status ${(error as any)?.status ?? "unknown"}`);
      }
    }
  }

  if (payment.spotstockVerifyStatus === "verified") return;

  try {
    const verified = await spotstock.payments.verifyPayment(reference);
    // A successful verify does NOT mean staff confirmed the room; the fields
    // below (advanceStatus, automaticFailure) carry that meaning for staff.
    await db
      .update(schema.bookingPayments)
      .set({
        spotstockVerifyStatus: "verified",
        receiptStatus: verified.receipt_status,
        advanceStatus: verified.advance_status ?? null,
        automaticFailure: verified.automatic_failure,
        settlementStatus: verified.settlement_status,
        exception: verified.exception,
        verifyAttempts: sql`${schema.bookingPayments.verifyAttempts} + 1`,
        lastVerifiedAt: new Date(),
        lastVerifyError: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.bookingPayments.id, payment.id));
  } catch (error) {
    // Never undo the local paid status because SpotStock failed to verify.
    const status = isSpotStockError(error) ? error.status : 0;
    await db
      .update(schema.bookingPayments)
      .set({
        spotstockVerifyStatus: "failed",
        lastVerifyError: status === 429 ? "Rate limited; retry later" : "Verification temporarily unavailable",
        verifyAttempts: sql`${schema.bookingPayments.verifyAttempts} + 1`,
        lastVerifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.bookingPayments.id, payment.id));
    console.error(`Payment verify failed for ${reference}: status ${status}`);
  }
}

/** Payments that are locally paid but not yet verified in SpotStock. */
export async function findUnverifiedPayments(limit = 20) {
  const db = getDb();
  return db
    .select()
    .from(schema.bookingPayments)
    .where(and(eq(schema.bookingPayments.localStatus, "paid"), sql`${schema.bookingPayments.spotstockVerifyStatus} != 'verified'`))
    .limit(limit);
}
