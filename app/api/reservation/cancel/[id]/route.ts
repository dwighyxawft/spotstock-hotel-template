export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { cancelReservation } from "@/lib/services/reservation.service";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const reservation = await cancelReservation(params.id);
    return NextResponse.json({ reservation }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
