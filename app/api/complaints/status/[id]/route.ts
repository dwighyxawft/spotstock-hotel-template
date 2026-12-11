export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { updateComplaintStatus } from "@/lib/services/complaint.service";
import { updateComplaintStatusSchema } from "@/lib/dtos";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateComplaintStatusSchema.parse(body);
    const complaint = await updateComplaintStatus(params.id, validated.status);
    if (!complaint) return NextResponse.json({ error: "Complaint not found" }, { status: 404 });
    return NextResponse.json({ complaint }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
