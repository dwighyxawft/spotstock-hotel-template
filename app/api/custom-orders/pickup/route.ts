export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { pickupCustomOrder } from "@/lib/services/custom-order.service";
import { pickupSchema } from "@/lib/dtos";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = pickupSchema.parse(body);
    const { id } = body;
    if (!id) return NextResponse.json({ error: "Order ID is required" }, { status: 400 });
    const order = await pickupCustomOrder(id, validated.pickupCode);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order, message: "Pickup confirmed! Your order is now completed." }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
