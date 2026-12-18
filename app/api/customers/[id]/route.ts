export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { getDb, schema } from "@/lib/db";
import { eq, desc } from "drizzle-orm";

/** Customer detail: guest + their booking requests and payments. */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const [guest] = await db.select().from(schema.guests).where(eq(schema.guests.id, params.id));
  if (!guest) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const bookings = await db
    .select({ booking: schema.bookingRequests, payment: schema.bookingPayments })
    .from(schema.bookingRequests)
    .leftJoin(schema.bookingPayments, eq(schema.bookingPayments.bookingRequestId, schema.bookingRequests.id))
    .where(eq(schema.bookingRequests.guestId, guest.id))
    .orderBy(desc(schema.bookingRequests.createdAt));

  return NextResponse.json(
    {
      customer: {
        id: guest.id,
        name: guest.name,
        nameKey: guest.nameKey,
        email: guest.email,
        phone: guest.phone,
        spotstockSubject: guest.spotstockSubject,
        spotstockStatus: guest.spotstockStatus,
        spotstockLinkedAt: guest.spotstockLinkedAt,
        spotstockLastError: guest.spotstockLastError,
        createdAt: guest.createdAt,
      },
      bookings: bookings.map((r) => ({
        id: r.booking.id,
        publicToken: r.booking.publicToken,
        roomTypeName: r.booking.roomTypeName,
        checkIn: r.booking.checkIn,
        checkOut: r.booking.checkOut,
        nights: r.booking.nights,
        numberOfRooms: r.booking.numberOfRooms,
        amount: r.booking.amount,
        estimatedAmount: r.booking.estimatedAmount,
        currency: r.booking.currency,
        localStatus: r.booking.localStatus,
        spotstockStatus: r.booking.spotstockStatus,
        externalReference: r.booking.externalReference,
        paymentStatus: r.payment?.localStatus ?? null,
        paymentReference: r.payment?.reference ?? null,
        verifyStatus: r.payment?.spotstockVerifyStatus ?? null,
        createdAt: r.booking.createdAt,
      })),
    },
    { status: 200 }
  );
}
