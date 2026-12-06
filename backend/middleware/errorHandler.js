const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || error.status || 500;
  let message = statusCode >= 500 ? 'An unexpected server error occurred' : error.message || 'Request failed';

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
    message = 'Request data is invalid';
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with these details already exists';
  }

  if (statusCode >= 500) console.error(`Request failed with ${error.name || 'Error'} (${req.method} ${req.path})`);

  res.status(statusCode).json({
    status: 'error',
    message
  });
};

module.exports = errorHandler;
