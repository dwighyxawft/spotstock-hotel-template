export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { updateFacilityImages } from "@/lib/services/facility.service";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const formData = await request.formData();
    const files: { buffer: Buffer; originalname: string }[] = [];
    for (const file of formData.getAll("images") as File[]) {
      if (file && file.size > 0) {
        files.push({ buffer: Buffer.from(await file.arrayBuffer()), originalname: file.name });
      }
    }
    const facility = await updateFacilityImages(params.id, files);
    return NextResponse.json({ facility }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
