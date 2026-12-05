const errorHandler = (error, req, res, next) => {
  const statusCode = error.statusCode || error.status || 500;

  res.status(statusCode).json({
    status: 'error',
    message: error.message || 'Internal Server Error'
  });
};

module.exports = errorHandler;
