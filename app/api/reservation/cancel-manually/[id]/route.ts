export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { cancelReservationManually } from "@/lib/services/reservation.service";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const reservation = await cancelReservationManually(params.id);
    return NextResponse.json({ reservation }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
