import { getDb, schema } from "@/lib/db";
import { eq, inArray } from "drizzle-orm";
import type { CustomEatable, Soup, Additive, CustomIngredient, CustomOrder, CustomOrderItem } from "@/lib/db/schema";
import { initializeTransaction } from "@/lib/providers/paystack";
import { sendHtmlEmail } from "@/lib/providers/mailer";
import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";

async function lazyCreateTransaction(data: any) {
  const { createTransaction } = await import("./transaction.service");
  return createTransaction(data);
}
async function lazyUpdateTransactionById(id: number, data: any) {
  const { updateTransactionById } = await import("./transaction.service");
  return updateTransactionById(id, data);
}
async function lazyFindTransactionById(id: string) {
  const { findTransactionById } = await import("./transaction.service");
  return findTransactionById(id);
}

function getBaseUrl(): string {
  return process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";
}

function generatePickupCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 10; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `PICKUP-${code}`;
}

// ---------- Eatables ----------
export async function findAllEatables(): Promise<CustomEatable[]> {
  const db = getDb();
  return db.select().from(schema.customEatable);
}

export async function findEatableById(id: string): Promise<CustomEatable | null> {
  const db = getDb();
  const [eatable] = await db.select().from(schema.customEatable).where(eq(schema.customEatable.id, id));
  return eatable || null;
}

export async function createEatable(data: { name: string; measuredIn: string; pricePerMeasurement: string; image?: string; availability?: string }): Promise<CustomEatable> {
  const db = getDb();
  const [eatable] = await db.insert(schema.customEatable).values({
    name: data.name,
    measuredIn: data.measuredIn,
    pricePerMeasurement: String(data.pricePerMeasurement),
    image: data.image || null,
    availability: data.availability || "available",
  }).returning();
  return eatable;
}

export async function updateEatable(id: string, data: Record<string, unknown>): Promise<CustomEatable | null> {
  const db = getDb();
  if (data.pricePerMeasurement !== undefined) data.pricePerMeasurement = String(data.pricePerMeasurement);
  await db.update(schema.customEatable).set({ ...data, updatedAt: new Date() }).where(eq(schema.customEatable.id, id));
  return findEatableById(id);
}

export async function deleteEatable(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.customEatable).where(eq(schema.customEatable.id, id)).returning();
  return result.length > 0;
}

// ---------- Soups ----------
export async function findAllSoups(): Promise<Soup[]> {
  const db = getDb();
  return db.select().from(schema.soup);
}

export async function findSoupById(id: string): Promise<Soup | null> {
  const db = getDb();
  const [soup] = await db.select().from(schema.soup).where(eq(schema.soup.id, id));
  return soup || null;
}

export async function createSoup(data: { name: string; image?: string; price?: string | null; availability?: string }): Promise<Soup> {
  const db = getDb();
  const [soup] = await db.insert(schema.soup).values({
    name: data.name,
    image: data.image || null,
    price: data.price ? String(data.price) : null,
    availability: data.availability || "available",
  }).returning();
  return soup;
}

export async function updateSoup(id: string, data: Record<string, unknown>): Promise<Soup | null> {
  const db = getDb();
  if (data.price !== undefined) data.price = data.price ? String(data.price) : null;
  await db.update(schema.soup).set({ ...data, updatedAt: new Date() }).where(eq(schema.soup.id, id));
  return findSoupById(id);
}

export async function deleteSoup(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.soup).where(eq(schema.soup.id, id)).returning();
  return result.length > 0;
}

// ---------- Additives ----------
export async function findAllAdditives(): Promise<Additive[]> {
  const db = getDb();
  return db.select().from(schema.additive);
}

export async function findAdditiveById(id: string): Promise<Additive | null> {
  const db = getDb();
  const [additive] = await db.select().from(schema.additive).where(eq(schema.additive.id, id));
  return additive || null;
}

export async function createAdditive(data: { name: string; image?: string; price: string; availability?: string }): Promise<Additive> {
  const db = getDb();
  const [additive] = await db.insert(schema.additive).values({
    name: data.name,
    image: data.image || null,
    price: String(data.price),
    availability: data.availability || "available",
  }).returning();
  return additive;
}

