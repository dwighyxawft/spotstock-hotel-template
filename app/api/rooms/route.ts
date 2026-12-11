export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { findAllRooms, createRoom } from "@/lib/services/room.service";
import { createRoomSchema } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

export async function GET(request: NextRequest) {
  try {
    const rooms = await findAllRooms();
    return NextResponse.json({ rooms }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentType = request.headers.get("content-type") || "";
    let roomData: any;
    let images: string[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      roomData = {
        name: formData.get("name") as string,
        description: (formData.get("description") as string) || "",
        experienceDescription: (formData.get("experienceDescription") as string) || "",
        bedType: (formData.get("bedType") as string) || "Standard",
        price: Number(formData.get("price")),
        capacity: Number(formData.get("capacity")),
        availableCount: Number(formData.get("availableCount")) || 1,
        amenities: JSON.parse((formData.get("amenities") as string) || "[]"),
        featureIds: JSON.parse((formData.get("featureIds") as string) || "[]"),
      };

      const files = formData.getAll("images") as File[];
      for (const file of files) {
        if (file && file.size > 0) {
          const buffer = Buffer.from(await file.arrayBuffer());
          const url = await uploadImage({ buffer, originalname: file.name }, "rooms");
          if (url) images.push(url);
        }
      }
      roomData.images = images;
    } else {
      roomData = await request.json();
    }

    const validated = createRoomSchema.parse(roomData);
    const room = await createRoom(validated);
    return NextResponse.json({ room }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
