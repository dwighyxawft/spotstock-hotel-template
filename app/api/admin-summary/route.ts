export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { getDb, schema } from "@/lib/db";
import { sql } from "drizzle-orm";

/** Dashboard counts: booking requests by local status, paid reservations, unverified payments, customers. */
export async function GET(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();

  const statusRows = await db
    .select({ localStatus: schema.bookingRequests.localStatus, count: sql<number>`count(*)::int` })
    .from(schema.bookingRequests)
    .groupBy(schema.bookingRequests.localStatus);

  const [{ paidPayments }] = await db
    .select({ paidPayments: sql<number>`count(*)::int` })
    .from(schema.bookingPayments)
    .where(sql`${schema.bookingPayments.localStatus} = 'paid'`);

  const [{ unverifiedPayments }] = await db
    .select({ unverifiedPayments: sql<number>`count(*)::int` })
    .from(schema.bookingPayments)
    .where(sql`${schema.bookingPayments.localStatus} = 'paid' AND ${schema.bookingPayments.spotstockVerifyStatus} <> 'verified'`);

  const [{ customers }] = await db
    .select({ customers: sql<number>`count(*)::int` })
    .from(schema.guests);

  const byStatus: Record<string, number> = {};
  let totalBookings = 0;
  for (const row of statusRows) {
    byStatus[row.localStatus] = row.count;
    totalBookings += row.count;
  }

  return NextResponse.json(
    {
      totalBookings,
      byStatus,
      paidPayments,
      unverifiedPayments,
      customers,
    },
    { status: 200 }
  );
}
