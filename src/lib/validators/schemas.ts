import { z } from "zod";

const safeUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (val) =>
      val.startsWith("/images/") ||
      val.startsWith("https://images.unsplash.com/") ||
      val.startsWith("https://images.pexels.com/"),
    {
      message:
        "Image URL must be a local /images/ path or an approved Unsplash/Pexels HTTPS URL",
    }
  );

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(150),
  password: z.string().min(6).max(128),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(150),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s()-]*$/, "Invalid phone format")
    .optional()
    .default(""),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/\d/, "Password must contain at least one number"),
});

export const productCreateSchema = z.object({
  categoryId: z.string().uuid(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  nameEs: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  descriptionEs: z.string().trim().min(5).max(500),
  descriptionEn: z.string().trim().min(5).max(500),
  priceCents: z.number().int().min(50).max(10_000_000),
  imageUrl: safeUrlSchema,
  cutType: z.string().trim().min(2).max(50),
  badge: z.string().trim().max(40).nullable().optional(),
  prepMinutes: z.number().int().min(1).max(180).default(20),
  servings: z.number().int().min(1).max(20).default(1),
  stock: z.number().int().min(0).max(10_000).default(40),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  allowCustomModifiers: z.boolean().default(true),
});

export const productUpdateSchema = productCreateSchema.partial();

export const orderItemInputSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(50),
  modifierIds: z.array(z.string().uuid()).max(10).optional().default([]),
  notes: z.string().trim().max(200).optional().default(""),
});

export const createOrderSchema = z
  .object({
    channel: z.enum(["ONLINE", "POS", "WHATSAPP"]).default("ONLINE"),
    serviceType: z.enum(["DINE_IN", "PICKUP", "DELIVERY"]).default("DELIVERY"),
    paymentMethod: z
      .enum(["CASH", "CARD_POS", "TRANSFER_QR", "CASH_ON_DELIVERY"])
      .default("CASH_ON_DELIVERY"),
    customerName: z.string().trim().min(2).max(100),
    customerPhone: z
      .string()
      .trim()
      .max(30)
      .regex(/^[+\d\s()-]*$/, "Invalid phone format")
      .optional()
      .default(""),
    deliveryAddress: z.string().trim().max(250).optional().default(""),
    tableNumber: z.string().trim().max(20).optional().default(""),
    notes: z.string().trim().max(300).optional().default(""),
    cashReceivedCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
    items: z.array(orderItemInputSchema).min(1).max(50),
  })
  .superRefine((data, ctx) => {
    if (data.serviceType === "DELIVERY" && data.deliveryAddress.trim().length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Delivery address is required for delivery orders",
        path: ["deliveryAddress"],
      });
    }
    if (
      data.channel === "ONLINE" &&
      data.serviceType === "DELIVERY" &&
      data.customerPhone.trim().length < 6
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone number is required for online delivery orders",
        path: ["customerPhone"],
      });
    }
  });

export const updateOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "GRILLING", "READY", "DELIVERED", "CANCELLED"]),
  paymentStatus: z.enum(["PENDING", "PAID", "REFUNDED"]).optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["CUSTOMER", "CASHIER", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
});
