export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findFeatureById, updateFeature, deleteFeature } from "@/lib/services/feature.service";
import { updateFeatureSchema } from "@/lib/dtos";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const feature = await findFeatureById(params.id);
    if (!feature) return NextResponse.json({ error: "Feature not found" }, { status: 404 });
    return NextResponse.json({ feature }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateFeatureSchema.parse(body);
    const feature = await updateFeature(params.id, validated);
    return NextResponse.json({ feature }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await deleteFeature(params.id);
    return NextResponse.json({ message: "Feature deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
