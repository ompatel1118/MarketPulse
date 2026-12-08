const createAuthRateLimit = ({ limit, windowMs, maxEntries = 10000, now = Date.now }) => {
  const buckets = new Map();

  return (req, res, next) => {
    const timestamp = now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= timestamp) {
      if (buckets.size >= maxEntries) buckets.delete(buckets.keys().next().value);
      bucket = { count: 0, resetAt: timestamp + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    if (bucket.count > limit) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - timestamp) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ status: 'error', message: 'Too many authentication requests. Try again later.' });
    }
    return next();
  };
};

module.exports = createAuthRateLimit;
