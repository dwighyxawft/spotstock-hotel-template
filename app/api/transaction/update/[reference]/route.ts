export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { updateTransactionByReference } from "@/lib/services/transaction.service";

export async function POST(request: NextRequest, { params }: { params: { reference: string } }) {
  try {
    const transaction = await updateTransactionByReference(params.reference, "paid");
    return NextResponse.json({ transaction }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
