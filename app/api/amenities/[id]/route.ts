export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAmenityById, updateAmenity, deleteAmenity } from "@/lib/services/amenity.service";
import { updateAmenitySchema } from "@/lib/dtos";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const amenity = await findAmenityById(params.id);
    if (!amenity) return NextResponse.json({ error: "Amenity not found" }, { status: 404 });
    return NextResponse.json({ amenity }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateAmenitySchema.parse(body);
    const amenity = await updateAmenity(params.id, validated);
    return NextResponse.json({ amenity }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await deleteAmenity(params.id);
    return NextResponse.json({ message: "Amenity deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
