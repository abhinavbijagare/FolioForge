/**
 * Fixed-window in-memory rate limiter.
 * NOTE: state is per server instance. For multi-instance production deployments,
 * swap this for a shared store (e.g. Upstash Redis) behind the same interface.
 */
type Bucket = { count: number; resetAt: number };

const globalStore = globalThis as typeof globalThis & { __pfRateLimit?: Map<string, Bucket> };
const buckets = (globalStore.__pfRateLimit ??= new Map<string, Bucket>());

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function rateLimit(key: string, max: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  bucket.count += 1;
  if (bucket.count > max) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}
