export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findFacilityById, updateFacility, deleteFacility } from "@/lib/services/facility.service";
import { updateFacilitySchema } from "@/lib/dtos";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const facility = await findFacilityById(params.id);
    if (!facility) return NextResponse.json({ error: "Facility not found" }, { status: 404 });
    return NextResponse.json({ facility }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateFacilitySchema.parse(body);
    const facility = await updateFacility(params.id, validated);
    return NextResponse.json({ facility }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await deleteFacility(params.id);
    return NextResponse.json({ message: "Facility deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
