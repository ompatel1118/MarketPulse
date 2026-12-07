const createActivityIngestionGuard = ({ limit = 300, windowMs = 60_000, maxEntries = 10_000, now = Date.now } = {}) => {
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
      res.set('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt - timestamp) / 1000))));
      return res.status(429).json({ status: 'error', message: 'Too many activity events. Try again later.' });
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ status: 'error', message: 'Request body must be a JSON object' });
    }
    return next();
  };
};

module.exports = createActivityIngestionGuard;
