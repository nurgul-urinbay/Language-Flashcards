const allowedFields = new Set(['language', 'search', 'sort', 'order', 'page', 'limit']);

export function validateCardsQuery(req, res, next) {
  const invalid = message => {
    const error = new Error(message);
    error.status = 400;
    next(error);
  };

  // Repeated parameters are arrays in Express; nested/unknown parameters are rejected.
  for (const [key, value] of Object.entries(req.query)) {
    if (!allowedFields.has(key)) {
      return invalid('Unknown query parameter: ' + key);
    }
    if (typeof value !== 'string') {
      return invalid('Query parameter must appear once: ' + key);
    }
  }

  // Only decimal positive integers are accepted, not e.g. 1.5, 1e3 or 0x10.
  for (const key of ['page', 'limit']) {
    const value = req.query[key];
    if (value !== undefined &&
        (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1)) {
      return invalid(key + ' must be a positive integer');
    }
  }

  // Existing service checks sort, order and the maximum limit.
  next();
}
