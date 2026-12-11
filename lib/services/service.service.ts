import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { CreateServiceInput, UpdateServiceInput } from "@/lib/dtos";

// Transform service data for frontend consumption
interface FrontendService {
  id: string;
  name: string;
  description: string | null;
  isAvailable: boolean;
}

function transformServiceForFrontend(serviceData: typeof schema.service.$inferSelect): FrontendService {
  return {
    id: serviceData.id,
    name: serviceData.title,
    description: serviceData.description,
    isAvailable: serviceData.isAvailable ?? true,
  };
}

export async function createService(data: CreateServiceInput): Promise<FrontendService> {
  const db = getDb();
  const [service] = await db.insert(schema.service).values({
    title: data.name,
    description: data.description,
    isAvailable: data.isAvailable ?? true,
  }).returning();

  return transformServiceForFrontend(service);
}

export async function findAllServices(): Promise<FrontendService[]> {
  const db = getDb();
  const services = await db.select().from(schema.service);
  return services.map(s => transformServiceForFrontend(s));
}

export async function findServiceById(id: string): Promise<FrontendService | null> {
  const db = getDb();
  const [service] = await db.select().from(schema.service).where(eq(schema.service.id, id));
  if (!service) return null;
  return transformServiceForFrontend(service);
}

export async function updateService(id: string, data: UpdateServiceInput): Promise<FrontendService | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};

  if (data.name !== undefined) updateData.title = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.isAvailable !== undefined) updateData.isAvailable = data.isAvailable;

  await db.update(schema.service).set(updateData).where(eq(schema.service.id, id));
  return findServiceById(id);
}

export async function deleteService(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.service).where(eq(schema.service.id, id)).returning();
  return result.length > 0;
}
