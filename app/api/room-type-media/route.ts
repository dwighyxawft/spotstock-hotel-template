export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { listRoomTypes } from "@/lib/spotstock";
import { getRoomTypeMediaMap, setRoomTypeImages } from "@/lib/services/room-type-media.service";
import { uploadImage, deleteImage, getPublicIdFromUrl } from "@/lib/providers/cloudinary";
import { isSpotStockError } from "@/lib/spotstock/errors";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return unauthorized();

  try {
    // Loop pages until SpotStock says there are no more (per_page 50, the max).
    const all: Awaited<ReturnType<typeof listRoomTypes>>["items"] = [];
    let page = 1;
    let hasMore = true;
    while (hasMore && page <= 100) {
      const res = await listRoomTypes({ page, perPage: 50, revalidate: 0 });
      all.push(...res.items);
      hasMore = res.hasMore;
      page += 1;
    }

    const mediaMap = await getRoomTypeMediaMap(all.map((r) => r.id));
    const rooms = all.map((room) => ({
      id: room.id,
      name: room.name,
      images: mediaMap.get(room.id) ?? [],
    }));

    return NextResponse.json({ rooms }, { status: 200 });
  } catch (error: any) {
    if (isSpotStockError(error)) {
      console.error("Room photos: SpotStock request failed, status:", error.status);
      return NextResponse.json({ error: "Could not load rooms from the hotel system. Please try again shortly." }, { status: 502 });
    }
    return NextResponse.json({ error: error?.message || "Failed to load rooms" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return unauthorized();

  try {
    const formData = await request.formData();
    const roomTypeId = Number(formData.get("roomTypeId"));
    if (!Number.isInteger(roomTypeId) || roomTypeId <= 0) {
      return NextResponse.json({ error: "Invalid room type" }, { status: 400 });
    }
    const file = formData.get("image") as File | null;
    if (!file || file.size === 0) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadImage({ buffer, originalname: file.name }, "room-types");
    if (!url) {
      return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
    }

    const current = (await getRoomTypeMediaMap([roomTypeId])).get(roomTypeId) ?? [];
    const images = [...current, url];
    await setRoomTypeImages(roomTypeId, images);
    return NextResponse.json({ images }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to upload image" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return unauthorized();

  try {
    const body = await request.json();
    const roomTypeId = Number(body?.roomTypeId);
    const imageUrl = typeof body?.imageUrl === "string" ? body.imageUrl : "";
    if (!Number.isInteger(roomTypeId) || roomTypeId <= 0 || !imageUrl) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const current = (await getRoomTypeMediaMap([roomTypeId])).get(roomTypeId) ?? [];
    const images = current.filter((img) => img !== imageUrl);
    await setRoomTypeImages(roomTypeId, images);

    const publicId = getPublicIdFromUrl(imageUrl);
    if (publicId) {
      try {
        await deleteImage(publicId);
      } catch (e) {
        console.error("Room photos: Cloudinary delete failed");
      }
    }

    return NextResponse.json({ images }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to remove image" }, { status: 500 });
  }
}
