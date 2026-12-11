import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { CreateMenuCategoryInput, UpdateMenuCategoryInput } from "@/lib/dtos";

interface FrontendMenuCategory {
  id: string;
  name: string;
}

function transform(c: typeof schema.menuCategory.$inferSelect): FrontendMenuCategory {
  return { id: c.id, name: c.name };
}

export async function createMenuCategory(data: CreateMenuCategoryInput): Promise<FrontendMenuCategory> {
  const db = getDb();
  const [cat] = await db.insert(schema.menuCategory).values({ name: data.name }).returning();
  return transform(cat);
}

export async function findAllMenuCategories(): Promise<FrontendMenuCategory[]> {
  const db = getDb();
  const cats = await db.select().from(schema.menuCategory);
  return cats.map(transform);
}

export async function findMenuCategoryById(id: string): Promise<FrontendMenuCategory | null> {
  const db = getDb();
  const [cat] = await db.select().from(schema.menuCategory).where(eq(schema.menuCategory.id, id));
  return cat ? transform(cat) : null;
}

export async function updateMenuCategory(id: string, data: UpdateMenuCategoryInput): Promise<FrontendMenuCategory | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  await db.update(schema.menuCategory).set(updateData).where(eq(schema.menuCategory.id, id));
  return findMenuCategoryById(id);
}

export async function deleteMenuCategory(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.menuCategory).where(eq(schema.menuCategory.id, id)).returning();
  return result.length > 0;
}
