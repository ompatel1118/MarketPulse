const mongoose = require('mongoose');

const databaseAvailability = (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();

  return res.status(503).json({
    status: 'error',
    message: 'Database is unavailable. Retry after the database connection is restored.'
  });
};

module.exports = databaseAvailability;
