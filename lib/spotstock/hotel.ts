import "server-only";
import { z } from "zod";
import { spotstockClient } from "./client";
import { isSpotStockError } from "./errors";
import type {
  Paginated,
  RoomType,
  RoomTypeAvailability,
  RoomTypeAvailabilityResponse,
  RoomTypeListResponse,
  RoomTypeRate,
  RoomTypeRateResponse,
  RoomTypeResponse,
  AvailabilityQuery,
  FacilityListResponse,
  ServiceListResponse,
  HotelFacility,
  HotelService,
} from "./types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const MAX_STAY_NIGHTS = 31;

export class AvailabilityValidationError extends Error {
  field: string;
  constructor(message: string, field: string) {
    super(message);
    this.name = "AvailabilityValidationError";
    this.field = field;
  }
}

function todayInLagos(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

function nightsBetween(checkIn: string, checkOut: string): number {
  const ms = new Date(`${checkOut}T00:00:00Z`).getTime() - new Date(`${checkIn}T00:00:00Z`).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

function validateStay(query: AvailabilityQuery): void {
  if (!DATE_PATTERN.test(query.checkIn)) {
    throw new AvailabilityValidationError("Please choose a valid check-in date.", "checkIn");
  }
  if (!DATE_PATTERN.test(query.checkOut)) {
    throw new AvailabilityValidationError("Please choose a valid check-out date.", "checkOut");
  }
  if (query.checkOut <= query.checkIn) {
    throw new AvailabilityValidationError("Check-out must be after check-in.", "checkOut");
  }
  if (query.checkIn < todayInLagos()) {
    throw new AvailabilityValidationError("Check-in cannot be in the past.", "checkIn");
  }
  const nights = nightsBetween(query.checkIn, query.checkOut);
  if (nights > MAX_STAY_NIGHTS) {
    throw new AvailabilityValidationError(`Stays are limited to ${MAX_STAY_NIGHTS} nights.`, "checkOut");
  }
  if (query.adults !== undefined && query.adults < 1) {
    throw new AvailabilityValidationError("At least one adult is required.", "adults");
  }
  if (query.children !== undefined && query.children < 0) {
    throw new AvailabilityValidationError("Children cannot be negative.", "children");
  }
}

export async function listRoomTypes(
  { page = 1, perPage = 12, revalidate = 300 }: { page?: number; perPage?: number; revalidate?: number } = {}
): Promise<Paginated<RoomType>> {
  const clampedPerPage = Math.min(Math.max(1, perPage), 50);
  const clampedPage = Math.min(Math.max(1, page), 10_000);
  const res = await spotstockClient.get<RoomTypeListResponse>("/hotel/room-types", {
    query: { page: clampedPage, per_page: clampedPerPage },
    revalidate,
  });
  return { items: res.data, page: res.page, hasMore: res.has_more, currency: res.currency };
}

export async function getRoomType(id: number): Promise<RoomType | null> {
  try {
    const res = await spotstockClient.get<RoomTypeResponse>(`/hotel/room-types/${id}`, { revalidate: 300 });
    return res.data;
  } catch (error) {
    // 404 means "not found or unpublished"
    if (isSpotStockError(error) && error.status === 404) return null;
    throw error;
  }
}

export async function getRoomTypeRate(id: number): Promise<RoomTypeRate | null> {
  try {
    const res = await spotstockClient.get<RoomTypeRateResponse>(`/hotel/room-types/${id}/rates`, { revalidate: 300 });
    return res.data;
  } catch (error) {
    if (isSpotStockError(error) && error.status === 404) return null;
    throw error;
  }
}

export async function getRoomTypeAvailability(
  id: number,
  query: AvailabilityQuery
): Promise<RoomTypeAvailability | null> {
  validateStay(query);
  try {
    const res = await spotstockClient.get<RoomTypeAvailabilityResponse>(
      `/hotel/room-types/${id}/availability`,
      {
        query: {
          check_in: query.checkIn,
          check_out: query.checkOut,
          adults: query.adults,
          children: query.children,
        },
      }
    );
    return res.data;
  } catch (error) {
    if (isSpotStockError(error) && error.status === 422) {
      throw new AvailabilityValidationError("Those dates are not valid. Please adjust and try again.", "checkIn");
    }
    throw error;
  }
}

export async function listFacilities({ page = 1, perPage = 12 }: { page?: number; perPage?: number } = {}): Promise<Paginated<HotelFacility>> {
  const clampedPerPage = Math.min(Math.max(1, perPage), 50);
  const clampedPage = Math.min(Math.max(1, page), 10_000);
  const res = await spotstockClient.get<FacilityListResponse>("/hotel/facilities", {
    query: { page: clampedPage, per_page: clampedPerPage },
    revalidate: 300,
  });
  return { items: res.data, page: res.page, hasMore: res.has_more };
}

export async function listServices({ page = 1, perPage = 12 }: { page?: number; perPage?: number } = {}): Promise<Paginated<HotelService>> {
  const clampedPerPage = Math.min(Math.max(1, perPage), 50);
  const clampedPage = Math.min(Math.max(1, page), 10_000);
  const res = await spotstockClient.get<ServiceListResponse>("/hotel/services", {
    query: { page: clampedPage, per_page: clampedPerPage },
    revalidate: 300,
  });
  return { items: res.data, page: res.page, hasMore: res.has_more, currency: res.currency };
}

// Keep zod imported for shared validation use in this module's future extensions.
export const roomTypeIdSchema = z.coerce.number().int().positive();
