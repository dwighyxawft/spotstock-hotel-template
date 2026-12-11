export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { findAllAdmins, createAdmin } from "@/lib/services/admin.service";
import { createAdminSchema } from "@/lib/dtos";

export async function GET(request: NextRequest) {
  try {
    const admins = await findAllAdmins();
    return NextResponse.json({ hasAdmin: admins.length > 0, count: admins.length }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message, hasAdmin: false }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admins = await findAllAdmins();
    if (admins.length > 0) {
      return NextResponse.json({ error: "Admin already exists. Setup is only allowed when no admins exist." }, { status: 403 });
    }
    const body = await request.json();
    const setupSecret = process.env.SETUP_SECRET;
    if (setupSecret && body.secret !== setupSecret) {
      return NextResponse.json({ error: "Invalid setup secret" }, { status: 403 });
    }
    const validated = createAdminSchema.parse(body);
    const admin = await createAdmin({ ...validated, role: "superadmin" });
    return NextResponse.json({ admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
