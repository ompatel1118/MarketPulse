const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { readSessionCookie } = require('../utils/authSession');

const protect = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : readSessionCookie(req);

    if (!token) {
      const error = new Error('Not authorized');
      error.statusCode = 401;
      return next(error);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password +tokenVersion');

    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 401;
      return next(error);
    }

    if (!user.isActive) {
      const error = new Error('Account is inactive');
      error.statusCode = 401;
      return next(error);
    }

    if ((decoded.tokenVersion || 0) !== user.tokenVersion) {
      const error = new Error('Session expired');
      error.statusCode = 401;
      return next(error);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      error.statusCode = 401;
      error.message = 'Not authorized';
    }
    next(error);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error('Forbidden');
      error.statusCode = 403;
      return next(error);
    }

    next();
  };
};

module.exports = { protect, authorize };
