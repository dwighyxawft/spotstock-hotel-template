import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __drizzleClient: ReturnType<typeof drizzle> | undefined;
  // eslint-disable-next-line no-var
  var __pgClient: ReturnType<typeof postgres> | undefined;
}

function getClient() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  if (!global.__pgClient) {
    global.__pgClient = postgres(process.env.DATABASE_URL, {
      ssl: { rejectUnauthorized: false }, // Compatible with Vercel and Neon
      prepare: false, // Required for serverless environments
      max: 1,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return global.__pgClient;
}

export function getDb() {
  if (!global.__drizzleClient) {
    global.__drizzleClient = drizzle(getClient(), { schema });
  }
  return global.__drizzleClient;
}

export * as schema from "./schema";
