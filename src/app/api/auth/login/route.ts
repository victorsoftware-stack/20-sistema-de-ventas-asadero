import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validators/schemas";
import { authenticateUser } from "@/services/auth-service";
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
  const limit = checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait before retrying.", code: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const user = await authenticateUser(parsed.email, parsed.password);
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password", code: "INVALID_CREDENTIALS" },
        { status: 401 }
      );
    }

    const token = await createSessionToken(user);
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
