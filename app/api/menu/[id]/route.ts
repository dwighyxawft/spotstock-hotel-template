export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findMenuItemById, updateMenuItem, deleteMenuItem } from "@/lib/services/menu.service";
import { updateMenuItemSchema } from "@/lib/dtos";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const menuItem = await findMenuItemById(params.id);
    if (!menuItem) return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    return NextResponse.json({ menuItem }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateMenuItemSchema.parse(body);
    const menuItem = await updateMenuItem(params.id, validated);
    return NextResponse.json({ menuItem }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await deleteMenuItem(params.id);
    return NextResponse.json({ message: "Menu item deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
