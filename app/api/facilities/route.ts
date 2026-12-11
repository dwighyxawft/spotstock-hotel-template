export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllFacilities, createFacility } from "@/lib/services/facility.service";
import { createFacilitySchema } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

export async function GET(request: NextRequest) {
  try {
    const facilities = await findAllFacilities();
    return NextResponse.json({ facilities }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentType = request.headers.get("content-type") || "";
    let name: string;
    let description: string = "";
    let images: string[] = [];

    let isActive = true;
    let isOpen = true;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      name = formData.get("name") as string;
      description = (formData.get("description") as string) || "";
      isActive = formData.get("isActive") === "true" || formData.get("isActive") === null;
      isOpen = formData.get("isOpen") === "true" || formData.get("isOpen") === null;
      const file = formData.get("image") as File;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const url = await uploadImage({ buffer, originalname: file.name }, "facilities");
        if (url) images.push(url);
      }
    } else {
      const body = await request.json();
      name = body.name;
      description = body.description || "";
      if (body.isActive !== undefined) isActive = body.isActive;
      if (body.isOpen !== undefined) isOpen = body.isOpen;
      if (body.images) images = body.images;
    }

    const validated = createFacilitySchema.parse({ name, description, images, isActive, isOpen });
    const facility = await createFacility(validated);
    return NextResponse.json({ facility }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
