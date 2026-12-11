export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findTransactionById, deleteTransaction, updateTransactionStatus, confirmTransactionPaid } from "@/lib/services/transaction.service";
import { updateTransactionSchema } from "@/lib/dtos";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const transaction = await findTransactionById(params.id);
    if (!transaction) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    return NextResponse.json({ transaction }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateTransactionSchema.parse(body);

    // If status is being set to "paid", use confirmTransactionPaid which prevents reverting
    if (validated.status === "paid") {
      const transaction = await confirmTransactionPaid(params.id);
      if (!transaction) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
      return NextResponse.json({ transaction }, { status: 200 });
    }

    const transaction = await updateTransactionStatus(params.id, validated.status);
    if (!transaction) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    return NextResponse.json({ transaction }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await deleteTransaction(params.id);
    return NextResponse.json({ message: "Transaction deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
