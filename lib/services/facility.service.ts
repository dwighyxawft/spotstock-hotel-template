import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import type { Facility } from "@/lib/db/schema";
import { CreateFacilityInput, UpdateFacilityInput } from "@/lib/dtos";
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

// Transform facility data for frontend consumption
interface FrontendFacility {
  id: string;
  name: string;
  description: string;
  images: string[];
  isActive: boolean;
  isOpen: boolean;
  location: string | null;
  experience: string | null;
}

function transformFacilityForFrontend(facilityData: typeof schema.facility.$inferSelect): FrontendFacility {
  return {
    id: facilityData.id,
    name: facilityData.title,
    description: facilityData.description || "",
    images: parseImages(facilityData.image),
    isActive: facilityData.isActive ?? true,
    isOpen: facilityData.isOpen ?? true,
    location: facilityData.location,
    experience: facilityData.experience,
  };
}

export async function createFacility(data: CreateFacilityInput): Promise<FrontendFacility> {
  const db = getDb();
  const [facility] = await db.insert(schema.facility).values({
    title: data.name,
    description: data.description,
    image: serializeImages(data.images || []),
    isActive: data.isActive !== false,
    isOpen: data.isOpen !== false,
  }).returning();

  return transformFacilityForFrontend(facility);
}

export async function findAllFacilities(): Promise<FrontendFacility[]> {
  const db = getDb();
  const facilities = await db.select().from(schema.facility);
  return facilities.map(f => transformFacilityForFrontend(f));
}

export async function findFacilityById(id: string): Promise<FrontendFacility | null> {
  const db = getDb();
  const [facility] = await db.select().from(schema.facility).where(eq(schema.facility.id, id));
  if (!facility) return null;
  return transformFacilityForFrontend(facility);
}

export async function updateFacility(id: string, data: UpdateFacilityInput): Promise<FrontendFacility | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};

  if (data.name !== undefined) updateData.title = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.images !== undefined) updateData.image = serializeImages(data.images);
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.isOpen !== undefined) updateData.isOpen = data.isOpen;

  await db.update(schema.facility).set(updateData).where(eq(schema.facility.id, id));
  return findFacilityById(id);
}

export async function deleteFacility(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.facility).where(eq(schema.facility.id, id)).returning();
  return result.length > 0;
}

export async function updateFacilityImages(id: string, files: { buffer: Buffer; originalname: string }[]): Promise<FrontendFacility | null> {
  const db = getDb();
  const facility = await findFacilityById(id);
  if (!facility) return null;

  const uploadedUrls: string[] = [];
  for (const file of files) {
    const url = await uploadImage(file, "facilities");
    if (url) uploadedUrls.push(url);
  }

  const newImages = [...(facility.images || []), ...uploadedUrls];
  await db.update(schema.facility)
    .set({ image: serializeImages(newImages) })
    .where(eq(schema.facility.id, id));

  return findFacilityById(id);
}

export async function updateFacilityDP(id: string, file: { buffer: Buffer; originalname: string }): Promise<FrontendFacility | null> {
  const db = getDb();
  const facility = await findFacilityById(id);
  if (!facility) return null;

  const url = await uploadImage(file, "facilities");
  if (!url) return null;

  const newImages = [url, ...(facility.images || [])];
  await db.update(schema.facility)
    .set({ image: serializeImages(newImages) })
    .where(eq(schema.facility.id, id));

  return findFacilityById(id);
}

export async function toggleFacilityOpenStatus(id: string): Promise<FrontendFacility | null> {
  const db = getDb();
  const facility = await findFacilityById(id);
  if (!facility) return null;

  await db.update(schema.facility)
    .set({ isOpen: !facility.isOpen })
    .where(eq(schema.facility.id, id));

  return findFacilityById(id);
}
