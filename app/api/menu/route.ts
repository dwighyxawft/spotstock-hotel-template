export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllMenuItems, createMenuItem } from "@/lib/services/menu.service";
import { createMenuItemSchema } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

export async function GET(request: NextRequest) {
  try {
    const menuItems = await findAllMenuItems();
    return NextResponse.json({ menuItems }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentType = request.headers.get("content-type") || "";
    let itemData: any;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      itemData = {
        name: formData.get("name") as string,
        description: (formData.get("description") as string) || "",
        price: Number(formData.get("price")),
        categoryId: (formData.get("categoryId") as string) || null,
        availability: (formData.get("availability") as string) || "available",
      };
      const file = formData.get("image") as File;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const url = await uploadImage({ buffer, originalname: file.name }, "menu");
        if (url) itemData.imageUrl = url;
      }
    } else {
      itemData = await request.json();
    }

    const validated = createMenuItemSchema.parse(itemData);
    const menuItem = await createMenuItem(validated);
    return NextResponse.json({ menuItem }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
