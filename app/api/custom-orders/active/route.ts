export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { findActiveCustomOrders } from "@/lib/services/custom-order.service";

export async function GET() {
  try {
    const orders = await findActiveCustomOrders();
    return NextResponse.json({ orders }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
