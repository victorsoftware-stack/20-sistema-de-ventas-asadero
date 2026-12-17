import crypto from "node:crypto";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  modifiers,
  orderItems,
  orders,
  products,
  type ModifierRecord,
  type OrderChannel,
  type OrderItemRecord,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type ProductRecord,
  type SelectedModifier,
  type ServiceType,
} from "@/db/schema";
import type { SessionUser } from "@/lib/security/session";

export class ServiceError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(code: string, message: string, statusCode = 400) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface OrderItemDraft {
  productId: string;
  quantity: number;
  modifierIds: string[];
  notes: string;
}

export interface CreateOrderInput {
  channel: OrderChannel;
  serviceType: ServiceType;
  paymentMethod: PaymentMethod;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  tableNumber: string;
  notes: string;
  cashReceivedCents?: number | null;
  items: OrderItemDraft[];
}

export interface PricedOrderLine {
  productId: string;
  productNameEs: string;
  productNameEn: string;
  quantity: number;
  unitPriceCents: number;
  modifiersJson: SelectedModifier[];
  notes: string;
  lineTotalCents: number;
}

export interface OrderPricingResult {
  lines: PricedOrderLine[];
  subtotalCents: number;
  deliveryFeeCents: number;
  taxCents: number;
  totalCents: number;
  changeDueCents: number | null;
}

export const FREE_DELIVERY_THRESHOLD_CENTS = 5000000;
export const STANDARD_DELIVERY_FEE_CENTS = 500000;

export function calculateOrderPricing(
  items: OrderItemDraft[],
  serviceType: ServiceType,
  productMap: Map<string, ProductRecord>,
  modifierMap: Map<string, ModifierRecord>,
  cashReceivedCents?: number | null
): OrderPricingResult {
  if (items.length === 0) {
    throw new ServiceError("EMPTY_ORDER", "Order must contain at least one item", 400);
  }

  const lines: PricedOrderLine[] = [];
  let subtotalCents = 0;

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new ServiceError("PRODUCT_NOT_FOUND", "Selected product does not exist", 404);
    }
    if (!product.isAvailable) {
      throw new ServiceError(
        "PRODUCT_UNAVAILABLE",
        `Product ${product.nameEs} is currently unavailable`,
        409
      );
    }
    if (product.stock < item.quantity) {
      throw new ServiceError(
        "INSUFFICIENT_STOCK",
        `Not enough stock for ${product.nameEs}`,
        409
      );
    }

    const selectedModifiers: SelectedModifier[] = [];
    let modifierSumCents = 0;

    if (item.modifierIds.length > 0 && product.allowCustomModifiers) {
      const seen = new Set<string>();
      for (const modId of item.modifierIds) {
        if (seen.has(modId)) continue;
        seen.add(modId);
        const mod = modifierMap.get(modId);
        if (!mod || !mod.isAvailable) {
          throw new ServiceError(
            "MODIFIER_INVALID",
            "Selected modifier is not available",
            400
          );
        }
        modifierSumCents += mod.priceDeltaCents;
        selectedModifiers.push({
          id: mod.id,
          groupType: mod.groupType,
          nameEs: mod.nameEs,
          nameEn: mod.nameEn,
          priceDeltaCents: mod.priceDeltaCents,
        });
      }
    }

    const unitPriceCents = product.priceCents + modifierSumCents;
    const lineTotalCents = unitPriceCents * item.quantity;
    subtotalCents += lineTotalCents;

    lines.push({
      productId: product.id,
      productNameEs: product.nameEs,
      productNameEn: product.nameEn,
      quantity: item.quantity,
      unitPriceCents,
      modifiersJson: selectedModifiers,
      notes: item.notes,
      lineTotalCents,
    });
  }

  const deliveryFeeCents =
    serviceType === "DELIVERY" && subtotalCents < FREE_DELIVERY_THRESHOLD_CENTS
      ? STANDARD_DELIVERY_FEE_CENTS
      : 0;

  const totalCents = subtotalCents + deliveryFeeCents;
  // Spanish hospitality IVA (10% included in menu price)
  const taxCents = Math.round(totalCents - totalCents / 1.1);

  let changeDueCents: number | null = null;
  if (cashReceivedCents !== undefined && cashReceivedCents !== null) {
    if (cashReceivedCents < totalCents) {
      throw new ServiceError(
        "INSUFFICIENT_CASH",
        "Cash received cannot be less than order total",
        400
      );
    }
    changeDueCents = cashReceivedCents - totalCents;
  }

  return {
    lines,
    subtotalCents,
    deliveryFeeCents,
    taxCents,
    totalCents,
    changeDueCents,
  };
}

export interface OrderWithItems extends OrderRecord {
  items: OrderItemRecord[];
}

