const createMongoRateLimit = require('./mongoRateLimit');

module.exports = ({ limit = 300, windowMs = 60_000, now, model } = {}) => {
  const rateLimit = createMongoRateLimit({
    namespace: 'activity', limit, windowMs, now, model,
    message: 'Too many activity events. Try again later.',
  });
  return async (req, res, next) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ status: 'error', message: 'Request body must be a JSON object' });
    }
    return rateLimit(req, res, next);
  };
};
