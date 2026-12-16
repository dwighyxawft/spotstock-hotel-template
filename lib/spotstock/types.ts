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
