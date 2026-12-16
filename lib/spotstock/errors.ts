import "server-only";

/**
 * SpotStock Integration API error.
 *
 * Status meanings:
 * - 401: invalid, missing or expired credential (token).
 * - 403: credential valid but missing the required capability or entitlement.
 * - 404: resource unavailable or unpublished.
 * - 409: conflict (e.g. contact conflict, revoked subject, idempotency/reference clash).
 * - 422: invalid input (validation failed on SpotStock's side).
 * - 429: rate limited (60 requests/minute per application); check retryAfterSeconds.
 */
export class SpotStockError extends Error {
  status: number;
  body: unknown;
  path: string;
  retryAfterSeconds?: number;

  constructor(message: string, opts: { status: number; body: unknown; path: string; retryAfterSeconds?: number }) {
    super(message);
    this.name = "SpotStockError";
    this.status = opts.status;
    this.body = opts.body;
    this.path = opts.path;
    this.retryAfterSeconds = opts.retryAfterSeconds;
  }
}

export function isSpotStockError(e: unknown): e is SpotStockError {
  return e instanceof SpotStockError;
}
