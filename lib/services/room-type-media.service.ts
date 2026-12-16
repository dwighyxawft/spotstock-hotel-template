import { getDb, schema } from "@/lib/db";
import { inArray, sql } from "drizzle-orm";

export type RoomTypeMediaMap = Map<number, string[]>;

export async function getRoomTypeMediaMap(roomTypeIds: number[]): Promise<RoomTypeMediaMap> {
  if (roomTypeIds.length === 0) return new Map();
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.roomTypeMedia)
    .where(inArray(schema.roomTypeMedia.spotstockRoomTypeId, roomTypeIds));
  const map: RoomTypeMediaMap = new Map();
  for (const row of rows) {
    map.set(row.spotstockRoomTypeId, row.images ?? []);
  }
  return map;
}

export async function getRoomTypeMedia(spotstockRoomTypeId: number): Promise<string[]> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.roomTypeMedia)
    .where(sql`${schema.roomTypeMedia.spotstockRoomTypeId} = ${spotstockRoomTypeId}`);
  return row?.images ?? [];
}

export async function setRoomTypeImages(spotstockRoomTypeId: number, images: string[]): Promise<void> {
  const db = getDb();
  await db
    .insert(schema.roomTypeMedia)
    .values({ spotstockRoomTypeId, images })
    .onConflictDoUpdate({
      target: schema.roomTypeMedia.spotstockRoomTypeId,
      set: { images, updatedAt: new Date() },
    });
}
