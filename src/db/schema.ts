import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export type UserRole = "CUSTOMER" | "CASHIER" | "ADMIN";
export type OrderChannel = "ONLINE" | "POS" | "WHATSAPP";
export type ServiceType = "DINE_IN" | "PICKUP" | "DELIVERY";
export type OrderStatus =
  | "PENDING"
  | "GRILLING"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";
export type PaymentMethod =
  | "CASH"
  | "CARD_POS"
  | "TRANSFER_QR"
  | "CASH_ON_DELIVERY";
export type PaymentStatus = "PENDING" | "PAID" | "REFUNDED";
export type ModifierGroupType = "SAUCE" | "SIDE" | "EXTRA";

export interface SelectedModifier {
  id: string;
  groupType: ModifierGroupType;
  nameEs: string;
  nameEn: string;
  priceDeltaCents: number;
}

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<UserRole>().notNull().default("CUSTOMER"),
  phone: text("phone").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionEs: text("description_es").notNull().default(""),
  descriptionEn: text("description_en").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionEs: text("description_es").notNull(),
  descriptionEn: text("description_en").notNull(),
  priceCents: integer("price_cents").notNull(),
  imageUrl: text("image_url").notNull(),
  cutType: text("cut_type").notNull().default("WHOLE_CHICKEN"),
  badge: text("badge"),
  prepMinutes: integer("prep_minutes").notNull().default(20),
  servings: integer("servings").notNull().default(1),
  stock: integer("stock").notNull().default(40),
  isAvailable: boolean("is_available").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  allowCustomModifiers: boolean("allow_custom_modifiers")
    .notNull()
    .default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const modifiers = pgTable("modifiers", {
  id: uuid("id").defaultRandom().primaryKey(),
  groupType: text("group_type").$type<ModifierGroupType>().notNull(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  priceDeltaCents: integer("price_delta_cents").notNull().default(0),
  isAvailable: boolean("is_available").notNull().default(true),
});

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  cashierId: uuid("cashier_id").references(() => users.id, {
    onDelete: "set null",
  }),
  channel: text("channel").$type<OrderChannel>().notNull().default("ONLINE"),
  serviceType: text("service_type")
    .$type<ServiceType>()
    .notNull()
    .default("DELIVERY"),
  status: text("status").$type<OrderStatus>().notNull().default("PENDING"),
  paymentMethod: text("payment_method")
    .$type<PaymentMethod>()
    .notNull()
    .default("CASH_ON_DELIVERY"),
  paymentStatus: text("payment_status")
    .$type<PaymentStatus>()
    .notNull()
    .default("PENDING"),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull().default(""),
  deliveryAddress: text("delivery_address").notNull().default(""),
  tableNumber: text("table_number").notNull().default(""),
  notes: text("notes").notNull().default(""),
  subtotalCents: integer("subtotal_cents").notNull(),
  deliveryFeeCents: integer("delivery_fee_cents").notNull().default(0),
  taxCents: integer("tax_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  cashReceivedCents: integer("cash_received_cents"),
  changeDueCents: integer("change_due_cents"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, {
    onDelete: "set null",
  }),
  productNameEs: text("product_name_es").notNull(),
  productNameEn: text("product_name_en").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  modifiersJson: jsonb("modifiers_json")
    .$type<SelectedModifier[]>()
    .notNull()
    .default([]),
  notes: text("notes").notNull().default(""),
  lineTotalCents: integer("line_total_cents").notNull(),
});

export type UserRecord = typeof users.$inferSelect;
export type CategoryRecord = typeof categories.$inferSelect;
export type ProductRecord = typeof products.$inferSelect;
export type ModifierRecord = typeof modifiers.$inferSelect;
export type OrderRecord = typeof orders.$inferSelect;
export type OrderItemRecord = typeof orderItems.$inferSelect;
