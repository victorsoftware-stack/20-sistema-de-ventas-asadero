import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  categories,
  modifiers,
  products,
  type CategoryRecord,
  type ModifierRecord,
  type ProductRecord,
} from "@/db/schema";

export interface PublicMenuData {
  categories: CategoryRecord[];
  products: ProductRecord[];
  modifiers: ModifierRecord[];
}

export async function getPublicMenu(includeUnavailable = false): Promise<PublicMenuData> {
  const db = getDb();

  const [cats, prods, mods] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    includeUnavailable
      ? db.select().from(products).orderBy(asc(products.nameEs))
      : db
          .select()
          .from(products)
          .where(eq(products.isAvailable, true))
          .orderBy(asc(products.nameEs)),
    db.select().from(modifiers).where(eq(modifiers.isAvailable, true)),
  ]);

  return {
    categories: cats,
    products: prods,
    modifiers: mods,
  };
}

export async function createProduct(
  input: typeof products.$inferInsert
): Promise<ProductRecord> {
  const db = getDb();
  const [created] = await db.insert(products).values(input).returning();
  return created;
}

export async function updateProduct(
  id: string,
  input: Partial<typeof products.$inferInsert>
): Promise<ProductRecord | null> {
  const db = getDb();
  const [updated] = await db
    .update(products)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  return updated ?? null;
}

export async function deleteProduct(id: string): Promise<boolean> {
  const db = getDb();
  const deleted = await db
    .delete(products)
    .where(eq(products.id, id))
    .returning({ id: products.id });
  return deleted.length > 0;
}
