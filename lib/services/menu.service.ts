import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { CreateMenuItemInput, UpdateMenuItemInput } from "@/lib/dtos";
import { uploadImage, deleteImage, getPublicIdFromUrl } from "@/lib/providers/cloudinary";

interface FrontendMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  availability: string;
}

function transformMenuItemForFrontend(
  menuData: typeof schema.menu.$inferSelect,
  categoryName?: string | null
): FrontendMenuItem {
  return {
    id: menuData.id,
    name: menuData.title,
    description: menuData.description || "",
    price: Number(menuData.price) || 0,
    imageUrl: menuData.imageUrl,
    categoryId: menuData.categoryId,
    categoryName: categoryName || null,
    availability: menuData.availability,
  };
}

export async function createMenuItem(data: CreateMenuItemInput): Promise<FrontendMenuItem> {
  const db = getDb();
  const [item] = await db.insert(schema.menu).values({
    title: data.name,
    description: data.description || "",
    price: String(data.price || 0),
    imageUrl: data.imageUrl || "",
    categoryId: data.categoryId || null,
    availability: data.availability || "available",
  }).returning();

  let categoryName: string | null = null;
  if (item.categoryId) {
    const [cat] = await db.select().from(schema.menuCategory).where(eq(schema.menuCategory.id, item.categoryId));
    categoryName = cat?.name || null;
  }
  return transformMenuItemForFrontend(item, categoryName);
}

export async function findAllMenuItems(): Promise<FrontendMenuItem[]> {
  const db = getDb();
  const items = await db.select().from(schema.menu);
  const categories = await db.select().from(schema.menuCategory);
  const catMap = new Map(categories.map(c => [c.id, c.name]));
  return items.map(item => transformMenuItemForFrontend(item, item.categoryId ? catMap.get(item.categoryId) || null : null));
}

export async function findMenuItemById(id: string): Promise<FrontendMenuItem | null> {
  const db = getDb();
  const [item] = await db.select().from(schema.menu).where(eq(schema.menu.id, id));
  if (!item) return null;
  let categoryName: string | null = null;
  if (item.categoryId) {
    const [cat] = await db.select().from(schema.menuCategory).where(eq(schema.menuCategory.id, item.categoryId));
    categoryName = cat?.name || null;
  }
  return transformMenuItemForFrontend(item, categoryName);
}

export async function updateMenuItem(id: string, data: UpdateMenuItemInput): Promise<FrontendMenuItem | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};

  if (data.name !== undefined) updateData.title = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.price !== undefined) updateData.price = String(data.price);
  if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
  if (data.categoryId !== undefined) updateData.categoryId = data.categoryId || null;
  if (data.availability !== undefined) updateData.availability = data.availability;

  await db.update(schema.menu).set(updateData).where(eq(schema.menu.id, id));
  return findMenuItemById(id);
}

export async function deleteMenuItem(id: string): Promise<boolean> {
  const db = getDb();
  const [item] = await db.select().from(schema.menu).where(eq(schema.menu.id, id));
  if (item?.imageUrl) {
    const publicId = getPublicIdFromUrl(item.imageUrl);
    if (publicId) {
      try { await deleteImage(publicId); } catch {}
    }
  }
  const result = await db.delete(schema.menu).where(eq(schema.menu.id, id)).returning();
  return result.length > 0;
}

export async function updateMenuItemImage(id: string, file: { buffer: Buffer; originalname: string }): Promise<FrontendMenuItem | null> {
  const db = getDb();
  const [existing] = await db.select().from(schema.menu).where(eq(schema.menu.id, id));
  if (!existing) return null;

  const url = await uploadImage(file, "menu");
  if (!url) return null;

  if (existing.imageUrl) {
    const publicId = getPublicIdFromUrl(existing.imageUrl);
    if (publicId) {
      try { await deleteImage(publicId); } catch {}
    }
  }

  await db.update(schema.menu).set({ imageUrl: url }).where(eq(schema.menu.id, id));
  return findMenuItemById(id);
}
