export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllAdditives, createAdditive } from "@/lib/services/custom-order.service";
import { createAdditiveSchema } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

export async function GET() {
  try {
    const additives = await findAllAdditives();
    return NextResponse.json({ additives }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentType = request.headers.get("content-type") || "";
    let data: any;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      data = {
        name: formData.get("name") as string,
        price: Number(formData.get("price")),
        availability: (formData.get("availability") as string) || "available",
      };
      const file = formData.get("image") as File;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const url = await uploadImage({ buffer, originalname: file.name }, "additives");
        if (url) data.image = url;
      }
    } else {
      data = await request.json();
    }

    const validated = createAdditiveSchema.parse(data);
    const additive = await createAdditive(validated);
    return NextResponse.json({ additive }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
