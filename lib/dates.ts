/** Date helpers shared by booking flow. Safe for client use. */

/** Whole nights between two YYYY-MM-DD dates (checkout - checkin). */
export function nightsBetween(checkIn: string, checkOut: string): number {
  const ms = new Date(`${checkOut}T00:00:00Z`).getTime() - new Date(`${checkIn}T00:00:00Z`).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

/** Today's date as YYYY-MM-DD in the Africa/Lagos time zone. */
export function todayInLagos(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}
