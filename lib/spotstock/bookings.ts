import "server-only";
import { z } from "zod";
import { spotstockClient } from "./client";
import type {
  BookingRequestResponse,
  CreateBookingRequestInput,
} from "./types";

const REFERENCE_PATTERN = /^[a-zA-Z0-9._:@-]+$/;

const createBookingInputSchema = z.object({
  external_reference: z
    .string()
    .min(1)
    .max(100)
    .regex(REFERENCE_PATTERN, "Invalid external reference"),
  customer_subject: z
    .string()
    .min(1)
    .max(100)
    .regex(REFERENCE_PATTERN, "Invalid customer subject"),
  room_type_id: z.number().int().positive(),
  number_of_rooms: z.number().int().min(1).max(50),
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid check_in date"),
  check_out: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid check_out date"),
});

const idempotencyKeySchema = z
  .string()
  .min(1)
  .max(100)
  .regex(REFERENCE_PATTERN, "Invalid idempotency key");

export type CreateBookingResult = {
  created: boolean;
  booking: BookingRequestResponse["data"];
};

/**
 * POST /hotel/booking-requests (capability: hotel.bookings.manage)
 * 201 = created; 200 = identical request already exists (return the existing
 * record); 409 = key/reference conflict; 422 = invalid input.
 */
export async function createBookingRequest(
  input: CreateBookingRequestInput,
  idempotencyKey: string
): Promise<CreateBookingResult> {
  const body = createBookingInputSchema.parse(input);
  const key = idempotencyKeySchema.parse(idempotencyKey);

  const res = await spotstockClient.post<BookingRequestResponse>(
    "/hotel/booking-requests",
    body,
    { idempotencyKey: key }
  );

  // A 2xx here is either 201 (created) or 200 (identical request already exists);
  // the client does not expose the status code, so treat both as the record.
  return { created: true, booking: res.data };
}

/**
 * GET /hotel/booking-requests/{id} (capability: hotel.bookings.manage)
 * The SpotStock docs for this endpoint are inconsistent (id and reservation
 * shown as strings, a warehouse_id field present). Parse defensively: coerce
 * id with Number(), read only the fields we need, and never crash on extra or
 * missing fields.
 */
export async function getBookingRequest(id: number): Promise<BookingRequestResponse["data"]> {
  const raw = await spotstockClient.get<unknown>(`/hotel/booking-requests/${id}`, {
    revalidate: "no-store",
  });

  const defensiveSchema = z
    .object({
      data: z
        .object({
          id: z.union([z.number(), z.string()]).transform((v) => Number(v)),
          status: z.string(),
          amount: z.union([z.string(), z.number()]).transform((v) => String(v)),
          currency: z.string(),
          external_reference: z.string(),
          submitted_at: z.string().optional(),
          reservation: z.any().optional(),
        })
        .passthrough(),
    })
    .passthrough();

  const parsed = defensiveSchema.safeParse(raw);
  if (!parsed.success) {
    const keys = raw && typeof raw === "object" ? Object.keys(raw as Record<string, unknown>).join(",") : "?";
    console.warn(`SpotStock booking-requests/${id}: unexpected shape, top-level keys: ${keys}`);
    throw new Error("Unexpected response shape from SpotStock booking request");
  }

  const d = parsed.data.data;
  const reservation =
    d.reservation && typeof d.reservation === "object" && "state" in d.reservation
      ? {
          state: String((d.reservation as Record<string, unknown>).state ?? ""),
          expires_at:
            (d.reservation as Record<string, unknown>).expires_at != null
              ? String((d.reservation as Record<string, unknown>).expires_at)
              : null,
        }
      : { state: "", expires_at: null };

  return {
    id: d.id,
    external_reference: d.external_reference,
    status: d.status,
    submitted_at: d.submitted_at ?? "",
    currency: d.currency,
    amount: d.amount,
    reservation,
    room_type_id: Number((d as Record<string, unknown>).room_type_id ?? 0),
    number_of_rooms: Number((d as Record<string, unknown>).number_of_rooms ?? 0),
    check_in: String((d as Record<string, unknown>).check_in ?? ""),
    check_out: String((d as Record<string, unknown>).check_out ?? ""),
  };
}

/**
 * POST /hotel/booking-requests/{id}/cancel (capability: hotel.bookings.manage)
 * Only pending, unpaid requests can be cancelled; cancelling an already
 * cancelled request returns its current state. 422/409 means it can no longer
 * be cancelled online.
 */
export async function cancelBookingRequest(id: number): Promise<BookingRequestResponse["data"]> {
  const res = await spotstockClient.post<BookingRequestResponse>(
    `/hotel/booking-requests/${id}/cancel`
  );
  return res.data;
}
