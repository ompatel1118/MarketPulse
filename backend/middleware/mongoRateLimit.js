const RateLimitCounter = require('../models/RateLimitCounter');

const consume = async ({ namespace, key, limit, windowMs, now = Date.now, model = RateLimitCounter }) => {
  const timestamp = now();
  const bucketKey = `${namespace}:${key}`;
  let bucket = await model.findOneAndUpdate(
    { key: bucketKey, resetAt: { $gt: new Date(timestamp) } },
    { $inc: { count: 1 } },
    { returnDocument: 'after' }
  );
  if (!bucket) {
    bucket = await model.findOneAndUpdate(
      { key: bucketKey, resetAt: { $lte: new Date(timestamp) } },
      { $set: { count: 1, resetAt: new Date(timestamp + windowMs), expiresAt: new Date(timestamp + windowMs) } },
      { returnDocument: 'after' }
    );
  }
  if (!bucket) {
    try {
      bucket = await model.findOneAndUpdate(
        { key: bucketKey },
        { $set: { count: 1, resetAt: new Date(timestamp + windowMs), expiresAt: new Date(timestamp + windowMs) }, $setOnInsert: { key: bucketKey } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      bucket = await model.findOneAndUpdate({ key: bucketKey }, { $inc: { count: 1 } }, { returnDocument: 'after' });
    }
  }
  return {
    allowed: bucket.count <= limit,
    retryAfter: Math.max(1, Math.ceil((new Date(bucket.resetAt).getTime() - timestamp) / 1000)),
  };
};

module.exports = ({ namespace, limit, windowMs, now = Date.now, model = RateLimitCounter, message }) => async (req, res, next) => {
  try {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const result = await consume({ namespace, key, limit, windowMs, now, model });
    if (!result.allowed) {
      res.set('Retry-After', String(result.retryAfter));
      return res.status(429).json({ status: 'error', message });
    }
    return next();
  } catch (error) { return next(error); }
};

module.exports.consume = consume;
