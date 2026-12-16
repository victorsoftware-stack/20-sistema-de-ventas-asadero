import { NextResponse } from "next/server";
import { updateOrderStatusSchema } from "@/lib/validators/schemas";
import { updateOrderStatus } from "@/services/order-service";
import { requireRole } from "@/lib/security/guards";
import {
  handleApiError,
  isValidUuid,
  rejectInvalidOrigin,
} from "@/lib/security/http";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originRejection = rejectInvalidOrigin(request);
  if (originRejection) return originRejection;

  const guard = await requireRole(["CASHIER", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid order id", code: "INVALID_ID" },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateOrderStatusSchema.parse(body);
    const updated = await updateOrderStatus(
      id,
      parsed.status,
      parsed.paymentStatus
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Order not found", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ order: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
