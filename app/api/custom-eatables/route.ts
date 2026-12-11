export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllEatables, createEatable } from "@/lib/services/custom-order.service";
import { createCustomEatableSchema } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

export async function GET() {
  try {
    const eatables = await findAllEatables();
    return NextResponse.json({ eatables }, { status: 200 });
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
        measuredIn: formData.get("measuredIn") as string,
        pricePerMeasurement: Number(formData.get("pricePerMeasurement")),
        availability: (formData.get("availability") as string) || "available",
      };
      const file = formData.get("image") as File;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const url = await uploadImage({ buffer, originalname: file.name }, "custom-eatables");
        if (url) data.image = url;
      }
    } else {
      data = await request.json();
    }

    const validated = createCustomEatableSchema.parse(data);
    const eatable = await createEatable(validated);
    return NextResponse.json({ eatable }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
