/* ============================================================
   Lightweight fixed-window rate limiter (in-memory).
   Good for a single instance / dev. For multi-instance
   serverless, back this with Upstash Redis or a DB table.
   ============================================================ */
const buckets = new Map();

export function rateLimit(key, { limit = 20, windowMs = 60000 } = {}) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now > b.reset) { b = { count: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.count++;
  const ok = b.count <= limit;
  return { ok, remaining: Math.max(0, limit - b.count), retryAfter: Math.max(1, Math.ceil((b.reset - now) / 1000)) };
}

// occasional cleanup so the map can't grow unbounded
let lastSweep = 0;
export function sweep() {
  const now = Date.now();
  if (now - lastSweep < 60000) return;
  lastSweep = now;
  for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k);
}
