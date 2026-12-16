import "server-only";
import { SpotStockError } from "./errors";

const TIMEOUT_MS = 15_000;

function getBaseUrl(): string {
  const origin = process.env.SPOTSTOCK_ORIGIN;
  if (!origin) throw new Error("SPOTSTOCK_ORIGIN is not configured");
  return `${origin.replace(/\/$/, "")}/api/integrations/v1`;
}

function getToken(): string {
  const token = process.env.SPOTSTOCK_INTEGRATION_TOKEN;
  if (!token) throw new Error("SPOTSTOCK_INTEGRATION_TOKEN is not configured");
  return token;
}

export interface RequestOptions {
  /** Query params; undefined/null values are skipped. */
  query?: Record<string, string | number | undefined | null>;
  /**
   * Next.js fetch caching: a number means `next: { revalidate: n }`;
   * 0 or "no-store" means `cache: "no-store"`. Default is no-store.
   */
  revalidate?: number | "no-store";
  idempotencyKey?: string;
}

type NextCacheOptions = { cache: "no-store" } | { next: { revalidate: number } };

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(`${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function cacheOptions(revalidate: RequestOptions["revalidate"]): NextCacheOptions {
  if (revalidate === undefined || revalidate === 0 || revalidate === "no-store") {
    return { cache: "no-store" as const };
  }
  return { next: { revalidate } };
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  opts: RequestOptions = {}
): Promise<T> {
  const url = buildUrl(path, opts.query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${getToken()}`,
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...cacheOptions(opts.revalidate),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await parseBody(response);
      const retryAfter = response.status === 429 ? response.headers.get("Retry-After") : null;
      const retryAfterSeconds = retryAfter ? Number(retryAfter) || undefined : undefined;
      // Log only method, path and status — never the token or response body.
      console.error(`SpotStock ${method} ${path} failed: status ${response.status}`);
      throw new SpotStockError(`SpotStock request failed (${response.status})`, {
        status: response.status,
        body: errorBody,
        path,
        retryAfterSeconds,
      });
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof SpotStockError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      console.error(`SpotStock ${method} ${path} failed: timeout`);
      throw new SpotStockError("SpotStock request timed out", { status: 0, body: null, path });
    }
    console.error(`SpotStock ${method} ${path} failed: network error`);
    throw new SpotStockError("SpotStock request failed", { status: 0, body: null, path });
  } finally {
    clearTimeout(timer);
  }
}

export const spotstockClient = {
  get<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    return request<T>("GET", path, undefined, opts);
  },
  post<T>(path: string, body?: unknown, opts: RequestOptions = {}): Promise<T> {
    return request<T>("POST", path, body, opts);
  },
};
