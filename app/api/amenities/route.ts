export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllAmenities, createAmenity } from "@/lib/services/amenity.service";
import { createAmenitySchema } from "@/lib/dtos";

export async function GET(request: NextRequest) {
  try {
    const amenities = await findAllAmenities();
    return NextResponse.json({ amenities }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = createAmenitySchema.parse(body);
    const amenity = await createAmenity(validated);
    return NextResponse.json({ amenity }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
