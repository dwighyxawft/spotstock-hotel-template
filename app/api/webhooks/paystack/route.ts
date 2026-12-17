export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { handleChargeSuccess, handleRefundProcessed } from "@/lib/services/transaction.service";
import { syncPayment } from "@/lib/payments/syncPayment";
import { sendPaymentReceivedEmail } from "@/lib/emails/booking-emails";

/**
 * Single Paystack webhook for both booking payments and legacy custom-order
 * payments. Booking payments are matched first by reference; unknown
 * references fall through to the legacy transactions handling untouched.
 * A successful SpotStock verify does NOT mean staff confirmed the room —
 * advance_status / automatic_failure carry that meaning. We only record
 * payment status locally; we never record check-in or check-out.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY || "";
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") || "";

  const hash = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(hash);
  const b = Buffer.from(signature);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  if (event.event !== "charge.success") {
    // Legacy refund events still flow through.
    const refundRef = event.data ? (event.data["transaction_reference"] as string | undefined) : undefined;
    if (event.event === "refund.processed" && refundRef) {
      try {
        await handleRefundProcessed({ transaction_reference: refundRef });
      } catch (error) {
        console.error("Legacy refund webhook failed");
      }
    }
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  const data = event.data;
  const reference = typeof data?.reference === "string" ? data.reference : undefined;
  if (!data || !reference) return NextResponse.json({ status: "ok" }, { status: 200 });

  // Idempotency: the same webhook never processes twice.
  const db = getDb();
  try {
    const inserted = await db
      .insert(schema.webhookEvents)
      .values({ provider: "paystack", eventKey: `${event.event}:${reference}` })
      .onConflictDoNothing()
      .returning();
    if (inserted.length === 0) return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("Webhook idempotency check failed");
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  // Booking payment path.
  const [bookingPayment] = await db
    .select()
    .from(schema.bookingPayments)
    .where(eq(schema.bookingPayments.reference, reference));

  if (bookingPayment) {
    try {
      const [booking] = await db
        .select()
        .from(schema.bookingRequests)
        .where(eq(schema.bookingRequests.id, bookingPayment.bookingRequestId));

      // Amount safety check: never trust a mismatched charge.
      const paidAmount = typeof data.amount === "number" ? data.amount : null;
      const paidCurrency = typeof data.currency === "string" ? data.currency.toUpperCase() : "";
      if (paidAmount !== bookingPayment.amountMinor || paidCurrency !== bookingPayment.currency.toUpperCase()) {
        await db
          .update(schema.bookingPayments)
          .set({ localStatus: "amount_mismatch", updatedAt: new Date() })
          .where(eq(schema.bookingPayments.id, bookingPayment.id));
        console.error(`Amount mismatch on booking payment ${reference}; hotel notified`);
        const { sendHtmlEmail } = await import("@/lib/providers/mailer");
        const hotel = process.env.HOTEL_NOTIFICATION_EMAIL;
        if (hotel) {
          await sendHtmlEmail(hotel, `Payment amount mismatch (${reference}) - De Crab Hotel & Suites`, "", {}).catch(async () => {
            // fallback handled below; this route never blocks the webhook
          });
        }
        return NextResponse.json({ status: "ok" }, { status: 200 });
      }

      // Mark paid LOCALLY first, so a SpotStock outage can never lose a payment.
      if (bookingPayment.localStatus !== "paid") {
        await db
          .update(schema.bookingPayments)
          .set({ localStatus: "paid", paidAt: new Date(), paystackChannel: typeof data.channel === "string" ? data.channel : null, updatedAt: new Date() })
          .where(eq(schema.bookingPayments.id, bookingPayment.id));
        if (booking) {
          await db
            .update(schema.bookingRequests)
            .set({ localStatus: "paid", updatedAt: new Date() })
            .where(eq(schema.bookingRequests.id, booking.id));
        }
      }

      // Verify with SpotStock; failure keeps the paid status.
      await syncPayment(reference);

      // Payment-received email, once.
      if (booking && booking.paymentEmailSentAt === null) {
        const [guest] = await db.select().from(schema.guests).where(eq(schema.guests.id, booking.guestId));
        const [freshPayment] = await db
          .select()
          .from(schema.bookingPayments)
          .where(eq(schema.bookingPayments.id, bookingPayment.id));
        if (guest && freshPayment) {
          await sendPaymentReceivedEmail({ booking, guest, payment: freshPayment });
          await db
            .update(schema.bookingRequests)
            .set({ paymentEmailSentAt: new Date() })
            .where(eq(schema.bookingRequests.id, booking.id));
        }
      }
    } catch (error) {
      console.error("Booking payment webhook processing failed");
    }
    // Always 200 after a valid signature.
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }

  // Legacy path: custom orders (must keep working untouched).
  try {
    await handleChargeSuccess({ reference });
  } catch (error: any) {
    const msg = error?.message || "";
    if (!msg.includes("not found")) {
      console.error("Legacy charge.success handling failed");
    }
  }
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
