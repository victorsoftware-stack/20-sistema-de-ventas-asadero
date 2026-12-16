// @vitest-environment node
import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import {
  createSessionToken,
  verifySessionToken,
} from "@/lib/security/session";
import { verifySameOrigin } from "@/lib/security/csrf";
import {
  checkRateLimit,
  resetRateLimitsForTest,
} from "@/lib/security/rate-limit";
import {
  productCreateSchema,
  registerSchema,
} from "@/lib/validators/schemas";

describe("OWASP Top 10 Security Controls", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("hashes and verifies passwords securely with bcrypt", async () => {
    const plain = `Asadero#${crypto.randomBytes(4).toString("hex")}9`;
    const hash = await hashPassword(plain);

    expect(hash).not.toBe(plain);
    expect(await verifyPassword(plain, hash)).toBe(true);
    expect(await verifyPassword("WrongPassword1", hash)).toBe(false);
  });

  it("signs JWT session tokens and rejects tampered tokens", async () => {
    const token = await createSessionToken({
      id: "11111111-1111-4111-8111-111111111111",
      email: "caja@bitiasadero.com",
      name: "Lucía",
      role: "CASHIER",
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      id: "11111111-1111-4111-8111-111111111111",
      email: "caja@bitiasadero.com",
      name: "Lucía",
      role: "CASHIER",
    });

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("enforces same-origin CSRF protection on mutating requests", () => {
    const safePost = new Request("https://biti-asadero.vercel.app/api/orders", {
      method: "POST",
      headers: {
        host: "biti-asadero.vercel.app",
        origin: "https://biti-asadero.vercel.app",
      },
    });
    expect(verifySameOrigin(safePost)).toBe(true);

    const maliciousPost = new Request(
      "https://biti-asadero.vercel.app/api/orders",
      {
        method: "POST",
        headers: {
          host: "biti-asadero.vercel.app",
          origin: "https://attacker.evil.example",
        },
      }
    );
    expect(verifySameOrigin(maliciousPost)).toBe(false);
  });

  it("enforces rate limiting on sensitive endpoints", () => {
    const key = "login:203.0.113.10";
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);

    const blocked = checkRateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("rejects XSS image URLs and weak passwords via Zod schemas", () => {
    const badProduct = productCreateSchema.safeParse({
      categoryId: "11111111-1111-4111-8111-111111111111",
      slug: "xss-test",
      nameEs: "Pollo XSS",
      nameEn: "XSS Chicken",
      descriptionEs: "Descripción de prueba",
      descriptionEn: "Test description",
      priceCents: 1200,
      imageUrl: "javascript:alert(1)",
      cutType: "WHOLE_CHICKEN",
    });
    expect(badProduct.success).toBe(false);

    const weakPass = registerSchema.safeParse({
      name: "Carlos",
      email: "carlos@example.com",
      password: "weak",
    });
    expect(weakPass.success).toBe(false);
  });
});
