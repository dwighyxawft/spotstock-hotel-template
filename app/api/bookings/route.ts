export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { getDb, schema } from "@/lib/db";
import { eq, desc, sql, and, gte, lte, or, ilike } from "drizzle-orm";
import { spotstock } from "@/lib/spotstock";
import { syncPayment } from "@/lib/payments/syncPayment";

export async function GET(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = request.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit")) || 20));
  const status = sp.get("status") || "";
  const from = sp.get("from") || "";
  const to = sp.get("to") || "";
  const search = (sp.get("search") || "").trim();

  const db = getDb();
  const conditions = [];
  if (status) conditions.push(eq(schema.bookingRequests.localStatus, status));
  if (from) conditions.push(gte(schema.bookingRequests.createdAt, new Date(from)));
  if (to) conditions.push(lte(schema.bookingRequests.createdAt, new Date(`${to}T23:59:59`)));
  if (search) {
    conditions.push(
      or(
        ilike(schema.guests.name, `%${search}%`),
        ilike(schema.guests.email, `%${search}%`),
        ilike(schema.bookingRequests.externalReference, `%${search}%`)
      )!
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select({
      booking: schema.bookingRequests,
      guest: schema.guests,
      payment: schema.bookingPayments,
    })
    .from(schema.bookingRequests)
    .innerJoin(schema.guests, eq(schema.bookingRequests.guestId, schema.guests.id))
    .leftJoin(schema.bookingPayments, eq(schema.bookingPayments.bookingRequestId, schema.bookingRequests.id))
    .where(where)
    .orderBy(desc(schema.bookingRequests.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.bookingRequests)
    .innerJoin(schema.guests, eq(schema.bookingRequests.guestId, schema.guests.id))
    .where(where);

  return NextResponse.json(
    {
      bookings: rows.map((r) => ({
        id: r.booking.id,
        guestName: r.guest.name,
        guestEmail: r.guest.email,
        guestPhone: r.guest.phone,
        roomTypeName: r.booking.roomTypeName,
        checkIn: r.booking.checkIn,
        checkOut: r.booking.checkOut,
        nights: r.booking.nights,
        numberOfRooms: r.booking.numberOfRooms,
        amount: r.booking.amount,
        estimatedAmount: r.booking.estimatedAmount,
        currency: r.booking.currency,
        spotstockStatus: r.booking.spotstockStatus,
        spotstockBookingId: r.booking.spotstockBookingId,
        externalReference: r.booking.externalReference,
        reservationState: r.booking.reservationState,
        reservationExpiresAt: r.booking.reservationExpiresAt,
        adults: r.booking.adults,
        children: r.booking.children,
        localStatus: r.booking.localStatus,
        paymentStatus: r.payment?.localStatus ?? null,
        verifyStatus: r.payment?.spotstockVerifyStatus ?? null,
        advanceStatus: r.payment?.advanceStatus ?? null,
        automaticFailure: r.payment?.automaticFailure ?? null,
        reference: r.payment?.reference ?? null,
        channel: r.payment?.paystackChannel ?? null,
        lastError: r.booking.lastError,
        lastVerifyError: r.payment?.lastVerifyError ?? null,
        createdAt: r.booking.createdAt,
      })),
      total: count,
      page,
      hasMore: page * limit < count,
    },
    { status: 200 }
  );
}

/** Row actions: refresh from SpotStock, retry verification. */
export async function POST(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const action = body?.action;
  const id = body?.id;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = getDb();
  const [booking] = await db.select().from(schema.bookingRequests).where(eq(schema.bookingRequests.id, id));
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  if (action === "refresh") {
    if (!booking.spotstockBookingId) return NextResponse.json({ error: "Not yet submitted to SpotStock" }, { status: 400 });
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
          lastRefreshedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.bookingRequests.id, booking.id));
      return NextResponse.json({ success: true }, { status: 200 });
    } catch {
      return NextResponse.json({ error: "SpotStock refresh failed; try again shortly" }, { status: 502 });
    }
  }

  if (action === "cancel") {
    if (!booking.spotstockBookingId) {
      return NextResponse.json({ error: "Not yet submitted to SpotStock" }, { status: 400 });
    }
    const [payment] = await db
      .select()
      .from(schema.bookingPayments)
      .where(eq(schema.bookingPayments.bookingRequestId, booking.id));
    if (payment && payment.localStatus === "paid") {
      return NextResponse.json({ error: "Paid bookings cannot be cancelled online" }, { status: 400 });
    }
    if (booking.localStatus !== "pending_payment" && booking.localStatus !== "creating") {
      return NextResponse.json({ error: "Only pending, unpaid bookings can be cancelled" }, { status: 400 });
    }
    try {
      await spotstock.bookings.cancelBookingRequest(booking.spotstockBookingId);
      await db
        .update(schema.bookingRequests)
        .set({ localStatus: "cancelled", updatedAt: new Date() })
        .where(eq(schema.bookingRequests.id, booking.id));
      return NextResponse.json({ success: true }, { status: 200 });
    } catch {
      return NextResponse.json(
        { error: "The hotel system could not cancel this booking; contact the hotel" },
        { status: 502 }
      );
    }
  }

  if (action === "retry-verify") {
    const [payment] = await db
      .select()
      .from(schema.bookingPayments)
      .where(eq(schema.bookingPayments.bookingRequestId, booking.id));
    if (!payment) return NextResponse.json({ error: "No payment for this booking" }, { status: 400 });
    if (payment.localStatus !== "paid" || payment.spotstockVerifyStatus === "verified") {
      return NextResponse.json({ error: "Retry not applicable" }, { status: 400 });
    }
    await syncPayment(payment.reference);
    return NextResponse.json({ success: true }, { status: 200 });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
