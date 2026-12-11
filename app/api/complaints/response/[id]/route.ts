export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { sendComplaintResponse } from "@/lib/services/complaint.service";
import { complaintResponseSchema } from "@/lib/dtos";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = complaintResponseSchema.parse(body);
    const complaint = await sendComplaintResponse(params.id, validated.response);
    return NextResponse.json({ complaint }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
