function errorHandler(error, req, res, next) {
  let status = 500;
  let errors = null;
  let message = 'Internal server error';

  if (error.name === 'ValidationError') {
    status = 400;
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = 'Validation failed';
  } else if (error.name === 'CastError') {
    status = 400;
    errors = [{ field: error.path || 'request', message: 'Invalid value' }];
    message = 'Invalid request';
  } else if (error.name === 'SyntaxError' && error.status === 400) {
    status = 400;
    errors = [{ field: 'request', message: 'Request body must be valid JSON' }];
    message = 'Invalid request';
  } else if (error.name === 'HttpError') {
    status = error.status;
    message = error.message;
    errors = error.errors || null;
  } else if (error.status === 404) {
    status = 404;
    message = error.message || 'Route not found';
  } else if (error.status >= 400 && error.status < 500) {
    status = error.status;
    message = error.status === 413 ? 'Request body is too large' : 'Invalid request';
  } else {
    console.error(error);
  }

  res.status(status).json({ message, errors });
}

module.exports = errorHandler;
