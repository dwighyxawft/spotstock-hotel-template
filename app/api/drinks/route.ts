export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllDrinks, createDrink } from "@/lib/services/drink.service";
import { createDrinkSchema } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

export async function GET(request: NextRequest) {
  try {
    const drinks = await findAllDrinks();
    return NextResponse.json({ drinks }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentType = request.headers.get("content-type") || "";
    let drinkData: any;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      drinkData = {
        name: formData.get("name") as string,
        description: (formData.get("description") as string) || "",
        price: Number(formData.get("price")),
        categoryId: (formData.get("categoryId") as string) || null,
        availability: (formData.get("availability") as string) || "available",
      };
      const file = formData.get("image") as File;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const url = await uploadImage({ buffer, originalname: file.name }, "drinks");
        if (url) drinkData.imageUrl = url;
      }
    } else {
      drinkData = await request.json();
    }

    const validated = createDrinkSchema.parse(drinkData);
    const drink = await createDrink(validated);
    return NextResponse.json({ drink }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
