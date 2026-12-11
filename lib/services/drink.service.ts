import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { CreateDrinkInput, UpdateDrinkInput } from "@/lib/dtos";
import { uploadImage, deleteImage, getPublicIdFromUrl } from "@/lib/providers/cloudinary";

interface FrontendDrink {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  availability: string;
}

function transformDrinkForFrontend(
  drinkData: typeof schema.drink.$inferSelect,
  categoryName?: string | null
): FrontendDrink {
  return {
    id: drinkData.id,
    name: drinkData.title,
    description: drinkData.description || "",
    price: Number(drinkData.price) || 0,
    imageUrl: drinkData.imageUrl,
    categoryId: drinkData.categoryId,
    categoryName: categoryName || null,
    availability: drinkData.availability,
  };
}

export async function createDrink(data: CreateDrinkInput): Promise<FrontendDrink> {
  const db = getDb();
  const [drink] = await db.insert(schema.drink).values({
    title: data.name,
    description: data.description || "",
    price: String(data.price || 0),
    imageUrl: data.imageUrl || "",
    categoryId: data.categoryId || null,
    availability: data.availability || "available",
  }).returning();

  let categoryName: string | null = null;
  if (drink.categoryId) {
    const [cat] = await db.select().from(schema.drinkCategory).where(eq(schema.drinkCategory.id, drink.categoryId));
    categoryName = cat?.name || null;
  }
  return transformDrinkForFrontend(drink, categoryName);
}

export async function findAllDrinks(): Promise<FrontendDrink[]> {
  const db = getDb();
  const drinks = await db.select().from(schema.drink);
  const categories = await db.select().from(schema.drinkCategory);
  const catMap = new Map(categories.map(c => [c.id, c.name]));
  return drinks.map(d => transformDrinkForFrontend(d, d.categoryId ? catMap.get(d.categoryId) || null : null));
}

export async function findDrinkById(id: string): Promise<FrontendDrink | null> {
  const db = getDb();
  const [drink] = await db.select().from(schema.drink).where(eq(schema.drink.id, id));
  if (!drink) return null;
  let categoryName: string | null = null;
  if (drink.categoryId) {
    const [cat] = await db.select().from(schema.drinkCategory).where(eq(schema.drinkCategory.id, drink.categoryId));
    categoryName = cat?.name || null;
  }
  return transformDrinkForFrontend(drink, categoryName);
}

export async function updateDrink(id: string, data: UpdateDrinkInput): Promise<FrontendDrink | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};

  if (data.name !== undefined) updateData.title = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.price !== undefined) updateData.price = String(data.price);
  if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
  if (data.categoryId !== undefined) updateData.categoryId = data.categoryId || null;
  if (data.availability !== undefined) updateData.availability = data.availability;

  await db.update(schema.drink).set(updateData).where(eq(schema.drink.id, id));
  return findDrinkById(id);
}

export async function deleteDrink(id: string): Promise<boolean> {
  const db = getDb();
  const [item] = await db.select().from(schema.drink).where(eq(schema.drink.id, id));
  if (item?.imageUrl) {
    const publicId = getPublicIdFromUrl(item.imageUrl);
    if (publicId) {
      try { await deleteImage(publicId); } catch {}
    }
  }
  const result = await db.delete(schema.drink).where(eq(schema.drink.id, id)).returning();
  return result.length > 0;
}

export async function updateDrinkImage(id: string, file: { buffer: Buffer; originalname: string }): Promise<FrontendDrink | null> {
  const db = getDb();
  const [existing] = await db.select().from(schema.drink).where(eq(schema.drink.id, id));
  if (!existing) return null;

  const url = await uploadImage(file, "drinks");
  if (!url) return null;

  if (existing.imageUrl) {
    const publicId = getPublicIdFromUrl(existing.imageUrl);
    if (publicId) {
      try { await deleteImage(publicId); } catch {}
    }
  }

  await db.update(schema.drink).set({ imageUrl: url }).where(eq(schema.drink.id, id));
  return findDrinkById(id);
}
