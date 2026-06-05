/**
 * In-memory token-bucket rate limiter.
 *
 * Suitable for single-server deployments. For multi-server,
 * swap with Redis-based implementation (e.g. @upstash/ratelimit).
 */

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 120; // per user per window

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

// Periodically clean expired buckets to prevent memory leaks
const CLEANUP_INTERVAL = 5 * 60_000; // 5 minutes
let lastCleanup = Date.now();

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;

  lastCleanup = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) {
      buckets.delete(key);
    }
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  resetAt: number;
};

export function checkRateLimit(userId: string): RateLimitResult {
  cleanup();

  const now = Date.now();
  const bucket = buckets.get(userId);

  if (!bucket || bucket.resetAt < now) {
    const resetAt = now + WINDOW_MS;
    buckets.set(userId, { count: 1, resetAt });
    return { ok: true, remaining: MAX_REQUESTS - 1, resetAt };
  }

  if (bucket.count >= MAX_REQUESTS) {
    return { ok: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count++;
  return {
    ok: true,
    remaining: MAX_REQUESTS - bucket.count,
    resetAt: bucket.resetAt,
  };
}
