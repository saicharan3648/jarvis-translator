export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: 'API endpoint not found.',
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = Number(err?.statusCode) || 500;
  const code = err?.code || 'INTERNAL_SERVER_ERROR';
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production' && code === 'INTERNAL_SERVER_ERROR'
      ? 'An unexpected error occurred on the translation server.'
      : err?.message || 'An unexpected error occurred.';

  res.status(statusCode).json({
    error: message,
    code,
  });
}
