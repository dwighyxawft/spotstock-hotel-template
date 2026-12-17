import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import type { Admin } from "@/lib/db/schema";
import { CreateAdminInput, UpdateAdminInput } from "@/lib/dtos";
import bcrypt from "bcryptjs";
import { sendHtmlEmail } from "@/lib/providers/mailer";

export async function createAdmin(data: CreateAdminInput): Promise<Admin> {
  const db = getDb();
  const existing = await db.select().from(schema.admin).where(eq(schema.admin.email, data.email)).limit(1);
  if (existing.length > 0) throw new Error("Admin with this email already exists");

  const password = await bcrypt.hash(data.password, 10);
  const [admin] = await db.insert(schema.admin).values({
    name: data.name,
    email: data.email,
    password,
    role: data.role || "admin",
    isActive: true,
  }).returning();

  // Send welcome email to the new admin with their details
  try {
    const frontendUrl = process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";
    await sendHtmlEmail(
      admin.email,
      "Your Admin Account Details",
      "admin-welcome",
      {
        name: admin.name,
        email: admin.email,
        role: admin.role,
        loginUrl: `${frontendUrl}/admin/login`,
        year: new Date().getFullYear(),
        logoUrl: `${frontendUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send admin welcome email:", error);
  }

  return admin;
}

export async function findAllAdmins(): Promise<Admin[]> {
  const db = getDb();
  return db.select().from(schema.admin);
}

export async function findAdminById(id: string): Promise<Admin | null> {
  const db = getDb();
  const [admin] = await db.select().from(schema.admin).where(eq(schema.admin.id, id));
  return admin || null;
}

export async function findAdminByEmail(email: string): Promise<Admin | null> {
  const db = getDb();
  const [admin] = await db.select().from(schema.admin).where(eq(schema.admin.email, email));
  return admin || null;
}

export async function updateAdmin(id: string, data: UpdateAdminInput): Promise<Admin | null> {
  const db = getDb();
  const updateData: Record<string, unknown> = { ...data };

  if (data.password) {
    updateData.password = await bcrypt.hash(data.password, 10);
  }

  if (data.active !== undefined) {
    updateData.isActive = data.active;
    delete updateData.active;
  }

  await db.update(schema.admin).set(updateData).where(eq(schema.admin.id, id));
  return findAdminById(id);
}

export async function deleteAdmin(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.admin).where(eq(schema.admin.id, id)).returning();
  return result.length > 0;
}

export async function verifyPassword(admin: Admin, password: string): Promise<boolean> {
  return bcrypt.compare(password, admin.password);
}

export async function validateAdminCreds(email: string, password: string): Promise<Admin | null> {
  const admin = await findAdminByEmail(email);
  if (!admin) return null;
  if (!admin.isActive) throw new Error("Your account has been suspended. Please contact a superadmin.");
  const valid = await verifyPassword(admin, password);
  return valid ? admin : null;
}
