function errorHandler(error, req, res, next) {
  let status = 500;
  let errors = null;
  let message = error.message || 'Internal server error';

  if (error.name === 'ValidationError') {
    status = 400;
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = 'Validation failed';
  } else if (
    error.name === 'CastError' ||
    (error.name === 'SyntaxError' && error.status === 400)
  ) {
    status = 400;
    errors = [{ field: error.path || 'request', message }];
    message = 'Invalid request';
  } else if (error.name === 'HttpError') {
    status = error.status;
    errors = error.errors || null;
  }

  res.status(status).json({ message, errors });
}

module.exports = errorHandler;
