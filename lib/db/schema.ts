import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  integer,
  numeric,
  serial,
  jsonb,
  date,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- admin ----------
export const admin = pgTable("admin", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
  email: varchar("email").notNull(),
  password: varchar("password").notNull(),
  role: varchar("role").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- room_type_media (local photos for SpotStock room types) ----------
export const roomTypeMedia = pgTable("room_type_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  spotstockRoomTypeId: integer("spotstockRoomTypeId").notNull().unique(),
  images: text("images").array().default([]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- transactions ----------
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  reference: varchar("reference").notNull(),
  amount: integer("amount").notNull(),
  currency: varchar("currency").notNull(),
  status: varchar("status").notNull(),
  channel: varchar("channel").notNull(),
  paidAt: timestamp("paidAt").notNull(),
  customerEmail: varchar("customerEmail").notNull(),
  acctNumber: varchar("acctNumber").notNull(),
  acctName: varchar("acctName").notNull(),
  bankName: varchar("bankName").notNull(),
  authorizationCode: varchar("authorizationCode"),
  refunded: boolean("refunded").default(false).notNull(),
  refundedAt: timestamp("refundedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- complaints ----------
export const complaints = pgTable("complaints", {
  id: uuid("id").defaultRandom().primaryKey(),
  firstName: varchar("firstName").notNull(),
  lastName: varchar("lastName").notNull(),
  email: varchar("email").notNull(),
  subject: varchar("subject").notNull(),
  message: text("message").notNull(),
  status: varchar("status").default("unresolved").notNull(),
  responses: text("responses").array().default([]),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- menu category ----------
export const menuCategory = pgTable("menu_category", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- drink category ----------
export const drinkCategory = pgTable("drink_category", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- drink ----------
export const drink = pgTable("drink", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title").notNull(),
  description: varchar("description").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  imageUrl: varchar("imageUrl"),
  categoryId: uuid("categoryId").references(() => drinkCategory.id),
  availability: varchar("availability").default("available").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- menu ----------
export const menu = pgTable("menu", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title").notNull(),
  description: varchar("description").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  imageUrl: varchar("imageUrl"),
  categoryId: uuid("categoryId").references(() => menuCategory.id),
  availability: varchar("availability").default("available").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- guests (booking identity; no guest login) ----------
export const guests = pgTable("guests", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
  nameKey: varchar("nameKey").notNull(),
  email: varchar("email").notNull(),
  phone: varchar("phone").notNull(),
  spotstockSubject: varchar("spotstockSubject", { length: 100 }).notNull().unique(),
  spotstockStatus: varchar("spotstockStatus").default("not_linked").notNull(),
  spotstockLinkedAt: timestamp("spotstockLinkedAt"),
  spotstockLastError: varchar("spotstockLastError"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, (t) => ({
  guestIdentityIdx: uniqueIndex("guests_email_phone_namekey_unique").on(t.email, t.phone, t.nameKey),
}));

// ---------- booking_requests (guest bookings backed by SpotStock) ----------
export const bookingRequests = pgTable("booking_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  publicToken: varchar("publicToken").notNull().unique(),
  guestId: uuid("guestId").notNull().references(() => guests.id),
  roomTypeId: integer("roomTypeId"),
  roomTypeName: varchar("roomTypeName").notNull(),
  numberOfRooms: integer("numberOfRooms").notNull(),
  adults: integer("adults").notNull(),
  children: integer("children").notNull(),
  specialRequests: text("specialRequests"),
  checkIn: date("checkIn").notNull(),
  checkOut: date("checkOut").notNull(),
  nights: integer("nights").notNull(),
  estimatedAmount: varchar("estimatedAmount").notNull(),
  currency: varchar("currency").notNull(),
  externalReference: varchar("externalReference").notNull().unique(),
  idempotencyKey: varchar("idempotencyKey").notNull().unique(),
  spotstockBookingId: integer("spotstockBookingId").unique(),
  spotstockStatus: varchar("spotstockStatus"),
  amount: varchar("amount"),
  reservationState: varchar("reservationState"),
  reservationExpiresAt: timestamp("reservationExpiresAt"),
  submittedAt: timestamp("submittedAt"),
  localStatus: varchar("localStatus").default("creating").notNull(),
  lastError: varchar("lastError"),
  confirmationEmailSentAt: timestamp("confirmationEmailSentAt"),
  paymentEmailSentAt: timestamp("paymentEmailSentAt"),
  staffEmailSentAt: timestamp("staffEmailSentAt"),
  lastRefreshedAt: timestamp("lastRefreshedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- booking_payments (one SpotStock/Paystack reference per booking) ----------
export const bookingPayments = pgTable("booking_payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  bookingRequestId: uuid("bookingRequestId").notNull().unique().references(() => bookingRequests.id),
  reference: varchar("reference").notNull().unique(),
  amountMinor: integer("amountMinor").notNull(),
  currency: varchar("currency").notNull(),
  paystackAuthorizationUrl: text("paystackAuthorizationUrl"),
  paystackAccessCode: varchar("paystackAccessCode"),
  localStatus: varchar("localStatus").default("pending").notNull(),
  paidAt: timestamp("paidAt"),
  paystackChannel: varchar("paystackChannel"),
  spotstockVerifyStatus: varchar("spotstockVerifyStatus").default("not_verified").notNull(),
  receiptStatus: varchar("receiptStatus"),
  advanceStatus: varchar("advanceStatus"),
  automaticFailure: varchar("automaticFailure"),
  settlementStatus: varchar("settlementStatus"),
  exception: varchar("exception"),
  verifyAttempts: integer("verifyAttempts").default(0).notNull(),
  lastVerifyError: varchar("lastVerifyError"),
  lastVerifiedAt: timestamp("lastVerifiedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- webhook_events (idempotency for provider webhooks) ----------
export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: varchar("provider").notNull(),
  eventKey: varchar("eventKey").notNull().unique(),
  receivedAt: timestamp("receivedAt").defaultNow().notNull(),
});

// ---------- relations (for query API .with syntax) ----------
export const bookingRequestRelations = relations(bookingRequests, ({ one }) => ({
  guest: one(guests, { fields: [bookingRequests.guestId], references: [guests.id] }),
}));

export const bookingPaymentRelations = relations(bookingPayments, ({ one }) => ({
  bookingRequest: one(bookingRequests, { fields: [bookingPayments.bookingRequestId], references: [bookingRequests.id] }),
}));

export const guestRelations = relations(guests, ({ many }) => ({
  bookings: many(bookingRequests),
}));

export const menuRelations = relations(menu, ({ one }) => ({
  category: one(menuCategory, { fields: [menu.categoryId], references: [menuCategory.id] }),
}));

export const drinkRelations = relations(drink, ({ one }) => ({
  category: one(drinkCategory, { fields: [drink.categoryId], references: [drinkCategory.id] }),
}));

// ---------- Open Kitchen: Custom Order Tables ----------
export const customEatable = pgTable("custom_eatable", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
  measuredIn: varchar("measuredIn").notNull(),
  pricePerMeasurement: numeric("pricePerMeasurement", { precision: 10, scale: 2 }).notNull(),
  image: varchar("image"),
  availability: varchar("availability").default("available").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const soup = pgTable("soup", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
  image: varchar("image"),
  price: numeric("price", { precision: 10, scale: 2 }),
  availability: varchar("availability").default("available").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const additive = pgTable("additive", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
  image: varchar("image"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  availability: varchar("availability").default("available").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const customIngredient = pgTable("custom_ingredient", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const customOrder = pgTable("custom_order", {
  id: uuid("id").defaultRandom().primaryKey(),
  transactionId: integer("transactionId").notNull().references(() => transactions.id),
  customerName: varchar("customerName").notNull(),
  customerEmail: varchar("customerEmail").notNull(),
  customerPhone: varchar("customerPhone").notNull(),
  status: varchar("status").default("pending").notNull(),
  pickupCode: varchar("pickupCode"),
  amount: integer("amount").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const customOrderItem = pgTable("custom_order_item", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("orderId").notNull().references(() => customOrder.id, { onDelete: "cascade" }),
  itemType: varchar("itemType").notNull(),
  eatableId: uuid("eatableId").references(() => customEatable.id),
  soupId: uuid("soupId").references(() => soup.id),
  additiveId: uuid("additiveId").references(() => additive.id),
  ingredientId: uuid("ingredientId").references(() => customIngredient.id),
  quantity: integer("quantity").notNull().default(1),
  level: varchar("level"),
  priceAtOrderTime: numeric("priceAtOrderTime", { precision: 10, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// Type exports
export type Admin = typeof admin.$inferSelect;
export type NewAdmin = typeof admin.$inferInsert;
export type RoomTypeMedia = typeof roomTypeMedia.$inferSelect;
export type NewRoomTypeMedia = typeof roomTypeMedia.$inferInsert;
export type Guest = typeof guests.$inferSelect;
export type NewGuest = typeof guests.$inferInsert;
export type BookingRequest = typeof bookingRequests.$inferSelect;
export type NewBookingRequest = typeof bookingRequests.$inferInsert;
export type BookingPayment = typeof bookingPayments.$inferSelect;
export type NewBookingPayment = typeof bookingPayments.$inferInsert;
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type NewWebhookEvent = typeof webhookEvents.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Complaint = typeof complaints.$inferSelect;
export type NewComplaint = typeof complaints.$inferInsert;
export type Drink = typeof drink.$inferSelect;
export type NewDrink = typeof drink.$inferInsert;
export type Menu = typeof menu.$inferSelect;
export type NewMenu = typeof menu.$inferInsert;
export type MenuCategory = typeof menuCategory.$inferSelect;
export type NewMenuCategory = typeof menuCategory.$inferInsert;
export type DrinkCategory = typeof drinkCategory.$inferSelect;
export type NewDrinkCategory = typeof drinkCategory.$inferInsert;
export type CustomEatable = typeof customEatable.$inferSelect;
export type NewCustomEatable = typeof customEatable.$inferInsert;
export type Soup = typeof soup.$inferSelect;
export type NewSoup = typeof soup.$inferInsert;
export type Additive = typeof additive.$inferSelect;
export type NewAdditive = typeof additive.$inferInsert;
export type CustomIngredient = typeof customIngredient.$inferSelect;
export type NewCustomIngredient = typeof customIngredient.$inferInsert;
export type CustomOrder = typeof customOrder.$inferSelect;
export type NewCustomOrder = typeof customOrder.$inferInsert;
export type CustomOrderItem = typeof customOrderItem.$inferSelect;
export type NewCustomOrderItem = typeof customOrderItem.$inferInsert;

// ---------- Open Kitchen relations ----------
export const customOrderRelations = relations(customOrder, ({ many }) => ({
  items: many(customOrderItem),
}));

export const customOrderItemRelations = relations(customOrderItem, ({ one }) => ({
  order: one(customOrder, { fields: [customOrderItem.orderId], references: [customOrder.id], relationName: "items" }),
  eatable: one(customEatable, { fields: [customOrderItem.eatableId], references: [customEatable.id], relationName: "eatableItems" }),
  soup: one(soup, { fields: [customOrderItem.soupId], references: [soup.id], relationName: "soupItems" }),
  additive: one(additive, { fields: [customOrderItem.additiveId], references: [additive.id], relationName: "additiveItems" }),
  ingredient: one(customIngredient, { fields: [customOrderItem.ingredientId], references: [customIngredient.id], relationName: "ingredientItems" }),
}));
