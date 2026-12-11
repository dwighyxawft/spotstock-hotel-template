export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllFeatures, createFeature } from "@/lib/services/feature.service";
import { createFeatureSchema } from "@/lib/dtos";

export async function GET(request: NextRequest) {
  try {
    const features = await findAllFeatures();
    return NextResponse.json({ features }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = createFeatureSchema.parse(body);
    const feature = await createFeature(validated);
    return NextResponse.json({ feature }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
