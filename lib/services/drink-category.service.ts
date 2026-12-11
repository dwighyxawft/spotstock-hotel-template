import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { CreateDrinkCategoryInput, UpdateDrinkCategoryInput } from "@/lib/dtos";

interface FrontendDrinkCategory {
  id: string;
  name: string;
}

function transform(c: typeof schema.drinkCategory.$inferSelect): FrontendDrinkCategory {
  return { id: c.id, name: c.name };
}

export async function createDrinkCategory(data: CreateDrinkCategoryInput): Promise<FrontendDrinkCategory> {
  const db = getDb();
  const [cat] = await db.insert(schema.drinkCategory).values({ name: data.name }).returning();
  return transform(cat);
}

export async function findAllDrinkCategories(): Promise<FrontendDrinkCategory[]> {
  const db = getDb();
  const cats = await db.select().from(schema.drinkCategory);
  return cats.map(transform);
}

export async function findDrinkCategoryById(id: string): Promise<FrontendDrinkCategory | null> {
  const db = getDb();
  const [cat] = await db.select().from(schema.drinkCategory).where(eq(schema.drinkCategory.id, id));
  return cat ? transform(cat) : null;
}

export async function updateDrinkCategory(id: string, data: UpdateDrinkCategoryInput): Promise<FrontendDrinkCategory | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  await db.update(schema.drinkCategory).set(updateData).where(eq(schema.drinkCategory.id, id));
  return findDrinkCategoryById(id);
}

export async function deleteDrinkCategory(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.drinkCategory).where(eq(schema.drinkCategory.id, id)).returning();
  return result.length > 0;
}
