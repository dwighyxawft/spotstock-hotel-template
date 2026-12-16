import "server-only";

/**
 * POST /hotel/booking-requests (capability: hotel.bookings.manage)
 * Requires external_reference, customer_subject, room_type_id, number_of_rooms,
 * check_in, check_out and an Idempotency-Key header.
 */
export async function createBookingRequest(
  input: unknown
): Promise<never> {
  void input;
  throw new Error("Not implemented yet");
}

/** GET /hotel/booking-requests/{id} (capability: hotel.bookings.manage) */
export async function getBookingRequest(id: string): Promise<unknown> {
  void id;
  throw new Error("Not implemented yet");
}

/** POST /hotel/booking-requests/{id}/cancel (capability: hotel.bookings.manage) */
export async function cancelBookingRequest(id: string): Promise<unknown> {
  void id;
  throw new Error("Not implemented yet");
}
