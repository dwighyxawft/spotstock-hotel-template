import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL, { ssl: { rejectUnauthorized: false }, max: 1 });
try {
  const tables = await sql`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`;
  console.log("TABLES:", tables.map(t => t.tablename).join(", "));
} catch (e) {
  console.error("ERR:", e.message);
} finally {
  await sql.end();
}
