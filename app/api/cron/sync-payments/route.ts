export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { syncPayment, findUnverifiedPayments } from "@/lib/payments/syncPayment";

/** Protected cron: retry SpotStock verification for paid-but-unverified payments. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payments = await findUnverifiedPayments(20);
    for (const payment of payments) {
      await syncPayment(payment.reference);
    }
    return NextResponse.json({ success: true, synced: payments.length }, { status: 200 });
  } catch (error) {
    console.error("sync-payments cron failed");
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
