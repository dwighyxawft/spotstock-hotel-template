import { isSpotStockError } from "@/lib/spotstock/errors";

export const UNAVAILABLE_MESSAGE =
  "This information is temporarily unavailable. Please try again shortly.";

/**
 * Returns true when the error should be shown to users as the generic
 * "temporarily unavailable" message. Never log or render the error body.
 * The caller logs the status server-side.
 */
export function isProviderOutage(error: unknown): boolean {
  if (!isSpotStockError(error)) return false;
  return (
    error.status === 0 || // timeout / network
    error.status === 401 ||
    error.status === 403 ||
    error.status === 429 ||
    error.status >= 500
  );
}
