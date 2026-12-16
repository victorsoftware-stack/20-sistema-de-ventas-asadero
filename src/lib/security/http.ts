import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySameOrigin } from "./csrf";
import { ServiceError } from "@/services/order-service";

const uuidSchema = z.string().uuid();

export function rejectInvalidOrigin(request: Request): NextResponse | null {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request rejected", code: "CSRF_FORBIDDEN" },
      { status: 403 }
    );
  }
  return null;
}

export function isValidUuid(value: string): boolean {
  return uuidSchema.safeParse(value).success;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        code: "VALIDATION_ERROR",
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }
  console.error("[API_ERROR]", error);
  return NextResponse.json(
    { error: "Internal server error", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
