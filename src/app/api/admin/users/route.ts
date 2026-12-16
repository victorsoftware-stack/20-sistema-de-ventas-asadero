import { NextResponse } from "next/server";
import { listUsersForAdmin } from "@/services/auth-service";
import { requireRole } from "@/lib/security/guards";
import { handleApiError } from "@/lib/security/http";

export async function GET() {
  const guard = await requireRole(["ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const users = await listUsersForAdmin();
    return NextResponse.json({ users });
  } catch (error) {
    return handleApiError(error);
  }
}
