export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyTransaction } from "@/lib/providers/paystack";
import { updateTransactionByReference } from "@/lib/services/transaction.service";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const reference = request.nextUrl.searchParams.get("reference");
    const orderType = request.nextUrl.searchParams.get("type");
    const orderId = request.nextUrl.searchParams.get("orderId");
    if (!reference) {
      return NextResponse.json({ error: "Missing reference parameter" }, { status: 400 });
    }

    const paystackResult = await verifyTransaction(reference);

    if (!paystackResult?.status || paystackResult?.data?.status !== "success") {
      return NextResponse.json({ error: "Payment not successful", verified: false }, { status: 200 });
    }

    const updatedTransaction = await updateTransactionByReference(reference, "paid");

    let reservationId = "";
    let customOrderId = "";
    if (updatedTransaction) {
      const db = getDb();
      const [reservation] = await db.select().from(schema.reservation).where(eq(schema.reservation.transactionId, Number(updatedTransaction.id)));
      reservationId = reservation?.id || "";

      if (!reservation) {
        const [customOrder] = await db.select().from(schema.customOrder).where(eq(schema.customOrder.transactionId, Number(updatedTransaction.id)));
        customOrderId = customOrder?.id || "";
        if (customOrder) {
          const { updateCustomOrderStatus, generatePickupCodeForOrder } = await import("@/lib/services/custom-order.service");
          await updateCustomOrderStatus(customOrder.id, "paid");
          await generatePickupCodeForOrder(customOrder.id);
        }
      }
    }

    return NextResponse.json({ verified: true, reservationId, customOrderId, orderType, orderId }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
