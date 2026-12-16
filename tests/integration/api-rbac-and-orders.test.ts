// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/security/session";

const mockGetSessionUser = vi.fn<() => Promise<SessionUser | null>>();

vi.mock("@/lib/security/guards", async () => {
  const actual = await vi.importActual<typeof import("@/lib/security/guards")>(
    "@/lib/security/guards"
  );
  return {
    ...actual,
    getSessionUser: () => mockGetSessionUser(),
    requireRole: async (allowedRoles: Array<"CUSTOMER" | "CASHIER" | "ADMIN">) => {
      const user = await mockGetSessionUser();
      if (!user) {
        return {
          ok: false,
          response: new Response(JSON.stringify({ code: "UNAUTHORIZED" }), {
            status: 401,
          }),
        };
      }
      if (!allowedRoles.includes(user.role)) {
        return {
          ok: false,
          response: new Response(JSON.stringify({ code: "FORBIDDEN" }), {
            status: 403,
          }),
        };
      }
      return { ok: true, user };
    },
  };
});

import { GET as getAdminProducts, POST as postAdminProduct } from "@/app/api/admin/products/route";
import { PATCH as patchOrder } from "@/app/api/orders/[id]/route";
import { POST as postOrder } from "@/app/api/orders/route";

describe("API Route RBAC & Validation Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated users from admin products endpoint with 401", async () => {
    mockGetSessionUser.mockResolvedValue(null);
    const res = await getAdminProducts();
    expect(res.status).toBe(401);
  });

  it("blocks CUSTOMER role from admin products and POS order mutations with 403", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      email: "cliente@bitiasadero.com",
      name: "Carlos",
      role: "CUSTOMER",
    });

    const adminRes = await getAdminProducts();
    expect(adminRes.status).toBe(403);

    const statusPatchRes = await patchOrder(
      new Request("http://localhost:3000/api/orders/22222222-2222-4222-8222-222222222222", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "READY" }),
      }),
      {
        params: Promise.resolve({
          id: "22222222-2222-4222-8222-222222222222",
        }),
      }
    );
    expect(statusPatchRes.status).toBe(403);
  });

  it("rejects cross-origin POST requests on admin and order endpoints (CSRF)", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      email: "admin@bitiasadero.com",
      name: "Admin",
      role: "ADMIN",
    });

    const csrfAdmin = await postAdminProduct(
      new Request("http://localhost:3000/api/admin/products", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: "https://evil.example",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      })
    );
    expect(csrfAdmin.status).toBe(403);
  });

  it("returns 400 validation error when online order payload is malformed", async () => {
    mockGetSessionUser.mockResolvedValue(null);

    const badOrderRes = await postOrder(
      new Request("http://localhost:3000/api/orders", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          channel: "ONLINE",
          serviceType: "DELIVERY",
          customerName: "A",
          items: [],
        }),
      })
    );

    expect(badOrderRes.status).toBe(400);
  });

  it("prevents CUSTOMER from creating a POS order channel", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      email: "cliente@bitiasadero.com",
      name: "Carlos",
      role: "CUSTOMER",
    });

    const posAttempt = await postOrder(
      new Request("http://localhost:3000/api/orders", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          channel: "POS",
          serviceType: "DINE_IN",
          paymentMethod: "CASH",
          customerName: "Walk-in",
          items: [
            {
              productId: "33333333-3333-4333-8333-333333333333",
              quantity: 1,
            },
          ],
        }),
      })
    );

    expect(posAttempt.status).toBe(403);
  });
});
