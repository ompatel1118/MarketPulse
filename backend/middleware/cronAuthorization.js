const crypto = require('node:crypto');

const authorizeCron = (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  const authorization = req.get('authorization') || '';
  const provided = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';

  if (!secret || !provided) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }

  const expectedBuffer = Buffer.from(secret);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, providedBuffer)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized' });
  }

  return next();
};

module.exports = authorizeCron;
