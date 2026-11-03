import type { D1DatabaseLike } from "@/lib/db";

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Best-effort client identifier. Cloudflare sets `CF-Connecting-IP` on every
 * request that reaches a Worker, so this is the value to trust in production.
 */
export function clientKey(request: Request): string {
  const headers = request.headers;
  const forwarded = headers.get("x-forwarded-for") || "";
  const ip =
    headers.get("cf-connecting-ip") ||
    headers.get("x-real-ip") ||
    forwarded.split(",")[0]?.trim();
  return ip || "unknown";
}

/**
 * Consume one slot in a fixed window for `key`.
 *
 * Throws if the database is unavailable or the `rate_limits` table has not been
 * created (migration 0010). Callers should treat a throw as "limiter degraded"
 * and decide their own policy — the auth and AI routes fail open so a missing
 * rate-limit table can never lock the owner out.
 */
export async function consumeRateLimit(
  db: D1DatabaseLike,
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);

  await db
    .prepare(
      "INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1) " +
        "ON CONFLICT(key, window_start) DO UPDATE SET count = count + 1"
    )
    .bind(key, windowStart)
    .all();

  const result = (await db
    .prepare("SELECT count FROM rate_limits WHERE key = ? AND window_start = ?")
    .bind(key, windowStart)
    .all()) as { results?: Array<{ count?: number }> };

  const count = Number(result.results?.[0]?.count ?? 1);
  return {
    allowed: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(1, windowStart + windowSeconds - now),
  };
}

/** Standard 429 response body for a breached limit. */
export function tooManyRequests(retryAfterSeconds: number) {
  return {
    body: {
      error: "Too many requests. Please wait a moment and try again.",
      retryAfterSeconds,
    },
    headers: { "Retry-After": String(retryAfterSeconds) },
  };
}
