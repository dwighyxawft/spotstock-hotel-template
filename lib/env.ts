import { z } from "zod";

/**
 * Server-side environment variable validation.
 *
 * Import `serverEnv` from server-only code (server components, route handlers,
 * "use server" actions). It throws a clear error naming the missing variable —
 * never its value. Call `getServerEnv()` where a throw at import time would be
 * disruptive; it validates lazily and caches.
 *
 * Optional variables are not included in the schema, so importing this module
 * never crashes the build when they are absent.
 */
const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SPOTSTOCK_ORIGIN: z.string().url("SPOTSTOCK_ORIGIN must be a valid URL"),
  SPOTSTOCK_INTEGRATION_TOKEN: z.string().min(1, "SPOTSTOCK_INTEGRATION_TOKEN is required"),
  PAYSTACK_SECRET_KEY: z.string().min(1, "PAYSTACK_SECRET_KEY is required"),
  JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url("NEXT_PUBLIC_SITE_URL must be a valid URL")
    .refine((v) => v.startsWith("https://"), "NEXT_PUBLIC_SITE_URL must start with https://"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;

  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => {
        const name = issue.path.join(".");
        return `  - ${name || "(unknown variable)"}: ${issue.message}`;
      })
      .join("\n");
    throw new Error(
      `Environment validation failed. Fix these variables in your hosting settings or .env:\n${issues}`
    );
  }

  cached = result.data;
  return cached;
}

/** Kept for callers that want validation at import time (e.g. route modules). */
export const serverEnv = new Proxy({} as ServerEnv, {
  get(_target, prop: string) {
    return getServerEnv()[prop as keyof ServerEnv];
  },
});
