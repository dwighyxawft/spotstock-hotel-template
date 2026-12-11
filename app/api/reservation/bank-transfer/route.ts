export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { createBankTransferReservation } from "@/lib/services/reservation.service";
import { createReservationSchema } from "@/lib/dtos";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = createReservationSchema.parse(body);
    const { reservation } = await createBankTransferReservation(validated);
    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
