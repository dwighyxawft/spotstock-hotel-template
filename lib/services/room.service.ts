import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import type { Room, Amenity, Feature } from "@/lib/db/schema";
import { CreateRoomInput, UpdateRoomInput } from "@/lib/dtos";
import { uploadImage } from "@/lib/providers/cloudinary";

// Helper to parse images from comma-separated string or array
function parseImages(imagesData: unknown): string[] {
  if (!imagesData) return [];
  // If it's already an array, return it
  if (Array.isArray(imagesData)) return imagesData.filter(Boolean);
  // If it's a string, split by comma
  if (typeof imagesData === "string") return imagesData.split(",").filter(Boolean);
  return [];
}

// Helper to serialize images to comma-separated string
function serializeImages(images: string[]): string {
  if (!images || images.length === 0) return "";
  return images.join(",");
}

// Transform room data for frontend consumption
interface FrontendRoom {
  id: string;
  name: string;
  description: string;
  experienceDescription: string;
  bedType: string;
  price: number;
  images: string[];
  capacity: number;
  guestsAllowed: number;
  availableCount: number;
  amenities: string[];
  features: string[];
  available: boolean;
}

function transformRoomForFrontend(
  roomData: typeof schema.room.$inferSelect,
  amenities: Amenity[] = [],
  features: Feature[] = []
): FrontendRoom {
  return {
    id: roomData.id,
    name: roomData.title,
    description: roomData.experienceDescription || "",
    experienceDescription: roomData.experienceDescription || "",
    bedType: roomData.bedType || "Standard",
    price: Number(roomData.pricePerNight) || 0,
    images: parseImages(roomData.images),
    capacity: roomData.guestsAllowed || 1,
    guestsAllowed: roomData.guestsAllowed || 1,
    availableCount: roomData.availableCount || 0,
    amenities: amenities.map(a => a.name),
    features: features.map(f => f.name),
    available: roomData.availableCount > 0,
  };
}

export async function createRoom(data: CreateRoomInput): Promise<FrontendRoom> {
  const db = getDb();
  const [room] = await db.insert(schema.room).values({
    title: data.name,
    guestsAllowed: data.capacity || 1,
    bedType: data.bedType || "Standard",
    experienceDescription: data.experienceDescription || data.description || "",
    pricePerNight: String(data.price || 0),
    availableCount: data.availableCount || 1,
    images: serializeImages(data.images || []),
  }).returning();

  if (data.amenities && data.amenities.length > 0) {
    const amenities = await db.select().from(schema.amenity);
    const amenityIds = amenities
      .filter(a => data.amenities!.includes(a.name))
      .map(a => a.id);
    if (amenityIds.length > 0) {
      await db.insert(schema.roomAmenities).values(
        amenityIds.map(aid => ({ roomId: room.id, amenityId: aid }))
      );
    }
  }

  if (data.featureIds && data.featureIds.length > 0) {
    await db.insert(schema.roomFeatures).values(
      data.featureIds.map(fid => ({ roomId: room.id, featureId: fid }))
    );
  }

  return findRoomById(room.id) as Promise<FrontendRoom>;
}

export async function findAllRooms(): Promise<FrontendRoom[]> {
  const db = getDb();

  // Get all rooms with their relations
  const rooms = await db.query.room.findMany({
    with: {
      roomAmenities: {
        with: {
          amenity: true,
        },
      },
      roomFeatures: {
        with: {
          feature: true,
        },
      },
    },
  });

  return rooms.map(room => {
    const amenities = room.roomAmenities?.map(ra => ra.amenity).filter(Boolean) || [];
    const features = room.roomFeatures?.map(rf => rf.feature).filter(Boolean) || [];
    return transformRoomForFrontend(room, amenities, features);
  });
}

export async function findRoomById(id: string): Promise<FrontendRoom | null> {
  const db = getDb();
  const room = await db.query.room.findFirst({
    where: eq(schema.room.id, id),
    with: {
      roomAmenities: {
        with: {
          amenity: true,
        },
      },
      roomFeatures: {
        with: {
          feature: true,
        },
      },
    },
  });

  if (!room) return null;

  const amenities = room.roomAmenities?.map(ra => ra.amenity).filter(Boolean) || [];
  const features = room.roomFeatures?.map(rf => rf.feature).filter(Boolean) || [];
  return transformRoomForFrontend(room, amenities, features);
}

