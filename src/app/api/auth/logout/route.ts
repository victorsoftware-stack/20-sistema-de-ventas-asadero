import { NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/security/session";
import { rejectInvalidOrigin } from "@/lib/security/http";

export async function POST(request: Request) {
  const originRejection = rejectInvalidOrigin(request);
  if (originRejection) return originRejection;

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
  return response;
}
