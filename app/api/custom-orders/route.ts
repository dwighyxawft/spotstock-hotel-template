export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllCustomOrders, createCustomOrder, createBankTransferCustomOrder, createManualCustomOrder } from "@/lib/services/custom-order.service";
import { createCustomOrderSchema, createManualCustomOrderSchema } from "@/lib/dtos";

export async function GET(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const orders = await findAllCustomOrders();
    return NextResponse.json({ orders }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { paymentMethod } = body;

    if (paymentMethod === "transfer") {
      const validated = createCustomOrderSchema.parse(body);
      const { order } = await createBankTransferCustomOrder({
        customerName: validated.customerName,
        customerEmail: validated.customerEmail,
        customerPhone: validated.customerPhone,
        eatableId: validated.eatableId,
        eatableQuantity: validated.eatableQuantity,
        soups: validated.soups,
        additives: validated.additives,
        ingredientMode: validated.ingredientMode,
        ingredients: validated.ingredients,
        amount: validated.amount,
        transferDetails: validated.transferDetails,
      });
      return NextResponse.json({ order }, { status: 201 });
    } else if (paymentMethod === "manual" || paymentMethod === "cash") {
      const auth = verifyAuth(request);
      if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const validated = createManualCustomOrderSchema.parse(body);
      const order = await createManualCustomOrder({
        customerName: validated.customerName,
        customerEmail: validated.customerEmail,
        customerPhone: validated.customerPhone,
        eatableId: validated.eatableId,
        eatableQuantity: validated.eatableQuantity,
        soups: validated.soups,
        additives: validated.additives,
        ingredientMode: validated.ingredientMode,
        ingredients: validated.ingredients,
        amount: validated.amount,
        status: validated.status,
        paymentMethod: validated.paymentMethod,
        transferDetails: validated.transferDetails,
      });
      return NextResponse.json({ order }, { status: 201 });
    } else {
      const validated = createCustomOrderSchema.parse(body);
      const { order, authUrl } = await createCustomOrder({
        customerName: validated.customerName,
        customerEmail: validated.customerEmail,
        customerPhone: validated.customerPhone,
        eatableId: validated.eatableId,
        eatableQuantity: validated.eatableQuantity,
        soups: validated.soups,
        additives: validated.additives,
        ingredientMode: validated.ingredientMode,
        ingredients: validated.ingredients,
        amount: validated.amount,
        paymentMethod: "paystack",
      });
      return NextResponse.json({ order, authUrl }, { status: 201 });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
