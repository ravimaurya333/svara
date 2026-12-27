/**
 * Lightweight per-user fixed-window rate limiter keyed by verified req.user.uid.
 *
 * Note: In serverless deployments (e.g., Vercel), each warm instance maintains
 * its own in-memory window. For strict global rate limits across instances,
 * back this with a shared store such as Redis/Upstash.
 */
export function createChatRateLimiter({
  windowMs = 60_000,
  maxRequests = 20,
} = {}) {
  const buckets = new Map();
  let lastPrune = Date.now();

  function pruneExpired(now) {
    if (now - lastPrune < windowMs) return;
    lastPrune = now;
    for (const [key, bucket] of buckets.entries()) {
      if (now >= bucket.resetAt) {
        buckets.delete(key);
      }
    }
  }

  return function chatRateLimit(req, res, next) {
    const key = req.user?.uid;
    if (!key) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const now = Date.now();
    pruneExpired(now);

    let bucket = buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, maxRequests - bucket.count);

    res.setHeader("RateLimit-Limit", String(maxRequests));
    res.setHeader("RateLimit-Remaining", String(remaining));

    if (bucket.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message: "You have sent too many messages. Please wait a moment and try again.",
      });
    }

    return next();
  };
}
