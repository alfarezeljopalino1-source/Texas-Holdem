class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message =
    err instanceof AppError
      ? err.message
      : statusCode >= 500
        ? 'Terjadi kesalahan pada server. Pastikan MySQL Laragon aktif.'
        : err.message;

  if (statusCode >= 500 && !(err instanceof AppError)) {
    console.error('[ServerError]', err);
  }

  if (req.path.startsWith('/api/')) {
    return res.status(statusCode).json({ error: message });
  }

  res.status(statusCode).send(message);
}

module.exports = {
  AppError,
  asyncHandler,
  errorHandler
};