export async function updateAdditive(id: string, data: Record<string, unknown>): Promise<Additive | null> {
  const db = getDb();
  if (data.price !== undefined) data.price = String(data.price);
  await db.update(schema.additive).set({ ...data, updatedAt: new Date() }).where(eq(schema.additive.id, id));
  return findAdditiveById(id);
}

export async function deleteAdditive(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.additive).where(eq(schema.additive.id, id)).returning();
  return result.length > 0;
}

// ---------- Ingredients ----------
export async function findAllCustomIngredients(): Promise<CustomIngredient[]> {
  const db = getDb();
  return db.select().from(schema.customIngredient);
}

export async function createCustomIngredient(data: { title: string }): Promise<CustomIngredient> {
  const db = getDb();
  const [ingredient] = await db.insert(schema.customIngredient).values({ title: data.title }).returning();
  return ingredient;
}

export async function updateCustomIngredient(id: string, data: { title?: string }): Promise<CustomIngredient | null> {
  const db = getDb();
  const [ingredient] = await db.update(schema.customIngredient).set({ ...data, updatedAt: new Date() }).where(eq(schema.customIngredient.id, id)).returning();
  return ingredient || null;
}

export async function deleteCustomIngredient(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.customIngredient).where(eq(schema.customIngredient.id, id)).returning();
  return result.length > 0;
}

// ---------- Custom Orders ----------

export interface OrderItemDetail {
  id: string;
  itemType: string;
  eatableId: string | null;
  soupId: string | null;
  additiveId: string | null;
  ingredientId: string | null;
  quantity: number;
  level: string | null;
  priceAtOrderTime: string;
  eatable?: CustomEatable | null;
  soup?: Soup | null;
  additive?: Additive | null;
  ingredient?: CustomIngredient | null;
}

export interface FrontendCustomOrder {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  pickupCode: string | null;
  amount: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDetail[];
  ingredientMode: "default" | "custom";
  transaction?: any;
  paymentStatus?: string;
}

async function getOrderItems(orderId: string): Promise<OrderItemDetail[]> {
  const db = getDb();
  const items = await db.select().from(schema.customOrderItem).where(eq(schema.customOrderItem.orderId, orderId));
  const result: OrderItemDetail[] = [];
  for (const item of items) {
    let eatable: CustomEatable | null = null;
    let soup: Soup | null = null;
    let additive: Additive | null = null;
    let ingredient: CustomIngredient | null = null;
    if (item.eatableId) eatable = await findEatableById(item.eatableId);
    if (item.soupId) soup = await findSoupById(item.soupId);
    if (item.additiveId) additive = await findAdditiveById(item.additiveId);
    if (item.ingredientId) {
      const db2 = getDb();
      const [ing] = await db2.select().from(schema.customIngredient).where(eq(schema.customIngredient.id, item.ingredientId));
      ingredient = ing || null;
    }
    result.push({
      id: item.id,
      itemType: item.itemType,
      eatableId: item.eatableId,
      soupId: item.soupId,
      additiveId: item.additiveId,
      ingredientId: item.ingredientId,
      quantity: item.quantity,
      level: item.level,
      priceAtOrderTime: item.priceAtOrderTime,
      eatable,
      soup,
      additive,
      ingredient,
    });
  }
  return result;
}

async function transformOrderForFrontend(o: CustomOrder): Promise<FrontendCustomOrder> {
  const items = await getOrderItems(o.id);
  const hasIngredientItems = items.some((i) => i.itemType === "ingredient");
  const result: FrontendCustomOrder = {
    id: o.id,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    customerPhone: o.customerPhone,
    status: o.status,
    pickupCode: o.pickupCode || null,
    amount: o.amount,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items,
    ingredientMode: hasIngredientItems ? "custom" : "default",
  };
  try {
    const tx = await lazyFindTransactionById(o.transactionId);
    if (tx) {
      result.transaction = tx;
      result.paymentStatus = tx.status;
    }
  } catch {}
  return result;
}

