export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/middleware/auth";
import postgres from "postgres";

const EXPECTED_TABLES = [
  "admin",
  "booking_payments",
  "booking_requests",
  "additive",
  "complaints",
  "custom_eatable",
  "custom_ingredient",
  "custom_order",
  "custom_order_item",
  "drink",
  "drink_category",
  "guests",
  "menu",
  "menu_category",
  "soup",
  "transactions",
  "webhook_events",
];

const REMOVED_TABLES = [
  "room",
  "amenity",
  "feature",
  "room_amenities_amenity",
  "room_features_feature",
  "facility",
  "service",
  "reservation",
  "room_type_media",
];

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

function dbTarget(): { host: string; dbName: string } {
  const raw = process.env.DATABASE_URL ?? "";
  try {
    const url = new URL(raw);
    return { host: url.hostname, dbName: url.pathname.replace(/^\//, "") };
  } catch {
    return { host: "(not set)", dbName: "(not set)" };
  }
}

/**
 * Admin system check. Runs nothing automatically (the page calls this on
 * button click). Makes at most ONE SpotStock request per invocation and never
 * returns or logs any secret value.
 */
export async function POST(request: NextRequest) {
  const auth = verifyAuth(request);
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const checks: CheckResult[] = [];

  // 1. Required env vars present (names only, never values).
  const requiredEnv: [string, string | undefined][] = [
    ["DATABASE_URL", process.env.DATABASE_URL],
    ["SPOTSTOCK_ORIGIN", process.env.SPOTSTOCK_ORIGIN],
    ["SPOTSTOCK_INTEGRATION_TOKEN", process.env.SPOTSTOCK_INTEGRATION_TOKEN],
    ["PAYSTACK_SECRET_KEY", process.env.PAYSTACK_SECRET_KEY],
    ["JWT_SECRET", process.env.JWT_SECRET],
    ["NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL],
  ];
  for (const [name, value] of requiredEnv) {
    checks.push({ name: `Env: ${name}`, pass: Boolean(value), detail: value ? "present" : "missing" });
  }
  checks.push({
    name: "Env: BREVO_API_KEY (email)",
    pass: Boolean(process.env.BREVO_API_KEY),
    detail: process.env.BREVO_API_KEY ? "present" : "missing (emails disabled)",
  });
  checks.push({
    name: "Env: HOTEL_NOTIFICATION_EMAIL (staff email)",
    pass: Boolean(process.env.HOTEL_NOTIFICATION_EMAIL),
    detail: process.env.HOTEL_NOTIFICATION_EMAIL ? "present" : "missing (staff emails skipped)",
  });

  // 2. NEXT_PUBLIC_SITE_URL is a valid https URL.
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  let httpsOk = false;
  try {
    httpsOk = new URL(siteUrl).protocol === "https:";
  } catch {
    httpsOk = false;
  }
  checks.push({
    name: "NEXT_PUBLIC_SITE_URL is valid https",
    pass: httpsOk,
    detail: httpsOk ? "valid" : "not a valid https URL",
  });

  // 3. Database reachable + expected tables present + removed tables gone.
  const { host, dbName } = dbTarget();
  try {
    const client = postgres(process.env.DATABASE_URL!, {
      ssl: { rejectUnauthorized: false },
      max: 1,
      connect_timeout: 15,
    });
    try {
      const tables = await client`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
      checks.push({ name: "Database reachable", pass: true, detail: `host ${host}, database ${dbName}` });

      const present = new Set(tables.map((t) => String((t as Record<string, unknown>).tablename)));
      const missing = EXPECTED_TABLES.filter((t) => !present.has(t));
      checks.push({
        name: "Expected tables exist",
        pass: missing.length === 0,
        detail: missing.length === 0 ? "all present" : `missing: ${missing.join(", ")}`,
      });

      const lingering = REMOVED_TABLES.filter((t) => present.has(t));
      checks.push({
        name: "Removed tables are gone",
        pass: lingering.length === 0,
        detail: lingering.length === 0 ? "none present" : `still exist: ${lingering.join(", ")}`,
      });
    } finally {
      await client.end();
    }
  } catch (error) {
    checks.push({
      name: "Database reachable",
      pass: false,
      detail: `cannot connect (host ${host}, database ${dbName})`,
    });
  }

  // 4. Paystack key present (no call made to Paystack).
  checks.push({
    name: "Paystack key present (no call)",
    pass: Boolean(process.env.PAYSTACK_SECRET_KEY),
    detail: process.env.PAYSTACK_SECRET_KEY ? "present" : "missing",
  });

  // 5. Email provider configured.
  checks.push({
    name: "Email provider configured",
    pass: Boolean(process.env.BREVO_API_KEY),
    detail: process.env.BREVO_API_KEY ? "Brevo configured" : "BREVO_API_KEY missing",
  });

  // 6. SpotStock reachable — exactly ONE request, only on this click.
  const origin = process.env.SPOTSTOCK_ORIGIN;
  const token = process.env.SPOTSTOCK_INTEGRATION_TOKEN;
  if (origin && token) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(`${origin.replace(/\/$/, "")}/api/integrations/v1/hotel/room-types?per_page=1`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      checks.push({
        name: "SpotStock reachable",
        pass: res.ok,
        detail: `HTTP ${res.status}`,
      });
    } catch {
      checks.push({ name: "SpotStock reachable", pass: false, detail: "request failed or timed out" });
    }
  } else {
    checks.push({
      name: "SpotStock reachable",
      pass: false,
      detail: "SPOTSTOCK_ORIGIN or SPOTSTOCK_INTEGRATION_TOKEN missing; no request made",
    });
  }

  return NextResponse.json({ checks }, { status: 200 });
}
