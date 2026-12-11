export enum ReservationStatus {
  PENDING = "pending",
  PAID_NOT_CHECKED_IN = "paid_not_checked_in",
  CHECKED_IN = "checked_in",
  CHECKED_OUT = "checked_out",
  CANCELLED = "cancelled",
}

export enum TransactionStatus {
  PENDING = "pending",
  PAID = "paid",
  FAILED = "failed",
  REFUNDED = "refunded",
}

export enum ItemAvailability {
  AVAILABLE = "available",
  UNAVAILABLE = "unavailable",
}

export const CHECKOUT_HOUR = 18; // 6 PM
export const CHECKOUT_MINUTE = 0;
export const CHECKOUT_TIME_LABEL = "6:00 PM";

export function getCheckoutTime(date: Date): Date {
  const d = new Date(date);
  d.setHours(CHECKOUT_HOUR, CHECKOUT_MINUTE, 0, 0);
  return d;
}

export function getCheckInTime(date: Date): Date {
  // Check-in allowed any time on the check-in date; checkout is at 6 PM on checkout date
  return new Date(date);
}
