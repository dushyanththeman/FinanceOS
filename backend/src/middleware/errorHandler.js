// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const isDev = process.env.NODE_ENV !== 'production';

  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: 'A record with this value already exists',
      requestId: req.id,
    });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: 'Record not found',
      requestId: req.id,
    });
  }

  const message =
    status === 500 && !isDev
      ? 'An unexpected error occurred'
      : err.message || 'An unexpected error occurred';

  // eslint-disable-next-line no-console
  console.error(
    `[${req.id || 'no-id'}] ${status} ${req.method} ${req.originalUrl}:`,
    err.stack,
  );

  return res.status(status).json({
    success: false,
    error: message,
    requestId: req.id,
    ...(isDev && status === 500 && { stack: err.stack }),
  });
}

module.exports = { errorHandler };
