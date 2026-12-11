export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAdminById, updateAdmin, deleteAdmin } from "@/lib/services/admin.service";
import { updateAdminSchema } from "@/lib/dtos";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const admin = await findAdminById(params.id);
    if (!admin) return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    return NextResponse.json({ admin }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateAdminSchema.parse(body);
    const admin = await updateAdmin(params.id, validated);
    return NextResponse.json({ admin }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (auth.decoded?.role !== "superadmin") return NextResponse.json({ error: "Only superadmins can delete admins" }, { status: 403 });

    const admin = await findAdminById(params.id);
    if (!admin) return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    if (admin.role === "superadmin") return NextResponse.json({ error: "Cannot delete a superadmin" }, { status: 403 });

    await deleteAdmin(params.id);
    return NextResponse.json({ message: "Admin deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