async function sendPaymentSuccessEmail(orderId: string, plainCode: string): Promise<void> {
  try {
    const order = await findCustomOrderById(orderId);
    if (!order) return;
    const baseUrl = getBaseUrl();
    await sendHtmlEmail(
      order.customerEmail,
      "Custom Order Payment Confirmed - De Crab Hotel & Suites Open Kitchen",
      "custom-order-paid",
      {
        name: order.customerName,
        orderId: order.id.slice(0, 8).toUpperCase(),
        pickupCode: plainCode,
        amount: order.amount.toLocaleString(),
        frontendUrl: baseUrl,
        id: order.id,
        year: new Date().getFullYear(),
        logoUrl: `${baseUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send custom order payment email:", error);
  }
}

async function sendReadyForPickupEmail(orderId: string): Promise<void> {
  try {
    const order = await findCustomOrderById(orderId);
    if (!order) return;
    const baseUrl = getBaseUrl();
    await sendHtmlEmail(
      order.customerEmail,
      "Your Order is Ready for Pickup! - De Crab Hotel & Suites Open Kitchen",
      "custom-order-ready",
      {
        name: order.customerName,
        orderId: order.id.slice(0, 8).toUpperCase(),
        frontendUrl: baseUrl,
        id: order.id,
        year: new Date().getFullYear(),
        logoUrl: `${baseUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send ready-for-pickup email:", error);
  }
}

async function sendPickedUpEmail(orderId: string): Promise<void> {
  try {
    const order = await findCustomOrderById(orderId);
    if (!order) return;
    const baseUrl = getBaseUrl();
    await sendHtmlEmail(
      order.customerEmail,
      "Your Custom Order Has Been Picked Up - De Crab Hotel & Suites Open Kitchen",
      "custom-order-picked-up",
      {
        name: order.customerName,
        orderId: order.id.slice(0, 8).toUpperCase(),
        frontendUrl: baseUrl,
        id: order.id,
        year: new Date().getFullYear(),
        logoUrl: `${baseUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send picked-up email:", error);
  }
}

export async function generatePickupCodeForOrder(orderId: string): Promise<void> {
  const db = getDb();
  const order = await findCustomOrderById(orderId);
  if (!order || order.pickupCode) return;
  const plainCode = generatePickupCode();
  const hashedCode = await bcrypt.hash(plainCode, 10);
  await db.update(schema.customOrder).set({ pickupCode: hashedCode, updatedAt: new Date() }).where(eq(schema.customOrder.id, orderId));
  await sendPaymentSuccessEmail(orderId, plainCode);
}

interface OrderItemInput {
  id: string;
  quantity?: number;
  level?: string;
}

interface CreateOrderData {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  eatableId: string | null;
  eatableQuantity: number;
  soups: OrderItemInput[];
  additives: OrderItemInput[];
  ingredientMode: "default" | "custom";
  ingredients: OrderItemInput[];
  amount: number;
  transferDetails?: { acctNumber?: string; acctName?: string; bankName?: string };
}

async function insertOrderItems(orderId: string, data: CreateOrderData): Promise<void> {
  const db = getDb();
  const items: Array<{
    orderId: string;
    itemType: string;
    eatableId: string | null;
    soupId: string | null;
    additiveId: string | null;
    ingredientId: string | null;
    quantity: number;
    level: string | null;
    priceAtOrderTime: string;
  }> = [];

  if (data.eatableId) {
    const eatable = await findEatableById(data.eatableId);
    if (eatable) {
      items.push({
        orderId,
        itemType: "eatable",
        eatableId: data.eatableId,
        soupId: null,
        additiveId: null,
        ingredientId: null,
        quantity: data.eatableQuantity,
        level: null,
        priceAtOrderTime: eatable.pricePerMeasurement,
      });
    }
  }

  for (const s of data.soups) {
    const soup = await findSoupById(s.id);
    if (soup) {
      items.push({
        orderId,
        itemType: "soup",
        eatableId: null,
        soupId: s.id,
        additiveId: null,
        ingredientId: null,
        quantity: s.quantity || 1,
        level: null,
        priceAtOrderTime: soup.price || "0",
      });
    }
  }

  for (const a of data.additives) {
    const additive = await findAdditiveById(a.id);
    if (additive) {
      items.push({
        orderId,
        itemType: "additive",
        eatableId: null,
        soupId: null,
        additiveId: a.id,
        ingredientId: null,
        quantity: a.quantity || 1,
        level: null,
        priceAtOrderTime: additive.price,
      });
    }
  }

  if (data.ingredientMode === "custom") {
    for (const ing of data.ingredients) {
      items.push({
        orderId,
        itemType: "ingredient",
        eatableId: null,
        soupId: null,
        additiveId: null,
        ingredientId: ing.id,
        quantity: 1,
        level: ing.level || "moderate",
        priceAtOrderTime: "0",
      });
    }
  }

  if (items.length > 0) {
    await db.insert(schema.customOrderItem).values(items);
  }
}

export async function createCustomOrder(data: CreateOrderData & { paymentMethod: string }): Promise<{ order: FrontendCustomOrder; authUrl: string }> {
  const db = getDb();
  const ref = uuidv4();

  const { transaction } = await lazyCreateTransaction({
    reservationId: "",
    amount: data.amount,
    paymentMethod: data.paymentMethod,
    status: "pending",
    transactionReference: ref,
    customerEmail: data.customerEmail,
    acctNumber: data.transferDetails?.acctNumber || "",
    acctName: data.transferDetails?.acctName || "",
    bankName: data.transferDetails?.bankName || "",
  });

  const [order] = await db.insert(schema.customOrder).values({
    transactionId: transaction.id,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    status: "pending",
    amount: data.amount,
  }).returning();

  await lazyUpdateTransactionById(transaction.id, { reservationId: order.id });
  await insertOrderItems(order.id, data);

  let authUrl = "";
  if (data.paymentMethod === "paystack") {
    const callbackUrl = `${getBaseUrl()}/reservation/verify?type=custom-order&orderId=${order.id}`;
    const paystackResponse = await initializeTransaction(data.customerEmail, data.amount, ref, callbackUrl);
    authUrl = paystackResponse?.data?.authorization_url || "";
    if (!authUrl) {
      throw new Error(`Payment initialization failed: ${paystackResponse?.message || "No authorization URL returned by Paystack"}`);
    }
  }

  return { order: await transformOrderForFrontend(order), authUrl };
}

export async function createBankTransferCustomOrder(data: CreateOrderData): Promise<{ order: FrontendCustomOrder }> {
  const db = getDb();
  const ref = `TRF-${uuidv4()}`;

  const { transaction } = await lazyCreateTransaction({
    reservationId: "",
    amount: data.amount,
    paymentMethod: "transfer",
    status: "pending",
    transactionReference: ref,
    customerEmail: data.customerEmail,
    acctNumber: data.transferDetails?.acctNumber || "",
    acctName: data.transferDetails?.acctName || "",
    bankName: data.transferDetails?.bankName || "",
  });

  const [order] = await db.insert(schema.customOrder).values({
    transactionId: transaction.id,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    status: "pending",
    amount: data.amount,
  }).returning();

  await lazyUpdateTransactionById(transaction.id, { reservationId: order.id });
  await insertOrderItems(order.id, data);

  return { order: await transformOrderForFrontend(order) };
}

export async function createManualCustomOrder(data: CreateOrderData & { status?: string; paymentMethod?: string }): Promise<FrontendCustomOrder> {
  const db = getDb();
  const ref = `MAN-${uuidv4()}`;
  const isPaid = data.status === "paid";
  const paymentMethod = data.paymentMethod || "cash";

  const { transaction } = await lazyCreateTransaction({
    reservationId: "",
    amount: data.amount,
    paymentMethod,
    status: isPaid ? "paid" : "pending",
    transactionReference: ref,
    customerEmail: data.customerEmail,
    acctNumber: data.transferDetails?.acctNumber || "",
    acctName: data.transferDetails?.acctName || "",
    bankName: data.transferDetails?.bankName || "",
  });

  let pickupCode: string | null = null;
  let orderStatus = data.status || "pending";
  let plainCodeForEmail: string | null = null;

  if (isPaid) {
    plainCodeForEmail = generatePickupCode();
    pickupCode = await bcrypt.hash(plainCodeForEmail, 10);
    orderStatus = "paid";
  }

  const [order] = await db.insert(schema.customOrder).values({
    transactionId: transaction.id,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    status: orderStatus,
    pickupCode,
    amount: data.amount,
  }).returning();

  await lazyUpdateTransactionById(transaction.id, { reservationId: order.id });
  await insertOrderItems(order.id, data);

  if (isPaid && plainCodeForEmail) {
    await sendPaymentSuccessEmail(order.id, plainCodeForEmail);
  }

  return transformOrderForFrontend(order);
}

export async function findAllCustomOrders(): Promise<FrontendCustomOrder[]> {
  const db = getDb();
  const orders = await db.select().from(schema.customOrder);
  return Promise.all(orders.map(transformOrderForFrontend));
}

export async function findActiveCustomOrders(): Promise<FrontendCustomOrder[]> {
  const db = getDb();
  const orders = await db.select().from(schema.customOrder).where(inArray(schema.customOrder.status, ["paid", "ready_for_pickup"]));
  return Promise.all(orders.map(transformOrderForFrontend));
}

export async function findCustomOrderById(id: string): Promise<FrontendCustomOrder | null> {
  const db = getDb();
  const [order] = await db.select().from(schema.customOrder).where(eq(schema.customOrder.id, id));
  if (!order) return null;
  return transformOrderForFrontend(order);
}

export async function updateCustomOrderStatus(id: string, status: string): Promise<FrontendCustomOrder | null> {
  const db = getDb();
  const order = await findCustomOrderById(id);
  if (!order) return null;

  const updateData: Record<string, unknown> = { status, updatedAt: new Date() };

  if (status === "paid" && !order.pickupCode) {
    const plainCode = generatePickupCode();
    updateData.pickupCode = await bcrypt.hash(plainCode, 10);
    if (order.transaction) {
      await lazyUpdateTransactionById(Number(order.transaction.id), { status: "paid" });
    }
    await db.update(schema.customOrder).set(updateData).where(eq(schema.customOrder.id, id));
    await sendPaymentSuccessEmail(id, plainCode);
    return findCustomOrderById(id);
  }

  if (status === "ready_for_pickup" && order.status !== "ready_for_pickup") {
    await db.update(schema.customOrder).set(updateData).where(eq(schema.customOrder.id, id));
    await sendReadyForPickupEmail(id);
    return findCustomOrderById(id);
  }

  await db.update(schema.customOrder).set(updateData).where(eq(schema.customOrder.id, id));
  return findCustomOrderById(id);
}

export async function pickupCustomOrder(id: string, plainCode: string): Promise<FrontendCustomOrder | null> {
  const db = getDb();
  const [order] = await db.select().from(schema.customOrder).where(eq(schema.customOrder.id, id));
  if (!order) throw new Error("Order not found");

  if (order.status !== "ready_for_pickup") {
    throw new Error("Order is not ready for pickup");
  }

  if (!order.pickupCode) {
    throw new Error("No pickup code found for this order");
  }

  const codeValid = await bcrypt.compare(plainCode, order.pickupCode);
  if (!codeValid) {
    throw new Error("Invalid pickup code");
  }

  await db.update(schema.customOrder).set({ status: "picked_up", updatedAt: new Date() }).where(eq(schema.customOrder.id, id));
  await sendPickedUpEmail(id);
  return findCustomOrderById(id);
}

export async function deleteCustomOrder(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.customOrder).where(eq(schema.customOrder.id, id)).returning();
  return result.length > 0;
}

export async function cascadeCustomOrderFromTransaction(transactionId: number, transactionStatus: string): Promise<void> {
  const db = getDb();
  const [order] = await db.select().from(schema.customOrder).where(eq(schema.customOrder.transactionId, transactionId));
  if (!order) return;

  if (transactionStatus === "paid" && order.status === "pending") {
    const plainCode = generatePickupCode();
    const hashedCode = await bcrypt.hash(plainCode, 10);
    await db.update(schema.customOrder).set({ status: "paid", pickupCode: hashedCode, updatedAt: new Date() }).where(eq(schema.customOrder.id, order.id));
    await sendPaymentSuccessEmail(order.id, plainCode);
  } else if ((transactionStatus === "refunded" || transactionStatus === "failed") && order.status !== "picked_up" && order.status !== "cancelled") {
    await db.update(schema.customOrder).set({ status: "cancelled", updatedAt: new Date() }).where(eq(schema.customOrder.id, order.id));
  }
}
