import { describe, expect, it } from "vitest";
import type { ModifierRecord, ProductRecord } from "@/db/schema";
import {
  calculateOrderPricing,
  FREE_DELIVERY_THRESHOLD_CENTS,
  ServiceError,
  STANDARD_DELIVERY_FEE_CENTS,
} from "@/services/order-service";
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

function makeProduct(overrides: Partial<ProductRecord> = {}): ProductRecord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    categoryId: "22222222-2222-4222-8222-222222222222",
    slug: "pollo-entero",
    nameEs: "Pollo Entero al Carbón",
    nameEn: "Whole Charcoal Chicken",
    descriptionEs: "Pollo asado al carbón de encina",
    descriptionEn: "Holm oak charcoal roasted chicken",
    priceCents: 1690,
    imageUrl: "/images/menu/whole-chicken.jpg",
    cutType: "WHOLE_CHICKEN",
    badge: "BEST_SELLER",
    prepMinutes: 20,
    servings: 4,
    stock: 20,
    isAvailable: true,
    isFeatured: true,
    allowCustomModifiers: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeModifier(overrides: Partial<ModifierRecord> = {}): ModifierRecord {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    groupType: "SAUCE",
    nameEs: "Salsa BBQ Ahumada",
    nameEn: "Smoky BBQ Sauce",
    priceDeltaCents: 80,
    isAvailable: true,
    ...overrides,
  };
}

describe("Order Pricing & Business Rules", () => {
  it("computes authoritative prices with modifiers and charges delivery under threshold", () => {
    const product = makeProduct({ priceCents: 1690 });
    const sauce = makeModifier({ priceDeltaCents: 80 });
    const productMap = new Map([[product.id, product]]);
    const modifierMap = new Map([[sauce.id, sauce]]);

    const result = calculateOrderPricing(
      [
        {
          productId: product.id,
          quantity: 1,
          modifierIds: [sauce.id, sauce.id], // duplicates should be deduped
          notes: "Bien dorado",
        },
      ],
      "DELIVERY",
      productMap,
      modifierMap
    );

    expect(result.subtotalCents).toBe(1770);
    expect(result.deliveryFeeCents).toBe(STANDARD_DELIVERY_FEE_CENTS);
    expect(result.totalCents).toBe(1770 + STANDARD_DELIVERY_FEE_CENTS);
    expect(result.lines[0].modifiersJson).toHaveLength(1);
    expect(result.taxCents).toBeGreaterThan(0);
  });

  it("waives delivery fee when subtotal meets free delivery threshold", () => {
    const product = makeProduct({ priceCents: FREE_DELIVERY_THRESHOLD_CENTS });
    const productMap = new Map([[product.id, product]]);
    const modifierMap = new Map();

    const result = calculateOrderPricing(
      [{ productId: product.id, quantity: 1, modifierIds: [], notes: "" }],
      "DELIVERY",
      productMap,
      modifierMap
    );

    expect(result.deliveryFeeCents).toBe(0);
    expect(result.totalCents).toBe(FREE_DELIVERY_THRESHOLD_CENTS);
  });

  it("calculates POS cash change due and rejects insufficient cash", () => {
    const product = makeProduct({ priceCents: 1000 });
    const productMap = new Map([[product.id, product]]);

    const ok = calculateOrderPricing(
      [{ productId: product.id, quantity: 2, modifierIds: [], notes: "" }],
      "DINE_IN",
      productMap,
      new Map(),
      2500
    );
    expect(ok.totalCents).toBe(2000);
    expect(ok.changeDueCents).toBe(500);

    expect(() =>
      calculateOrderPricing(
        [{ productId: product.id, quantity: 2, modifierIds: [], notes: "" }],
        "DINE_IN",
        productMap,
        new Map(),
        1500
      )
    ).toThrowError(ServiceError);
  });

  it("rejects unavailable or insufficient-stock products", () => {
    const unavailable = makeProduct({ isAvailable: false });
    const lowStock = makeProduct({ stock: 1 });

    expect(() =>
      calculateOrderPricing(
        [{ productId: unavailable.id, quantity: 1, modifierIds: [], notes: "" }],
        "PICKUP",
        new Map([[unavailable.id, unavailable]]),
        new Map()
      )
    ).toThrowError(ServiceError);

    expect(() =>
      calculateOrderPricing(
        [{ productId: lowStock.id, quantity: 3, modifierIds: [], notes: "" }],
        "PICKUP",
        new Map([[lowStock.id, lowStock]]),
        new Map()
      )
    ).toThrowError(ServiceError);
  });

  it("builds localized WhatsApp order message and safe wa.me URL", () => {
    const url = buildWhatsAppUrl(
      {
        orderNumber: "BITI-1042",
        customerName: "Ana López",
        customerPhone: "+34 600 999 888",
        serviceType: "DELIVERY",
        deliveryAddress: "Calle Mayor 15",
        subtotalCents: 1690,
        deliveryFeeCents: 250,
        totalCents: 1940,
        items: [
          {
            nameEs: "Pollo Entero al Carbón",
            nameEn: "Whole Charcoal Chicken",
            quantity: 1,
            lineTotalCents: 1690,
          },
        ],
        locale: "es",
      },
      "+34 600 123 456"
    );

    expect(url.startsWith("https://wa.me/34600123456?text=")).toBe(true);

    const msgEn = buildWhatsAppOrderMessage({
      customerName: "John Doe",
      serviceType: "PICKUP",
      subtotalCents: 1690,
      deliveryFeeCents: 0,
      totalCents: 1690,
      items: [
        {
          nameEs: "Pollo Entero",
          nameEn: "Whole Charcoal Chicken",
          quantity: 1,
          lineTotalCents: 1690,
        },
      ],
      locale: "en",
    });

    expect(msgEn).toContain("New Order - Biti Asadero");
    expect(msgEn).toContain("Whole Charcoal Chicken");
  });
});
