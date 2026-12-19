import { randomUUID } from 'node:crypto';

export function requestLogger(req, res, next) {
  req.requestId = randomUUID();

  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;

    console.log(
      `[${req.requestId}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`
    );
  });

  next();
}