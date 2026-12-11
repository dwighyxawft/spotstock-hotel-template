import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { CreateFeatureInput, UpdateFeatureInput } from "@/lib/dtos";

// Transform feature data for frontend consumption
interface FrontendFeature {
  id: string;
  name: string;
}

function transformFeatureForFrontend(featureData: typeof schema.feature.$inferSelect): FrontendFeature {
  return {
    id: featureData.id,
    name: featureData.name,
  };
}

export async function createFeature(data: CreateFeatureInput): Promise<FrontendFeature> {
  const db = getDb();
  const [feature] = await db.insert(schema.feature).values({
    name: data.title,
  }).returning();

  return transformFeatureForFrontend(feature);
}

export async function findAllFeatures(): Promise<FrontendFeature[]> {
  const db = getDb();
  const features = await db.select().from(schema.feature);
  return features.map(f => transformFeatureForFrontend(f));
}

export async function findFeatureById(id: string): Promise<FrontendFeature | null> {
  const db = getDb();
  const [feature] = await db.select().from(schema.feature).where(eq(schema.feature.id, id));
  if (!feature) return null;
  return transformFeatureForFrontend(feature);
}

export async function updateFeature(id: string, data: UpdateFeatureInput): Promise<FrontendFeature | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};

  if (data.title !== undefined) updateData.name = data.title;

  await db.update(schema.feature).set(updateData).where(eq(schema.feature.id, id));
  return findFeatureById(id);
}

export async function deleteFeature(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.feature).where(eq(schema.feature.id, id)).returning();
  return result.length > 0;
}
