export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { getDb, schema } from "@/lib/db";
import { eq, desc, sql, and, or, ilike } from "drizzle-orm";
import { syncPayment } from "@/lib/payments/syncPayment";

/**
 * Admin "Reservations" = reservation PAYMENTS: booking_payments joined to
 * booking_requests and guests. No check-in or check-out data exists anywhere.
 */
export async function GET(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = request.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit")) || 20));
  const paymentStatus = sp.get("paymentStatus") || "";
  const verifyStatus = sp.get("verifyStatus") || "";
  const search = (sp.get("search") || "").trim();

  const db = getDb();
  const conditions = [];
  if (paymentStatus) conditions.push(eq(schema.bookingPayments.localStatus, paymentStatus));
  if (verifyStatus) conditions.push(eq(schema.bookingPayments.spotstockVerifyStatus, verifyStatus));
  if (search) {
    conditions.push(
      or(
        ilike(schema.bookingPayments.reference, `%${search}%`),
        ilike(schema.guests.name, `%${search}%`),
        ilike(schema.guests.email, `%${search}%`)
      )!
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select({
      payment: schema.bookingPayments,
      booking: schema.bookingRequests,
      guest: schema.guests,
    })
    .from(schema.bookingPayments)
    .innerJoin(schema.bookingRequests, eq(schema.bookingPayments.bookingRequestId, schema.bookingRequests.id))
    .innerJoin(schema.guests, eq(schema.bookingRequests.guestId, schema.guests.id))
    .where(where)
    .orderBy(desc(schema.bookingPayments.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.bookingPayments)
    .innerJoin(schema.bookingRequests, eq(schema.bookingPayments.bookingRequestId, schema.bookingRequests.id))
    .innerJoin(schema.guests, eq(schema.bookingRequests.guestId, schema.guests.id))
    .where(where);

  return NextResponse.json(
    {
      payments: rows.map((r) => ({
        id: r.payment.id,
        reference: r.payment.reference,
        guestName: r.guest.name,
        guestEmail: r.guest.email,
        roomTypeName: r.booking.roomTypeName,
        checkIn: r.booking.checkIn,
        checkOut: r.booking.checkOut,
        amountMinor: r.payment.amountMinor,
        currency: r.payment.currency,
        localStatus: r.payment.localStatus,
        paidAt: r.payment.paidAt,
        channel: r.payment.paystackChannel,
        verifyStatus: r.payment.spotstockVerifyStatus,
        receiptStatus: r.payment.receiptStatus,
        advanceStatus: r.payment.advanceStatus,
        automaticFailure: r.payment.automaticFailure,
        settlementStatus: r.payment.settlementStatus,
        verifyAttempts: r.payment.verifyAttempts,
        lastVerifyError: r.payment.lastVerifyError,
        createdAt: r.payment.createdAt,
      })),
      total: count,
      page,
      hasMore: page * limit < count,
    },
    { status: 200 }
  );
}

/** Retry verification for one payment. */
export async function POST(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const id = body?.id;
  const action = body?.action;
  if (!id || action !== "retry-verify") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const db = getDb();
  const [payment] = await db.select().from(schema.bookingPayments).where(eq(schema.bookingPayments.id, id));
  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  if (payment.localStatus !== "paid" || payment.spotstockVerifyStatus === "verified") {
    return NextResponse.json({ error: "Retry not applicable" }, { status: 400 });
  }

  await syncPayment(payment.reference);
  return NextResponse.json({ success: true }, { status: 200 });
}
