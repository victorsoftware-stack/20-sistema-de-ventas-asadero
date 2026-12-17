import "dotenv/config";
import { eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  categories,
  modifiers,
  orders,
  orderItems,
  products,
  users,
} from "./schema";
import { hashPassword } from "../lib/security/password";

function getSeedPassword(envKey: string, label: string): string {
  const value = process.env[envKey];
  if (!value || value.length < 8) {
    throw new Error(
      `Missing ${envKey} environment variable (min 8 chars) required to seed ${label}. Set it in .env.local.`
    );
  }
  return value;
}

export async function runSeed() {
  const db = getDb();

  const adminPassword = getSeedPassword("SEED_ADMIN_PASSWORD", "admin user");
  const cashierPassword = getSeedPassword(
    "SEED_CASHIER_PASSWORD",
    "cashier user"
  );
  const customerPassword = getSeedPassword(
    "SEED_CUSTOMER_PASSWORD",
    "customer user"
  );

  const seedUsers = [
    {
      name: "Mateo Navarro (Admin)",
      email: "admin@bitiasadero.com",
      passwordHash: await hashPassword(adminPassword),
      role: "ADMIN" as const,
      phone: "+34 611 200 300",
    },
    {
      name: "Lucía Herrera (Caja POS)",
      email: "caja@bitiasadero.com",
      passwordHash: await hashPassword(cashierPassword),
      role: "CASHIER" as const,
      phone: "+34 611 200 301",
    },
    {
      name: "Carlos Mendoza",
      email: "cliente@bitiasadero.com",
      passwordHash: await hashPassword(customerPassword),
      role: "CUSTOMER" as const,
      phone: "+34 622 445 566",
    },
  ];

  for (const user of seedUsers) {
    await db
      .insert(users)
      .values(user)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          name: user.name,
          role: user.role,
          phone: user.phone,
          passwordHash: user.passwordHash,
          isActive: true,
        },
      });
  }

  const seedCategories = [
    {
      slug: "cortes-pollo",
      nameEs: "Cortes de Pollo Asado",
      nameEn: "Roasted Chicken Cuts",
      descriptionEs: "Pollo marinado 24 horas y asado lentamente al carbón de encina.",
      descriptionEn: "24-hour marinated chicken slow-roasted over holm oak charcoal.",
      sortOrder: 1,
    },
    {
      slug: "combos-familiares",
      nameEs: "Combos Familiares",
      nameEn: "Family Combos",
      descriptionEs: "Paquetes completos con pollo a la brasa, guarniciones y bebidas.",
      descriptionEn: "Complete packs with charcoal chicken, sides, and fresh drinks.",
      sortOrder: 2,
    },
    {
      slug: "guarniciones",
      nameEs: "Guarniciones Rústicas",
      nameEn: "Rustic Sides",
      descriptionEs: "Patatas crujientes, patatas rústicas y acompañamientos artesanales.",
      descriptionEn: "Crispy fries, smashed roasted potatoes, and house sides.",
      sortOrder: 3,
    },
    {
      slug: "bebidas",
      nameEs: "Bebidas Artesanales",
      nameEn: "Craft Drinks",
      descriptionEs: "Limonadas naturales e infusiones frías recién preparadas.",
      descriptionEn: "Freshly squeezed lemonades and chilled citrus infusions.",
      sortOrder: 4,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of seedCategories) {
    const [inserted] = await db
      .insert(categories)
      .values(cat)
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          nameEs: cat.nameEs,
          nameEn: cat.nameEn,
          descriptionEs: cat.descriptionEs,
          descriptionEn: cat.descriptionEn,
          sortOrder: cat.sortOrder,
        },
      })
      .returning();
    categoryMap.set(cat.slug, inserted.id);
  }

  const seedProducts = [
    {
      categoryId: categoryMap.get("cortes-pollo")!,
      slug: "pollo-entero-espiedo-carbon",
      nameEs: "Pollo Entero al Espiedo al Carbón",
      nameEn: "Whole Charcoal Rotisserie Chicken",
      descriptionEs:
        "Pollo entero de corral girado lentamente al espiedo sobre brasas vivas de carbón con especias de la casa.",
      descriptionEn:
        "Whole free-range chicken slow-turned on the spit over live charcoal embers with house spices.",
      priceCents: 3800000,
      imageUrl: "/images/menu/grilled-breast.jpg",
      cutType: "WHOLE_CHICKEN",
      badge: "BEST_SELLER",
      prepMinutes: 20,
      servings: 4,
      stock: 45,
      isAvailable: true,
      isFeatured: true,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("cortes-pollo")!,
      slug: "pollo-entero-rustico-hierbas",
      nameEs: "Pollo Entero Rústico a las Hierbas",
      nameEn: "Whole Herb-Roasted Rustic Chicken",
      descriptionEs:
        "Piel dorada y crujiente con romero, tomillo, ajo asado y jugo natural de cocción al carbón.",
      descriptionEn:
        "Crispy golden skin infused with rosemary, thyme, roasted garlic, and natural charcoal drippings.",
      priceCents: 4000000,
      imageUrl: "/images/menu/whole-chicken.jpg",
      cutType: "WHOLE_CHICKEN",
      badge: "SMOKED",
      prepMinutes: 22,
      servings: 4,
      stock: 30,
      isAvailable: true,
      isFeatured: true,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("cortes-pollo")!,
      slug: "medio-pollo-brasa-vegetales",
      nameEs: "Medio Pollo a la Brasa con Vegetales",
      nameEn: "Half Charcoal Chicken & Grilled Veggies",
      descriptionEs:
        "Corte generoso de medio pollo asado al carbón acompañado de tomate y cebolla asada, pan plano y salsa alioli.",
      descriptionEn:
        "Generous half-chicken cut grilled over charcoal with charred tomato, onion, flatbread, and garlic sauce.",
      priceCents: 2200000,
      imageUrl: "/images/menu/sliced-breast.jpg",
      cutType: "HALF_CHICKEN",
      badge: "BEST_SELLER",
      prepMinutes: 16,
      servings: 2,
      stock: 50,
      isAvailable: true,
      isFeatured: true,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("cortes-pollo")!,
      slug: "medio-pollo-clasico-asadero",
      nameEs: "Medio Pollo Asado Clásico",
      nameEn: "Classic Half Roasted Chicken",
      descriptionEs:
        "Nuestro corte tradicional de medio pollo jugoso con piel tostada al punto y toque ahumado.",
      descriptionEn:
        "Our signature juicy half-chicken cut with blistered golden skin and smoky finish.",
      priceCents: 2000000,
      imageUrl: "/images/menu/half-chicken.jpg",
      cutType: "HALF_CHICKEN",
      badge: null,
      prepMinutes: 15,
      servings: 2,
      stock: 60,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("cortes-pollo")!,
      slug: "cuarto-pollo-dorado-ensalada",
      nameEs: "Cuarto de Pollo Dorado + Ensalada",
      nameEn: "Quarter Roasted Chicken + Fresh Salad",
      descriptionEs:
        "Corte individual de cuarto trasero o pechuga al carbón servido con bol de ensalada fresca de temporada.",
      descriptionEn:
        "Single quarter leg or breast cut roasted over charcoal served with a fresh seasonal salad bowl.",
      priceCents: 1400000,
      imageUrl: "/images/menu/quarter-chicken.jpg",
      cutType: "QUARTER_CHICKEN",
      badge: null,
      prepMinutes: 14,
      servings: 1,
      stock: 65,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("cortes-pollo")!,
      slug: "alitas-contramuslos-parrilla",
      nameEs: "Alitas y Contramuslos a la Parrilla (8 uds)",
      nameEn: "Charcoal-Grilled Wings & Thighs (8 pcs)",
      descriptionEs:
        "8 piezas selladas directamente sobre la parrilla de carbón vivo con glaseado ahumado o picante a elección.",
      descriptionEn:
        "8 pieces seared directly over live charcoal grates with your choice of smoky BBQ or spicy glaze.",
      priceCents: 2100000,
      imageUrl: "/images/menu/charcoal-wings.jpg",
      cutType: "THIGHS_WINGS",
      badge: "SPICY",
      prepMinutes: 18,
      servings: 2,
      stock: 40,
      isAvailable: true,
      isFeatured: true,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("combos-familiares")!,
      slug: "combo-familiar-biti-completo",
      nameEs: "Combo Biti Familiar (Pollo + Arroz + Patatas)",
      nameEn: "Biti Family Feast (Chicken + Rice + Fries)",
      descriptionEs:
        "Ideal para compartir: cortes de pollo al carbón, arroz especiado, patatas fritas doradas y salsa cremosa de la casa.",
      descriptionEn:
        "Made to share: charcoal chicken cuts, spiced yellow rice, golden fries, and creamy house sauce.",
      priceCents: 5500000,
      imageUrl: "/images/menu/family-combo.jpg",
      cutType: "FAMILY_COMBO",
      badge: "FAMILY_PACK",
      prepMinutes: 25,
      servings: 4,
      stock: 35,
      isAvailable: true,
      isFeatured: true,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("combos-familiares")!,
      slug: "combo-pareja-brasa-doble",
      nameEs: "Combo Pareja Brasa Doble",
      nameEn: "Duo Charcoal Grill Combo",
      descriptionEs:
        "Dos cuartos de pollo al carbón, dos raciones de patatas rústicas y dos limonadas naturales.",
      descriptionEn:
        "Two charcoal chicken quarters, two portions of rustic potatoes, and two fresh lemonades.",
      priceCents: 3900000,
      imageUrl: "/images/menu/sliced-breast.jpg",
      cutType: "FAMILY_COMBO",
      badge: "FAMILY_PACK",
      prepMinutes: 20,
      servings: 2,
      stock: 40,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: true,
    },
    {
      categoryId: categoryMap.get("guarniciones")!,
      slug: "patatas-fritas-crujientes",
      nameEs: "Patatas Fritas Crujientes al Punto de Sal",
      nameEn: "Crispy Sea-Salt French Fries",
      descriptionEs:
        "Corte bastón dorado al momento con sal marina gruesa, ideales para acompañar cualquier corte de pollo.",
      descriptionEn:
        "Freshly fried golden shoestring potatoes finished with flaky sea salt.",
      priceCents: 800000,
      imageUrl: "/images/menu/crispy-fries.jpg",
      cutType: "SIDE",
      badge: null,
      prepMinutes: 8,
      servings: 2,
      stock: 100,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: false,
    },
    {
      categoryId: categoryMap.get("guarniciones")!,
      slug: "patatas-rusticas-aplastadas-horno",
      nameEs: "Patatas Rústicas Aplastadas a la Brasa",
      nameEn: "Smashed Ember-Roasted Potatoes",
      descriptionEs:
        "Patatas doradas al horno de leña y carbón con mantequilla de ajo y toque crujiente de queso curado.",
      descriptionEn:
        "Wood-and-charcoal roasted smashed potatoes with garlic butter and crispy aged cheese.",
      priceCents: 950000,
      imageUrl: "/images/menu/roasted-potatoes.jpg",
      cutType: "SIDE",
      badge: "SMOKED",
      prepMinutes: 12,
      servings: 2,
      stock: 70,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: false,
    },
    {
      categoryId: categoryMap.get("bebidas")!,
      slug: "limonada-natural-hierbas",
      nameEs: "Limonada Natural con Hierbas Aromáticas",
      nameEn: "Fresh Herb-Infused Lemonade",
      descriptionEs:
        "Exprimida al instante con limones frescos, hielo picado y toque botánico refrescante.",
      descriptionEn:
        "Freshly squeezed lemon juice over crushed ice with a crisp botanical infusion.",
      priceCents: 700000,
      imageUrl: "/images/menu/lemonade-jar.jpg",
      cutType: "DRINK",
      badge: null,
      prepMinutes: 5,
      servings: 1,
      stock: 90,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: false,
    },
    {
      categoryId: categoryMap.get("bebidas")!,
      slug: "te-frio-citrico-lima",
      nameEs: "Té Frío Cítrico a la Lima",
      nameEn: "Chilled Lime Citrus Iced Tea",
      descriptionEs:
        "Infusión fría de té con especias suaves y rodajas de lima fresca.",
      descriptionEn:
        "Cold-brewed spiced iced tea served with fresh lime wheels over ice.",
      priceCents: 650000,
      imageUrl: "/images/menu/citrus-drink.jpg",
      cutType: "DRINK",
      badge: null,
      prepMinutes: 5,
      servings: 1,
      stock: 90,
      isAvailable: true,
      isFeatured: false,
      allowCustomModifiers: false,
    },
  ];

  for (const prod of seedProducts) {
    await db
      .insert(products)
      .values(prod)
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          categoryId: prod.categoryId,
          nameEs: prod.nameEs,
          nameEn: prod.nameEn,
          descriptionEs: prod.descriptionEs,
          descriptionEn: prod.descriptionEn,
          priceCents: prod.priceCents,
          imageUrl: prod.imageUrl,
          cutType: prod.cutType,
          badge: prod.badge,
          prepMinutes: prod.prepMinutes,
          servings: prod.servings,
          stock: prod.stock,
          isAvailable: prod.isAvailable,
          isFeatured: prod.isFeatured,
          allowCustomModifiers: prod.allowCustomModifiers,
        },
      });
  }

  // Idempotent modifiers seeding
  const existingModifiers = await db.select().from(modifiers);
  if (existingModifiers.length === 0) {
    await db.insert(modifiers).values([
      {
        groupType: "SAUCE",
        nameEs: "Adobo Tradicional al Carbón",
        nameEn: "Traditional Charcoal Rub",
        priceDeltaCents: 0,
      },
      {
        groupType: "SAUCE",
        nameEs: "Salsa BBQ Ahumada Biti",
        nameEn: "Biti Smoky BBQ Sauce",
        priceDeltaCents: 80,
      },
      {
        groupType: "SAUCE",
        nameEs: "Glaseado Miel y Mostaza",
        nameEn: "Honey Mustard Glaze",
        priceDeltaCents: 80,
      },
      {
        groupType: "SAUCE",
        nameEs: "Ají Brasa Picante",
        nameEn: "Spicy Ember Chili Sauce",
        priceDeltaCents: 60,
      },
      {
        groupType: "SIDE",
        nameEs: "Guarnición: Patatas Fritas",
        nameEn: "Side: Crispy French Fries",
        priceDeltaCents: 220,
      },
      {
        groupType: "SIDE",
        nameEs: "Guarnición: Ensalada Coleslaw",
        nameEn: "Side: Fresh Coleslaw",
        priceDeltaCents: 190,
      },
      {
        groupType: "EXTRA",
        nameEs: "Extra Pan Rústico + Alioli",
        nameEn: "Extra Rustic Bread + Garlic Aioli",
        priceDeltaCents: 150,
      },
      {
        groupType: "EXTRA",
        nameEs: "Corte Cuarteado en 8 Presas",
        nameEn: "8-Piece Party Carving Cut",
        priceDeltaCents: 0,
      },
    ]);
  }

  // Seed one sample order if none exists yet so POS / Admin / Customer views look alive
  const existingOrders = await db.select().from(orders);
  if (existingOrders.length === 0) {
    const [customer] = await db
      .select()
      .from(users)
      .where(eq(users.email, "cliente@bitiasadero.com"));
    const [wholeChicken] = await db
      .select()
      .from(products)
      .where(eq(products.slug, "pollo-entero-espiedo-carbon"));
    const [fries] = await db
      .select()
      .from(products)
      .where(eq(products.slug, "patatas-fritas-crujientes"));

    if (customer && wholeChicken && fries) {
      const subtotalCents = wholeChicken.priceCents + fries.priceCents;
      const deliveryFeeCents = 250;
      const totalCents = subtotalCents + deliveryFeeCents;
      const [createdOrder] = await db
        .insert(orders)
        .values({
          orderNumber: "BITI-1001",
          userId: customer.id,
          channel: "ONLINE",
          serviceType: "DELIVERY",
          status: "GRILLING",
          paymentMethod: "CASH_ON_DELIVERY",
          paymentStatus: "PENDING",
          customerName: customer.name,
          customerPhone: customer.phone,
          deliveryAddress: "Calle Mayor 42, 3º B",
          notes: "Bien dorado en la piel, por favor.",
          subtotalCents,
          deliveryFeeCents,
          taxCents: Math.round(totalCents - totalCents / 1.1),
          totalCents,
        })
        .returning();

      await db.insert(orderItems).values([
        {
          orderId: createdOrder.id,
          productId: wholeChicken.id,
          productNameEs: wholeChicken.nameEs,
          productNameEn: wholeChicken.nameEn,
          quantity: 1,
          unitPriceCents: wholeChicken.priceCents,
          modifiersJson: [],
          notes: "",
          lineTotalCents: wholeChicken.priceCents,
        },
        {
          orderId: createdOrder.id,
          productId: fries.id,
          productNameEs: fries.nameEs,
          productNameEn: fries.nameEn,
          quantity: 1,
          unitPriceCents: fries.priceCents,
          modifiersJson: [],
          notes: "",
          lineTotalCents: fries.priceCents,
        },
      ]);
    }
  }

  console.log("Seed completed successfully for Biti Asadero.");
}

const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("seed.ts");

if (isDirectRun) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
