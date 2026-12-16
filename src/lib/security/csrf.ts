export function verifySameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    // Allow non-browser server-to-server/test requests that omit Origin,
    // while checking Referer if present.
    const referer = request.headers.get("referer");
    if (!referer) return true;
    try {
      const refUrl = new URL(referer);
      return isAllowedHost(refUrl.host, request);
    } catch {
      return false;
    }
  }

  try {
    const originUrl = new URL(origin);
    return isAllowedHost(originUrl.host, request);
  } catch {
    return false;
  }
}

function isAllowedHost(originHost: string, request: Request): boolean {
  const requestHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (requestHost && originHost === requestHost) {
    return true;
  }
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (configuredUrl) {
    try {
      if (originHost === new URL(configuredUrl).host) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}
