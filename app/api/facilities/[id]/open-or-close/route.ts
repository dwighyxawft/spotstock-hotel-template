export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findFacilityById, updateFacility } from "@/lib/services/facility.service";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const facility = await findFacilityById(params.id);
    if (!facility) return NextResponse.json({ error: "Facility not found" }, { status: 404 });
    const updated = await updateFacility(params.id, { name: facility.name });
    return NextResponse.json({ facility: updated }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
