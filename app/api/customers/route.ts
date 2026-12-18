export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import { getDb, schema } from "@/lib/db";
import { eq, desc, sql, and, ilike, or } from "drizzle-orm";
import { ensureGuestLinked } from "@/lib/guests/resolveGuest";

export async function GET(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = request.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit")) || 20));
  const linkStatus = sp.get("linkStatus") || "";
  const search = (sp.get("search") || "").trim();

  const db = getDb();
  const conditions = [];
  if (linkStatus) conditions.push(eq(schema.guests.spotstockStatus, linkStatus));
  if (search) {
    conditions.push(
      or(
        ilike(schema.guests.name, `%${search}%`),
        ilike(schema.guests.email, `%${search}%`),
        ilike(schema.guests.phone, `%${search}%`)
      )!
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select({
      guest: schema.guests,
      bookingCount: sql<number>`(
        SELECT count(*)::int FROM ${schema.bookingRequests}
        WHERE ${schema.bookingRequests.guestId} = ${schema.guests.id}
      )`,
    })
    .from(schema.guests)
    .where(where)
    .orderBy(desc(schema.guests.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.guests)
    .where(where);

  return NextResponse.json(
    {
      customers: rows.map((r) => ({
        id: r.guest.id,
        name: r.guest.name,
        email: r.guest.email,
        phone: r.guest.phone,
        spotstockSubject: r.guest.spotstockSubject,
        spotstockStatus: r.guest.spotstockStatus,
        spotstockLinkedAt: r.guest.spotstockLinkedAt,
        spotstockLastError: r.guest.spotstockLastError,
        bookingCount: r.bookingCount,
        createdAt: r.guest.createdAt,
      })),
      total: count,
      page,
      hasMore: page * limit < count,
    },
    { status: 200 }
  );
}

/** Detail (bookings + payments) or the retry-onboarding action. */
export async function POST(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const id = body?.id;
  const action = body?.action;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = getDb();
  const [guest] = await db.select().from(schema.guests).where(eq(schema.guests.id, id));
  if (!guest) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  if (action === "retry-onboarding") {
    if (guest.spotstockStatus === "linked") {
      return NextResponse.json({ error: "Already linked" }, { status: 400 });
    }
    if (guest.spotstockStatus === "conflict") {
      return NextResponse.json(
        { error: "Staff must link this customer in SpotStock (Customer links)" },
        { status: 409 }
      );
    }
    const updated = await ensureGuestLinked(guest);
    return NextResponse.json(
      { success: true, spotstockStatus: updated.spotstockStatus },
      { status: 200 }
    );
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
