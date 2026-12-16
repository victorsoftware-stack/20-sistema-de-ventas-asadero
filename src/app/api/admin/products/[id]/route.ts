import { NextResponse } from "next/server";
import { productUpdateSchema } from "@/lib/validators/schemas";
import { deleteProduct, updateProduct } from "@/services/menu-service";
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

  const guard = await requireRole(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid product id", code: "INVALID_ID" },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = productUpdateSchema.parse(body);
    const updated = await updateProduct(id, parsed);
    if (!updated) {
      return NextResponse.json(
        { error: "Product not found", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ product: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originRejection = rejectInvalidOrigin(request);
  if (originRejection) return originRejection;

  const guard = await requireRole(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid product id", code: "INVALID_ID" },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteProduct(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Product not found", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
