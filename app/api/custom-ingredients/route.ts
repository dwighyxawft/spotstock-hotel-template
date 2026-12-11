export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllCustomIngredients, createCustomIngredient } from "@/lib/services/custom-order.service";
import { createCustomIngredientSchema } from "@/lib/dtos";

export async function GET() {
  try {
    const ingredients = await findAllCustomIngredients();
    return NextResponse.json({ ingredients }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = createCustomIngredientSchema.parse(body);
    const ingredient = await createCustomIngredient(validated);
    return NextResponse.json({ ingredient }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
