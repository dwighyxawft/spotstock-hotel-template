export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { handleChargeSuccess, handleRefundProcessed } from "@/lib/services/transaction.service";

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY || "";
    const rawBody = await request.text();
    const signature = request.headers.get("x-paystack-signature") || "";
    const hash = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
    const a = Buffer.from(hash);
    const b = Buffer.from(signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
    const event = JSON.parse(rawBody);
    if (event.event === "charge.success") {
      await handleChargeSuccess(event.data);
    } else if (event.event === "refund.processed") {
      await handleRefundProcessed(event.data);
    }
    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error: any) {
    const msg = error?.message || "";
    return NextResponse.json({ error: msg.includes("not found") ? "Not found" : "Webhook error" }, { status: msg.includes("not found") ? 404 : 400 });
  }
}
