const createMongoRateLimit = require('./mongoRateLimit');

module.exports = ({ limit, windowMs, now, model } = {}) => createMongoRateLimit({
  namespace: 'auth', limit, windowMs, now, model,
  message: 'Too many authentication requests. Try again later.',
});