export async function updateRoom(id: string, data: UpdateRoomInput): Promise<FrontendRoom | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};

  if (data.name !== undefined) updateData.title = data.name;
  if (data.description !== undefined) updateData.experienceDescription = data.description;
  if (data.experienceDescription !== undefined) updateData.experienceDescription = data.experienceDescription;
  if (data.bedType !== undefined) updateData.bedType = data.bedType;
  if (data.price !== undefined) updateData.pricePerNight = String(data.price);
  if (data.capacity !== undefined) updateData.guestsAllowed = data.capacity;
  if (data.availableCount !== undefined) updateData.availableCount = data.availableCount;
  if (data.images !== undefined) updateData.images = serializeImages(data.images);
  if (data.available !== undefined) updateData.availableCount = data.available ? 1 : 0;

  await db.update(schema.room).set(updateData).where(eq(schema.room.id, id));
  return findRoomById(id);
}

export async function deleteRoom(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.room).where(eq(schema.room.id, id)).returning();
  return result.length > 0;
}

export async function decreaseRoomAvailableCount(roomId: string): Promise<void> {
  const db = getDb();
  const [room] = await db.select().from(schema.room).where(eq(schema.room.id, roomId));
  if (!room) return;
  const newCount = Math.max(0, (room.availableCount || 0) - 1);
  await db.update(schema.room).set({ availableCount: newCount }).where(eq(schema.room.id, roomId));
}

export async function increaseRoomAvailableCount(roomId: string): Promise<void> {
  const db = getDb();
  const [room] = await db.select().from(schema.room).where(eq(schema.room.id, roomId));
  if (!room) return;
  const newCount = (room.availableCount || 0) + 1;
  await db.update(schema.room).set({ availableCount: newCount }).where(eq(schema.room.id, roomId));
}

export async function updateRoomImages(id: string, files: { buffer: Buffer; originalname: string }[]): Promise<FrontendRoom | null> {
  const db = getDb();
  const room = await findRoomById(id);
  if (!room) return null;

  const uploadedUrls: string[] = [];
  for (const file of files) {
    const url = await uploadImage(file, "rooms");
    if (url) uploadedUrls.push(url);
  }

  const newImages = [...(room.images || []), ...uploadedUrls];
  await db.update(schema.room)
    .set({ images: serializeImages(newImages) })
    .where(eq(schema.room.id, id));

  return findRoomById(id);
}

export async function updateRoomImage(id: string, imageUrl: string, file: { buffer: Buffer; originalname: string }): Promise<FrontendRoom | null> {
  const db = getDb();
  const room = await findRoomById(id);
  if (!room) return null;

  const url = await uploadImage(file, "rooms");
  if (!url) return null;

  const newImages = room.images?.map((img) => (img === imageUrl ? url : img)) || [url];
  await db.update(schema.room)
    .set({ images: serializeImages(newImages) })
    .where(eq(schema.room.id, id));

  return findRoomById(id);
}

export async function updateRoomAmenities(id: string, amenityIds: string[]): Promise<FrontendRoom | null> {
  const db = getDb();
  const room = await db.query.room.findFirst({
    where: eq(schema.room.id, id),
  });
  if (!room) return null;

  // Delete existing amenities
  await db.delete(schema.roomAmenities).where(eq(schema.roomAmenities.roomId, id));

  // Insert new amenities
  if (amenityIds.length > 0) {
    await db.insert(schema.roomAmenities).values(
      amenityIds.map(aid => ({ roomId: id, amenityId: aid }))
    );
  }

  return findRoomById(id);
}

export async function updateRoomFeatures(id: string, featureIds: string[]): Promise<FrontendRoom | null> {
  const db = getDb();
  const room = await db.query.room.findFirst({
    where: eq(schema.room.id, id),
  });
  if (!room) return null;

  // Delete existing features
  await db.delete(schema.roomFeatures).where(eq(schema.roomFeatures.roomId, id));

  // Insert new features
  if (featureIds.length > 0) {
    await db.insert(schema.roomFeatures).values(
      featureIds.map(fid => ({ roomId: id, featureId: fid }))
    );
  }

  return findRoomById(id);
}
