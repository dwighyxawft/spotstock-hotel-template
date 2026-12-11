export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { updateCustomIngredient, deleteCustomIngredient } from "@/lib/services/custom-order.service";
import { updateCustomIngredientSchema } from "@/lib/dtos";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = updateCustomIngredientSchema.parse(body);
    const ingredient = await updateCustomIngredient(params.id, validated);
    if (!ingredient) return NextResponse.json({ error: "Ingredient not found" }, { status: 404 });
    return NextResponse.json({ ingredient }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const deleted = await deleteCustomIngredient(params.id);
    if (!deleted) return NextResponse.json({ error: "Ingredient not found" }, { status: 404 });
    return NextResponse.json({ message: "Ingredient deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
