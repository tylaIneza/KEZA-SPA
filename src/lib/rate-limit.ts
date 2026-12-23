import "server-only";

// Simple fixed-window in-memory rate limiter. Suitable for a single Node process (PM2 fork mode).
// If you run several processes, limits apply per process — still useful, but less strict.

type Entry = { count: number; resetAt: number };
const store = new Map<string, Entry>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (store.size > 10_000) {
    for (const [k, v] of store) if (v.resetAt < now) store.delete(k);
  }
  const e = store.get(key);
  if (!e || e.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  e.count++;
  return e.count <= limit;
}
