export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { updateCustomOrderStatus, generatePickupCodeForOrder } from "@/lib/services/custom-order.service";
import { updateCustomOrderStatusSchema } from "@/lib/dtos";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateCustomOrderStatusSchema.parse(body);
    const order = await updateCustomOrderStatus(params.id, validated.status);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    // When marking as paid, generate pickup code (if not already set)
    if (validated.status === "paid") {
      await generatePickupCodeForOrder(params.id);
    }

    // When marking as ready for pickup, generate pickup code if missing and send email
    if (validated.status === "ready_for_pickup") {
      await generatePickupCodeForOrder(params.id);
    }

    return NextResponse.json({ order }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
