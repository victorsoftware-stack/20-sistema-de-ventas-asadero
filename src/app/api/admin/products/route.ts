import { NextResponse } from "next/server";
import { productCreateSchema } from "@/lib/validators/schemas";
import { createProduct, getPublicMenu } from "@/services/menu-service";
import { requireRole } from "@/lib/security/guards";
import { handleApiError, rejectInvalidOrigin } from "@/lib/security/http";

export async function GET() {
  const guard = await requireRole(["ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const data = await getPublicMenu(true);
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  const originRejection = rejectInvalidOrigin(request);
  if (originRejection) return originRejection;

  const guard = await requireRole(["ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = productCreateSchema.parse(body);
    const created = await createProduct({
      ...parsed,
      badge: parsed.badge ?? null,
    });
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
