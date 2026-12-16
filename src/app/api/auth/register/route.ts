import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/validators/schemas";
import { registerCustomer } from "@/services/auth-service";
import {
  createSessionToken,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/security/session";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { handleApiError, rejectInvalidOrigin } from "@/lib/security/http";

export async function POST(request: Request) {
  const originRejection = rejectInvalidOrigin(request);
  if (originRejection) return originRejection;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`register:${ip}`, 6, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts", code: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.parse(body);
    const user = await registerCustomer(parsed);

    const token = await createSessionToken(user);
    const response = NextResponse.json({ user }, { status: 201 });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
