import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { CreateAmenityInput, UpdateAmenityInput } from "@/lib/dtos";

// Transform amenity data for frontend consumption
interface FrontendAmenity {
  id: string;
  name: string;
}

function transformAmenityForFrontend(amenityData: typeof schema.amenity.$inferSelect): FrontendAmenity {
  return {
    id: amenityData.id,
    name: amenityData.name,
  };
}

export async function createAmenity(data: CreateAmenityInput): Promise<FrontendAmenity> {
  const db = getDb();
  const [amenity] = await db.insert(schema.amenity).values({
    name: data.name,
  }).returning();

  return transformAmenityForFrontend(amenity);
}

export async function findAllAmenities(): Promise<FrontendAmenity[]> {
  const db = getDb();
  const amenities = await db.select().from(schema.amenity);
  return amenities.map(a => transformAmenityForFrontend(a));
}

export async function findAmenityById(id: string): Promise<FrontendAmenity | null> {
  const db = getDb();
  const [amenity] = await db.select().from(schema.amenity).where(eq(schema.amenity.id, id));
  if (!amenity) return null;
  return transformAmenityForFrontend(amenity);
}

export async function updateAmenity(id: string, data: UpdateAmenityInput): Promise<FrontendAmenity | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};

  if (data.name !== undefined) updateData.name = data.name;

  await db.update(schema.amenity).set(updateData).where(eq(schema.amenity.id, id));
  return findAmenityById(id);
}

export async function deleteAmenity(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.amenity).where(eq(schema.amenity.id, id)).returning();
  return result.length > 0;
}
