export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { updateTransactionStatus, findTransactionById } from "@/lib/services/transaction.service";
import { refundTransaction } from "@/lib/providers/paystack";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const transaction = await findTransactionById(params.id);
    if (!transaction) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });

    const db = getDb();
    const [reservation] = await db.select().from(schema.reservation).where(eq(schema.reservation.transactionId, Number(transaction.id)));

    if (reservation) {
      const checkInDate = new Date(reservation.checkInDate);
      const now = new Date();
      if (checkInDate.getTime() <= now.getTime()) {
        return NextResponse.json({ error: "Cannot refund a reservation whose check-in date has already passed" }, { status: 400 });
      }
    }

    if (transaction.transactionReference) {
      try {
        const refundResult = await refundTransaction(transaction.transactionReference, transaction.amount);
        if (!refundResult?.status) {
          return NextResponse.json({ error: "Paystack refund failed" }, { status: 400 });
        }
      } catch (err: any) {
        return NextResponse.json({ error: `Paystack refund error: ${err.message}` }, { status: 400 });
      }
    }

    const updated = await updateTransactionStatus(params.id, "refunded");
    return NextResponse.json({ transaction: updated }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
