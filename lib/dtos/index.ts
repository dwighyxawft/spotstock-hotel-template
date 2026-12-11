import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const createAdminSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "superadmin"]).optional().default("admin"),
});

export const updateAdminSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  email: z.string().email("Invalid email address").optional(),
  password: z.string().min(6, "Password must be at least 6 characters").optional(),
  role: z.enum(["admin", "superadmin"]).optional(),
  active: z.boolean().optional(),
});

export const createAmenitySchema = z.object({
  name: z.string().min(1, "Name is required"),
});

export const updateAmenitySchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
});

export const createFeatureSchema = z.object({
  title: z.string().min(1, "Title is required"),
});

export const updateFeatureSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
});

export const createRoomSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  experienceDescription: z.string().optional(),
  bedType: z.string().optional(),
  price: z.coerce.number().min(1, "Price must be at least 1"),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1"),
  availableCount: z.coerce.number().min(0, "Available count must be 0 or more").optional().default(1),
  amenities: z.array(z.string()).optional(),
  featureIds: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  available: z.coerce.boolean().optional().default(true),
});

export const updateRoomSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  description: z.string().optional(),
  experienceDescription: z.string().optional(),
  bedType: z.string().optional(),
  price: z.coerce.number().min(1, "Price must be at least 1").optional(),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1").optional(),
  availableCount: z.coerce.number().min(0, "Available count must be 0 or more").optional(),
  amenities: z.array(z.string()).optional(),
  featureIds: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  available: z.coerce.boolean().optional(),
});

export const createReservationSchema = z.object({
  roomId: z.string().uuid("Invalid room ID"),
  guestName: z.string().min(1, "Guest name is required"),
  guestEmail: z.string().email("Invalid email address"),
  guestPhone: z.string().optional(),
  checkInDate: z.string().min(1, "Check-in date is required"),
  checkOutDate: z.string().min(1, "Check-out date is required"),
  numberOfGuests: z.coerce.number().min(1, "At least 1 guest required"),
  numAdults: z.coerce.number().min(0, "Adults must be 0 or more").optional().default(1),
  numChildren: z.coerce.number().min(0, "Children must be 0 or more").optional().default(0),
});

export const createManualReservationSchema = z.object({
  roomId: z.string().uuid("Invalid room ID"),
  guestName: z.string().min(1, "Guest name is required"),
  guestEmail: z.string().email("Invalid email address"),
  guestPhone: z.string().optional(),
  checkInDate: z.string().min(1, "Check-in date is required"),
  checkOutDate: z.string().min(1, "Check-out date is required"),
  numberOfGuests: z.coerce.number().min(1, "At least 1 guest required"),
  numAdults: z.coerce.number().min(0, "Adults must be 0 or more").optional().default(1),
  numChildren: z.coerce.number().min(0, "Children must be 0 or more").optional().default(0),
  totalPrice: z.coerce.number().min(1, "Total price must be at least 1"),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
});

export const updateReservationStatusSchema = z.object({
  status: z.enum(["pending", "paid_not_checked_in", "checked_in", "checked_out", "cancelled"]),
});

export const checkinSchema = z.object({
  token: z.string().min(1, "Check-in token is required"),
});

export const createComplaintSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  subject: z.enum(["complaint", "general_enquiry", "others"], {
    errorMap: () => ({ message: "Please select a valid subject type" }),
  }),
  message: z.string().min(1, "Message is required"),
  roomNumber: z.string().optional(),
});

export const createMenuCategorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
});

export const updateMenuCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").optional(),
});

export const createDrinkCategorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
});

export const updateDrinkCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").optional(),
});

export const createDrinkSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  price: z.coerce.number().min(1, "Price must be at least 1"),
  imageUrl: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  availability: z.enum(["available", "unavailable"]).optional().default("available"),
});

export const updateDrinkSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  description: z.string().optional(),
  price: z.coerce.number().min(1, "Price must be at least 1").optional(),
  imageUrl: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  availability: z.enum(["available", "unavailable"]).optional(),
});

export const createFacilitySchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  images: z.array(z.string()).optional(),
  isActive: z.coerce.boolean().optional().default(true),
  isOpen: z.coerce.boolean().optional().default(true),
});

export const updateFacilitySchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  description: z.string().optional(),
  images: z.array(z.string()).optional(),
  isActive: z.coerce.boolean().optional(),
  isOpen: z.coerce.boolean().optional(),
});

export const createMenuItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  price: z.coerce.number().min(1, "Price must be at least 1"),
  imageUrl: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  availability: z.enum(["available", "unavailable"]).optional().default("available"),
});

export const updateMenuItemSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  description: z.string().optional(),
  price: z.coerce.number().min(1, "Price must be at least 1").optional(),
  imageUrl: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  availability: z.enum(["available", "unavailable"]).optional(),
});

export const createServiceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  isAvailable: z.coerce.boolean().optional().default(true),
});

export const updateServiceSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  description: z.string().optional(),
  isAvailable: z.coerce.boolean().optional(),
});

export const updateTransactionSchema = z.object({
  status: z.enum(["pending", "paid", "failed", "refunded"]),
});

export const complaintResponseSchema = z.object({
  response: z.string().min(1, "Response is required"),
});

export const updateComplaintStatusSchema = z.object({
  status: z.enum(["resolved", "unresolved"]),
});

