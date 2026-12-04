const DEV_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

const CORS_BASE = {
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
} as const;

function siteOriginFromEnv(): string | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

function isDev(): boolean {
  return process.env.NODE_ENV === "development";
}

/** Chrome 확장 background fetch 등 Origin 없음 / chrome-extension:// 허용 */
function isExtensionLikeOrigin(origin: string | null): boolean {
  if (!origin) return true;
  return origin.startsWith("chrome-extension://");
}

/**
 * `/api/extension/step` — 프로덕션에서는 NEXT_PUBLIC_SITE_URL origin 만 허용(확장은 Origin 없음).
 */
export function extensionStepCorsHeaders(
  request: Request,
): Record<string, string> {
  const requestOrigin = request.headers.get("Origin");

  if (isDev()) {
    if (requestOrigin && DEV_ORIGINS.has(requestOrigin)) {
      return {
        ...CORS_BASE,
        "Access-Control-Allow-Origin": requestOrigin,
      };
    }
    return { ...CORS_BASE, "Access-Control-Allow-Origin": "*" };
  }

  const allowed = siteOriginFromEnv();
  if (!allowed) {
    return { ...CORS_BASE, "Access-Control-Allow-Origin": "*" };
  }

  if (
    isExtensionLikeOrigin(requestOrigin) ||
    requestOrigin === allowed
  ) {
    return { ...CORS_BASE, "Access-Control-Allow-Origin": allowed };
  }

  return { ...CORS_BASE };
}

/**
 * `/api/click-relay` — 북마클릿이 타 사이트에서 POST 하므로 프로덕션에서도 요청 Origin 을 반영.
 */
export function clickRelayCorsHeaders(request: Request): Record<string, string> {
  const requestOrigin = request.headers.get("Origin");

  if (isDev()) {
    if (requestOrigin && DEV_ORIGINS.has(requestOrigin)) {
      return {
        ...CORS_BASE,
        "Access-Control-Allow-Origin": requestOrigin,
      };
    }
    return { ...CORS_BASE, "Access-Control-Allow-Origin": "*" };
  }

  const allowed = siteOriginFromEnv();
  if (requestOrigin) {
    return { ...CORS_BASE, "Access-Control-Allow-Origin": requestOrigin };
  }
  if (allowed) {
    return { ...CORS_BASE, "Access-Control-Allow-Origin": allowed };
  }
  return { ...CORS_BASE, "Access-Control-Allow-Origin": "*" };
}