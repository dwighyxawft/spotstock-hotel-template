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

// ---------- amenity ----------
export const amenity = pgTable("amenity", {
  id: uuid("id").notNull().primaryKey(),
  name: varchar("name").notNull(),
});

// ---------- feature ----------
export const feature = pgTable("feature", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name").notNull(),
});

// ---------- room ----------
export const room = pgTable("room", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title").notNull(),
  guestsAllowed: integer("guestsAllowed").notNull(),
  bedType: varchar("bedType").notNull(),
  experienceDescription: text("experienceDescription").notNull(),
  pricePerNight: numeric("pricePerNight", { precision: 10, scale: 2 }).notNull(),
  availableCount: integer("availableCount").notNull(),
  images: text("images"), // TypeORM simple-array stored as comma-joined text
});

// ---------- room_amenities_amenity (join table) ----------
export const roomAmenities = pgTable("room_amenities_amenity", {
  roomId: uuid("roomId").notNull().references(() => room.id),
  amenityId: uuid("amenityId").notNull().references(() => amenity.id),
});

// ---------- room_features_feature (join table) ----------
export const roomFeatures = pgTable("room_features_feature", {
  roomId: uuid("roomId").notNull().references(() => room.id),
  featureId: uuid("featureId").notNull().references(() => feature.id),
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

// ---------- reservation ----------
export const reservation = pgTable("reservation", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("roomId").notNull().references(() => room.id),
  transactionId: integer("transactionId").notNull().references(() => transactions.id),
  clientName: varchar("clientName").notNull(),
  clientEmail: varchar("clientEmail").notNull(),
  clientPhone: varchar("clientPhone").notNull(),
  status: varchar("status").notNull(),
  checkInDate: timestamp("checkInDate").notNull(),
  checkOutDate: timestamp("checkOutDate").notNull(),
  nights: integer("nights").notNull(),
  numGuests: integer("numGuests").notNull(),
  numAdults: integer("numAdults").notNull(),
  numChildren: integer("numChildren").notNull(),
  amount: integer("amount").notNull(),
  checkinToken: varchar("checkinToken"),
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

// ---------- facility ----------
export const facility = pgTable("facility", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title").notNull(),
  description: varchar("description"),
  image: text("image"), // TypeORM simple-array stored as comma-joined text
  isActive: boolean("isActive").default(true).notNull(),
  isOpen: boolean("isOpen").default(true).notNull(),
  location: varchar("location"),
  experience: varchar("experience"),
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

// ---------- service ----------
export const service = pgTable("service", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title").notNull(),
  description: varchar("description"),
  isAvailable: boolean("isAvailable").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

// ---------- relations (for query API .with syntax) ----------
export const roomRelations = relations(room, ({ many }) => ({
  roomAmenities: many(roomAmenities),
  roomFeatures: many(roomFeatures),
  reservations: many(reservation),
}));

export const amenityRelations = relations(amenity, ({ many }) => ({
  roomAmenities: many(roomAmenities),
}));

export const featureRelations = relations(feature, ({ many }) => ({
  roomFeatures: many(roomFeatures),
}));

export const roomAmenitiesRelations = relations(roomAmenities, ({ one }) => ({
  room: one(room, {
    fields: [roomAmenities.roomId],
    references: [room.id],
    relationName: "roomAmenities",
  }),
  amenity: one(amenity, {
    fields: [roomAmenities.amenityId],
    references: [amenity.id],
    relationName: "amenityRooms",
  }),
}));

export const roomFeaturesRelations = relations(roomFeatures, ({ one }) => ({
  room: one(room, {
    fields: [roomFeatures.roomId],
    references: [room.id],
    relationName: "roomFeatures",
  }),
  feature: one(feature, {
    fields: [roomFeatures.featureId],
    references: [feature.id],
    relationName: "featureRooms",
  }),
}));

export const reservationRelations = relations(reservation, ({ one }) => ({
  room: one(room, { fields: [reservation.roomId], references: [room.id] }),
  transaction: one(transactions, { fields: [reservation.transactionId], references: [transactions.id] }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  reservation: one(reservation, { fields: [transactions.id], references: [reservation.transactionId] }),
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
export type Amenity = typeof amenity.$inferSelect;
export type NewAmenity = typeof amenity.$inferInsert;
export type Feature = typeof feature.$inferSelect;
export type NewFeature = typeof feature.$inferInsert;
export type Room = typeof room.$inferSelect;
export type NewRoom = typeof room.$inferInsert;
export type Reservation = typeof reservation.$inferSelect;
export type NewReservation = typeof reservation.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Complaint = typeof complaints.$inferSelect;
export type NewComplaint = typeof complaints.$inferInsert;
export type Drink = typeof drink.$inferSelect;
export type NewDrink = typeof drink.$inferInsert;
export type Facility = typeof facility.$inferSelect;
export type NewFacility = typeof facility.$inferInsert;
export type Menu = typeof menu.$inferSelect;
export type NewMenu = typeof menu.$inferInsert;
export type Service = typeof service.$inferSelect;
export type NewService = typeof service.$inferInsert;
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
