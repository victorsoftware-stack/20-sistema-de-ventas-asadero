import { NextResponse } from "next/server";
import { updateUserRoleSchema } from "@/lib/validators/schemas";
import { updateUserAccess } from "@/services/auth-service";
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
      { error: "Invalid user id", code: "INVALID_ID" },
      { status: 400 }
    );
  }

  if (id === guard.user.id) {
    return NextResponse.json(
      {
        error: "Administrators cannot change or deactivate their own active role",
        code: "SELF_UPDATE_FORBIDDEN",
      },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateUserRoleSchema.parse(body);
    const updated = await updateUserAccess(id, parsed);
    if (!updated) {
      return NextResponse.json(
        { error: "User not found", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
