export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllAdmins, createAdmin } from "@/lib/services/admin.service";
import { createAdminSchema } from "@/lib/dtos";

export async function GET(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const admins = await findAllAdmins();
    return NextResponse.json({ admins }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (auth.decoded?.role !== "superadmin") return NextResponse.json({ error: "Only superadmins can add admins" }, { status: 403 });
    const body = await request.json();
    const validated = createAdminSchema.parse(body);
    const admin = await createAdmin(validated);
    return NextResponse.json({ admin }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
