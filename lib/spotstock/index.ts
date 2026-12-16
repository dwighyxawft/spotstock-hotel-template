import "server-only";
import * as hotel from "./hotel";
import * as customers from "./customers";
import * as bookings from "./bookings";
import * as payments from "./payments";

export const spotstock = {
  hotel,
  customers,
  bookings,
  payments,
};

export {
  listRoomTypes,
  getRoomType,
  getRoomTypeRate,
  getRoomTypeAvailability,
  listFacilities,
  listServices,
  AvailabilityValidationError,
} from "./hotel";
export { onboardCustomer } from "./customers";
export { isSpotStockError, SpotStockError } from "./errors";
