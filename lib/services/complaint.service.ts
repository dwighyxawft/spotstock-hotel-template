import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import type { Complaint } from "@/lib/db/schema";
import { CreateComplaintInput } from "@/lib/dtos";
import { sendHtmlEmail } from "@/lib/providers/mailer";

export async function createComplaint(data: CreateComplaintInput): Promise<Complaint> {
  const db = getDb();
  const [complaint] = await db.insert(schema.complaints).values({
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    subject: data.subject,
    message: data.message,
  }).returning();

  // Send follow-up email to the person who submitted the complaint
  try {
    await sendHtmlEmail(
      data.email,
      "We've Received Your Message - De Crab Hotel & Suites",
      "complaint-followup",
      {
        firstName: data.firstName,
        lastName: data.lastName,
        subject: data.subject.replace(/_/g, " "),
        year: new Date().getFullYear(),
        logoUrl: `${process.env.FRONTEND_URL || "http://localhost:3000"}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send complaint follow-up email:", error);
  }

  return complaint;
}

export async function findAllComplaints(): Promise<Complaint[]> {
  const db = getDb();
  return db.select().from(schema.complaints);
}

export async function findComplaintById(id: string): Promise<Complaint | null> {
  const db = getDb();
  const [complaint] = await db.select().from(schema.complaints).where(eq(schema.complaints.id, id));
  return complaint || null;
}

export async function deleteComplaint(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.complaints).where(eq(schema.complaints.id, id)).returning();
  return result.length > 0;
}

export async function sendComplaintResponse(id: string, response: string): Promise<Complaint | null> {
  const db = getDb();
  const complaint = await findComplaintById(id);
  if (!complaint) return null;

  const existingResponses = complaint.responses || [];
  const updatedResponses = [...existingResponses, response];

  await db.update(schema.complaints)
    .set({ responses: updatedResponses, updatedAt: new Date() })
    .where(eq(schema.complaints.id, id));

  try {
    await sendHtmlEmail(
      complaint.email,
      "Re: Your Message to De Crab Hotel & Suites",
      "complaint-response",
      {
        firstName: complaint.firstName,
        lastName: complaint.lastName,
        message: response,
        year: new Date().getFullYear(),
        logoUrl: `${process.env.FRONTEND_URL || "http://localhost:3000"}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send complaint response email:", error);
  }

  return findComplaintById(id);
}

export async function updateComplaintStatus(id: string, status: string): Promise<Complaint | null> {
  const db = getDb();
  const complaint = await findComplaintById(id);
  if (!complaint) return null;

  await db.update(schema.complaints)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.complaints.id, id));

  return findComplaintById(id);
}
