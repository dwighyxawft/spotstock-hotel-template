export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";

// The old reservation auto-checkout/reminder cron was removed with the legacy
// reservation system. Payment verification retries now live at
// /api/cron/sync-payments.

export async function GET(request: NextRequest) {
  return NextResponse.json({ success: true, message: "No scheduled tasks" }, { status: 200 });
}
