export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAdditiveById, updateAdditive, deleteAdditive } from "@/lib/services/custom-order.service";
import { updateAdditiveSchema } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const additive = await findAdditiveById(params.id);
    if (!additive) return NextResponse.json({ error: "Additive not found" }, { status: 404 });
    return NextResponse.json({ additive }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentType = request.headers.get("content-type") || "";
    let data: any;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      data = {};
      if (formData.get("name")) data.name = formData.get("name") as string;
      if (formData.get("price")) data.price = Number(formData.get("price"));
      if (formData.get("availability")) data.availability = formData.get("availability") as string;
      const file = formData.get("image") as File;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const url = await uploadImage({ buffer, originalname: file.name }, "additives");
        if (url) data.image = url;
      }
    } else {
      data = await request.json();
    }

    const validated = updateAdditiveSchema.parse(data);
    const additive = await updateAdditive(params.id, validated);
    if (!additive) return NextResponse.json({ error: "Additive not found" }, { status: 404 });
    return NextResponse.json({ additive }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const deleted = await deleteAdditive(params.id);
    if (!deleted) return NextResponse.json({ error: "Additive not found" }, { status: 404 });
    return NextResponse.json({ message: "Additive deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
