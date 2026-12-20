const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || [];

  // Map common Prisma errors cleanly without leaking internal SQL details.
  if (err.code === 'P2002') {
    statusCode = 409;
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
    message = `A record with this ${target} already exists.`;
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Requested resource was not found.';
  } else if (err.code === 'P2003') {
    statusCode = 400;
    message = 'Invalid reference to a related resource.';
  }

  if (statusCode >= 500 && env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
    errors = [];
  }

  const response = {
    success: false,
    message,
    errors,
  };

  if (env.NODE_ENV === 'development' && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = { notFoundHandler, errorHandler };
