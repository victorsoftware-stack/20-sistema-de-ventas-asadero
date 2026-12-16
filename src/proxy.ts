import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/security/session";

const PROTECTED_PREFIXES: Array<{
  prefix: string;
  roles: Array<"CUSTOMER" | "CASHIER" | "ADMIN">;
}> = [
  { prefix: "/pos", roles: ["CASHIER", "ADMIN"] },
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/orders", roles: ["CUSTOMER", "CASHIER", "ADMIN"] },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matchedRule = PROTECTED_PREFIXES.find(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
  );

  if (!matchedRule) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const session = await verifySessionToken(token);
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }

  if (!matchedRule.roles.includes(session.role)) {
    return NextResponse.redirect(new URL("/?error=forbidden", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/pos/:path*", "/admin/:path*", "/orders/:path*"],
};