export async function createOrder(
  input: CreateOrderInput,
  actor: SessionUser | null
): Promise<OrderWithItems> {
  if (input.channel === "POS") {
    if (!actor || (actor.role !== "CASHIER" && actor.role !== "ADMIN")) {
      throw new ServiceError(
        "FORBIDDEN",
        "Only cashiers or administrators can create POS orders",
        403
      );
    }
  }

  const db = getDb();

  const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
  const modifierIds = Array.from(
    new Set(input.items.flatMap((i) => i.modifierIds))
  );

  const dbProducts = await db
    .select()
    .from(products)
    .where(inArray(products.id, productIds));
  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  const dbModifiers =
    modifierIds.length > 0
      ? await db
          .select()
          .from(modifiers)
          .where(inArray(modifiers.id, modifierIds))
      : [];
  const modifierMap = new Map(dbModifiers.map((m) => [m.id, m]));

  // Aggregate requested quantities per product so stock check catches duplicate lines
  const totalQtyByProduct = new Map<string, number>();
  for (const item of input.items) {
    totalQtyByProduct.set(
      item.productId,
      (totalQtyByProduct.get(item.productId) ?? 0) + item.quantity
    );
  }
  for (const [productId, totalQty] of totalQtyByProduct.entries()) {
    const prod = productMap.get(productId);
    if (prod && prod.stock < totalQty) {
      throw new ServiceError(
        "INSUFFICIENT_STOCK",
        `Insufficient stock for ${prod.nameEs}`,
        409
      );
    }
  }

  const pricing = calculateOrderPricing(
    input.items,
    input.serviceType,
    productMap,
    modifierMap,
    input.cashReceivedCents
  );

  const orderNumber = `BITI-${Date.now().toString(36).toUpperCase().slice(-4)}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

  const initialPaymentStatus: PaymentStatus =
    input.channel === "POS" &&
    (input.paymentMethod === "CASH" ||
      input.paymentMethod === "CARD_POS" ||
      input.paymentMethod === "TRANSFER_QR")
      ? "PAID"
      : "PENDING";

  const initialStatus: OrderStatus =
    input.channel === "POS" ? "GRILLING" : "PENDING";

  const [createdOrder] = await db
    .insert(orders)
    .values({
      orderNumber,
      userId: input.channel === "POS" ? null : (actor?.id ?? null),
      cashierId: input.channel === "POS" ? (actor?.id ?? null) : null,
      channel: input.channel,
      serviceType: input.serviceType,
      status: initialStatus,
      paymentMethod: input.paymentMethod,
      paymentStatus: initialPaymentStatus,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      deliveryAddress: input.deliveryAddress,
      tableNumber: input.tableNumber,
      notes: input.notes,
      subtotalCents: pricing.subtotalCents,
      deliveryFeeCents: pricing.deliveryFeeCents,
      taxCents: pricing.taxCents,
      totalCents: pricing.totalCents,
      cashReceivedCents: input.cashReceivedCents ?? null,
      changeDueCents: pricing.changeDueCents,
    })
    .returning();

  const insertedItems = await db
    .insert(orderItems)
    .values(
      pricing.lines.map((line) => ({
        orderId: createdOrder.id,
        productId: line.productId,
        productNameEs: line.productNameEs,
        productNameEn: line.productNameEn,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        modifiersJson: line.modifiersJson,
        notes: line.notes,
        lineTotalCents: line.lineTotalCents,
      }))
    )
    .returning();

  for (const [productId, totalQty] of totalQtyByProduct.entries()) {
    await db
      .update(products)
      .set({
        stock: sql`GREATEST(0, ${products.stock} - ${totalQty})`,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId));
  }

  return {
    ...createdOrder,
    items: insertedItems,
  };
}

async function attachItemsToOrders(
  orderRows: OrderRecord[]
): Promise<OrderWithItems[]> {
  if (orderRows.length === 0) return [];
  const db = getDb();
  const orderIds = orderRows.map((o) => o.id);
  const items = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds));

  const itemsByOrder = new Map<string, OrderItemRecord[]>();
  for (const item of items) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  return orderRows.map((o) => ({
    ...o,
    items: itemsByOrder.get(o.id) ?? [],
  }));
}

export async function getOrdersForActor(
  actor: SessionUser
): Promise<OrderWithItems[]> {
  const db = getDb();
  const rows =
    actor.role === "ADMIN" || actor.role === "CASHIER"
      ? await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100)
      : await db
          .select()
          .from(orders)
          .where(eq(orders.userId, actor.id))
          .orderBy(desc(orders.createdAt))
          .limit(50);

  return attachItemsToOrders(rows);
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  paymentStatus?: PaymentStatus
): Promise<OrderRecord | null> {
  const db = getDb();
  const [updated] = await db
    .update(orders)
    .set({
      status,
      ...(paymentStatus ? { paymentStatus } : {}),
      updatedAt: new Date(),
    })
    .where(eq(orders.id, orderId))
    .returning();
  return updated ?? null;
}
