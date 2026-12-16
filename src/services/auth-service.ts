import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, type UserRole } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import type { SessionUser } from "@/lib/security/session";
import { ServiceError } from "./order-service";

export async function authenticateUser(
  email: string,
  plainPassword: string
): Promise<SessionUser | null> {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .limit(1);

  if (!user || !user.isActive) {
    return null;
  }

  const valid = await verifyPassword(plainPassword, user.passwordHash);
  if (!valid) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function registerCustomer(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<SessionUser> {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existing) {
    throw new ServiceError(
      "EMAIL_IN_USE",
      "An account with this email already exists",
      409
    );
  }

  const passwordHash = await hashPassword(input.password);
  const [created] = await db
    .insert(users)
    .values({
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      passwordHash,
      role: "CUSTOMER",
      isActive: true,
    })
    .returning();

  return {
    id: created.id,
    email: created.email,
    name: created.name,
    role: created.role,
  };
}

export interface SafeUserView {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  isActive: boolean;
  createdAt: Date;
}

export async function listUsersForAdmin(): Promise<SafeUserView[]> {
  const db = getDb();
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      phone: users.phone,
      isActive: users.isActive,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));
}

export async function updateUserAccess(
  userId: string,
  updates: { role?: UserRole; isActive?: boolean }
): Promise<SafeUserView | null> {
  const db = getDb();
  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      phone: users.phone,
      isActive: users.isActive,
      createdAt: users.createdAt,
    });
  return updated ?? null;
}
