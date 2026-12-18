/**
 * Database health check.
 * Connects with DATABASE_URL (never printed), shows host + database name only,
 * then reports which expected tables exist, which are missing, and which
 * removed tables still linger. Exits non-zero if anything is wrong.
 *
 * Run with: npm run db:check
 */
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

const REQUIRED_COLUMNS: Record<string, string[]> = {
  booking_requests: ["staffPaymentEmailSentAt", "lastRefreshedAt"],
};

function hostAndDbName(): { host: string; dbName: string } {
  const raw = process.env.DATABASE_URL ?? "";
  try {
    const url = new URL(raw);
    return { host: url.hostname, dbName: url.pathname.replace(/^\//, "") };
  } catch {
    return { host: "(unparsable)", dbName: "(unparsable)" };
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const { host, dbName } = hostAndDbName();
  console.log(`Database host: ${host}`);
  console.log(`Database name: ${dbName}`);
  console.log("");

  const sql = postgres(process.env.DATABASE_URL, {
    ssl: { rejectUnauthorized: false },
    max: 1,
    connect_timeout: 15,
  });

  let failed = false;

  try {
    const rows = await sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
    const present = new Set(rows.map((r) => r.tablename));

    const missing = EXPECTED_TABLES.filter((t) => !present.has(t));
    const lingering = REMOVED_TABLES.filter((t) => present.has(t));

    console.log("Expected tables:");
    for (const t of EXPECTED_TABLES) {
      console.log(`  ${present.has(t) ? "OK      " : "MISSING "} ${t}`);
    }

    console.log("");
    console.log("Removed tables (should all be gone):");
    if (lingering.length === 0) {
      console.log("  OK       none present");
    } else {
      for (const t of lingering) {
        console.log(`  STILL EXISTS: ${t}`);
        failed = true;
      }
    }

    for (const [table, columns] of Object.entries(REQUIRED_COLUMNS)) {
      if (!present.has(table)) continue;
      const cols = await sql`
        SELECT column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = ${table}
      `;
      const colNames = new Set(cols.map((c) => c.column_name));
      for (const col of columns) {
        if (!colNames.has(col)) {
          console.error(`Missing column: ${table}.${col}`);
          failed = true;
        }
      }
    }

    if (missing.length > 0) {
      failed = true;
    }
  } catch (error) {
    console.error("Database check failed:", error instanceof Error ? error.message : error);
    failed = true;
  } finally {
    await sql.end();
  }

  if (failed) {
    console.error("");
    console.error("db:check FAILED — see items above.");
    process.exit(1);
  }

  console.log("");
  console.log("db:check passed.");
  process.exit(0);
}

main();
