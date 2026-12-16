import "server-only";

export interface RoomTypeCapacity {
  adults: number;
  children: number;
}

export interface RoomType {
  id: number;
  name: string;
  description: string | null;
  capacity: RoomTypeCapacity;
  /** Decimal string; null when no rate is set. Never convert to number for storage. */
  base_nightly_rate: string | null;
  currency: string;
}

export interface RoomTypeListResponse {
  data: RoomType[];
  page: number;
  has_more: boolean;
  currency: string;
}

export interface RoomTypeResponse {
  data: RoomType;
}

export interface RoomTypeRate {
  room_type_id: string;
  /** Decimal string. */
  nightly_rate: string;
  currency: string;
}

export interface RoomTypeRateResponse {
  data: RoomTypeRate;
}

export interface RoomTypeAvailability {
  room_type_id: string;
  check_in: string;
  check_out: string;
  /** May be null; treat null as "unknown / unavailable". */
  available_rooms: number | null;
}

export interface RoomTypeAvailabilityResponse {
  data: RoomTypeAvailability;
}

export interface HotelFacility {
  id: number;
  name: string;
}

export interface FacilityListResponse {
  data: HotelFacility[];
  page: number;
  has_more: boolean;
}

export interface HotelService {
  id: number;
  name: string;
  /** Decimal string. */
  price: string;
}

export interface ServiceListResponse {
  data: HotelService[];
  page: number;
  has_more: boolean;
  currency: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  hasMore: boolean;
  currency?: string;
}

export interface AvailabilityQuery {
  checkIn: string;
  checkOut: string;
  adults?: number;
  children?: number;
}

export interface CreateBookingRequestInput {
  external_reference: string;
  customer_subject: string;
  room_type_id: number;
  number_of_rooms: number;
  check_in: string;
  check_out: string;
}

export interface BookingReservation {
  state: string;
  expires_at: string | null;
}

export interface BookingRequest {
  id: number;
  external_reference: string;
  status: string;
  submitted_at: string;
  currency: string;
  /** Decimal string. */
  amount: string;
  reservation: BookingReservation;
  room_type_id: number;
  number_of_rooms: number;
  check_in: string;
  check_out: string;
}

export interface BookingRequestResponse {
  data: BookingRequest;
}

export type AdvanceStatus = "applied" | "refund_recorded" | "unapplied" | null;

export interface SpotstockPayment {
  reference: string;
  kind: "order" | "booking";
  transaction_id: number;
  /** Integer minor units. */
  amount_minor: number;
  currency: string;
  receipt_status: string;
  exception: string | null;
  advance_status: AdvanceStatus;
  automatic_failure: string | null;
  settlement_status: "settled" | "unsettled";
}

export interface SpotstockPaymentResponse {
  data: SpotstockPayment;
}
