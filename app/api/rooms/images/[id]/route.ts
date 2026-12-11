export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { updateRoomImages, findRoomById, updateRoom } from "@/lib/services/room.service";
import { getPublicIdFromUrl, deleteImage, uploadImage } from "@/lib/providers/cloudinary";
import { deleteImageSchema } from "@/lib/dtos";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const formData = await request.formData();
    const files: { buffer: Buffer; originalname: string }[] = [];
    for (const file of formData.getAll("images") as File[]) {
      if (file && file.size > 0) {
        files.push({ buffer: Buffer.from(await file.arrayBuffer()), originalname: file.name });
      }
    }
    const room = await updateRoomImages(params.id, files);
    return NextResponse.json({ room }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = verifyAuth(request);
    if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const validated = deleteImageSchema.parse(body);
    const room = await findRoomById(params.id);
    if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

    if (validated.imageUrl) {
      const publicId = getPublicIdFromUrl(validated.imageUrl);
      if (publicId) await deleteImage(publicId);
    }

    const updatedImages = room.images.filter((img) => img !== validated.imageUrl);
    const updatedRoom = await updateRoom(params.id, { images: updatedImages });
    return NextResponse.json({ room: updatedRoom }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
