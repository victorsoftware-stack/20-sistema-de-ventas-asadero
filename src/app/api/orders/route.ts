import { NextResponse } from "next/server";
import { createOrderSchema } from "@/lib/validators/schemas";
import { createOrder, getOrdersForActor } from "@/services/order-service";
import { getSessionUser, requireRole } from "@/lib/security/guards";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { handleApiError, rejectInvalidOrigin } from "@/lib/security/http";

export async function GET() {
  const guard = await requireRole(["CUSTOMER", "CASHIER", "ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const orders = await getOrdersForActor(guard.user);
    return NextResponse.json({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  const originRejection = rejectInvalidOrigin(request);
  if (originRejection) return originRejection;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`orders:create:${ip}`, 30, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many orders submitted from this IP", code: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const actor = await getSessionUser();
    const body = await request.json();
    const parsed = createOrderSchema.parse(body);

    const created = await createOrder(parsed, actor);
    return NextResponse.json({ order: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