// ---------- Open Kitchen: Custom Order DTOs ----------
export const createCustomEatableSchema = z.object({
  name: z.string().min(1, "Name is required"),
  measuredIn: z.string().min(1, "Measurement unit is required"),
  pricePerMeasurement: z.coerce.number().min(0, "Price must be 0 or more"),
  image: z.string().optional(),
  availability: z.enum(["available", "unavailable"]).optional().default("available"),
});

export const updateCustomEatableSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  measuredIn: z.string().min(1, "Measurement unit is required").optional(),
  pricePerMeasurement: z.coerce.number().min(0).optional(),
  image: z.string().optional(),
  availability: z.enum(["available", "unavailable"]).optional(),
});

export const createSoupSchema = z.object({
  name: z.string().min(1, "Name is required"),
  image: z.string().optional(),
  price: z.coerce.number().min(0).optional().nullable(),
  availability: z.enum(["available", "unavailable"]).optional().default("available"),
});

export const updateSoupSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  image: z.string().optional(),
  price: z.coerce.number().min(0).optional().nullable(),
  availability: z.enum(["available", "unavailable"]).optional(),
});

export const createAdditiveSchema = z.object({
  name: z.string().min(1, "Name is required"),
  image: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be 0 or more"),
  availability: z.enum(["available", "unavailable"]).optional().default("available"),
});

export const updateAdditiveSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  image: z.string().optional(),
  price: z.coerce.number().min(0).optional(),
  availability: z.enum(["available", "unavailable"]).optional(),
});

export const createCustomIngredientSchema = z.object({
  title: z.string().min(1, "Title is required"),
});

export const updateCustomIngredientSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
});

export const createCustomOrderSchema = z.object({
  customerName: z.string().min(1, "Name is required"),
  customerEmail: z.string().email("Invalid email address"),
  customerPhone: z.string().min(1, "Phone is required"),
  eatableId: z.string().uuid().nullable(),
  eatableQuantity: z.number().min(1).default(1),
  soups: z.array(z.object({
    id: z.string().uuid(),
    quantity: z.number().min(1),
  })),
  additives: z.array(z.object({
    id: z.string().uuid(),
    quantity: z.number().min(1),
  })),
  ingredientMode: z.enum(["default", "custom"]).default("default"),
  ingredients: z.array(z.object({
    id: z.string().uuid(),
    level: z.enum(["low", "moderate", "high"]),
  })),
  amount: z.number().min(0),
  paymentMethod: z.enum(["paystack", "transfer"]),
  transferDetails: z.object({
    acctNumber: z.string().optional(),
    acctName: z.string().optional(),
    bankName: z.string().optional(),
  }).optional(),
});

export const createManualCustomOrderSchema = z.object({
  customerName: z.string().min(1, "Name is required"),
  customerEmail: z.string().email("Invalid email address"),
  customerPhone: z.string().min(1, "Phone is required"),
  eatableId: z.string().uuid().nullable(),
  eatableQuantity: z.number().min(1).default(1),
  soups: z.array(z.object({
    id: z.string().uuid(),
    quantity: z.number().min(1),
  })),
  additives: z.array(z.object({
    id: z.string().uuid(),
    quantity: z.number().min(1),
  })),
  ingredientMode: z.enum(["default", "custom"]).default("default"),
  ingredients: z.array(z.object({
    id: z.string().uuid(),
    level: z.enum(["low", "moderate", "high"]),
  })),
  amount: z.number().min(0),
  status: z.string().optional(),
  paymentMethod: z.enum(["cash", "transfer"]).optional(),
  transferDetails: z.object({
    acctNumber: z.string().optional(),
    acctName: z.string().optional(),
    bankName: z.string().optional(),
  }).optional(),
});

export const updateCustomOrderStatusSchema = z.object({
  status: z.enum(["pending", "paid", "ready_for_pickup", "picked_up", "cancelled"]),
});

export const pickupSchema = z.object({
  pickupCode: z.string().min(1, "Pickup code is required"),
});

export const deleteImageSchema = z.object({
  imageUrl: z.string().min(1, "Image URL is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>;
export type CreateAmenityInput = z.infer<typeof createAmenitySchema>;
export type UpdateAmenityInput = z.infer<typeof updateAmenitySchema>;
export type CreateFeatureInput = z.infer<typeof createFeatureSchema>;
export type UpdateFeatureInput = z.infer<typeof updateFeatureSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type CreateReservationInput = z.infer<typeof createReservationSchema>;
export type CreateManualReservationInput = z.infer<typeof createManualReservationSchema>;
export type UpdateReservationStatusInput = z.infer<typeof updateReservationStatusSchema>;
export type CheckinInput = z.infer<typeof checkinSchema>;
export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type CreateMenuCategoryInput = z.infer<typeof createMenuCategorySchema>;
export type UpdateMenuCategoryInput = z.infer<typeof updateMenuCategorySchema>;
export type CreateDrinkCategoryInput = z.infer<typeof createDrinkCategorySchema>;
export type UpdateDrinkCategoryInput = z.infer<typeof updateDrinkCategorySchema>;
export type CreateDrinkInput = z.infer<typeof createDrinkSchema>;
export type UpdateDrinkInput = z.infer<typeof updateDrinkSchema>;
export type CreateFacilityInput = z.infer<typeof createFacilitySchema>;
export type UpdateFacilityInput = z.infer<typeof updateFacilitySchema>;
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
