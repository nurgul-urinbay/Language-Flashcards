export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  if (status >= 500) {
    console.error(`[${req.requestId}]`, err);
  }

  res.status(status).json({
    error: status === 500 ? 'Internal Server Error' : err.message,
    message: status === 500
      ? 'Something went wrong on the server'
      : err.message,
    requestId: req.requestId
  });
}