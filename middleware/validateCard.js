const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function validateCard(mode) {
  return (req, res, next) => {
    const body = req.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const allowedFields = [
      'word', 'translation', 'language',
      'level', 'difficulty', 'tags', 'learned'
    ];

    const protectedFields = ['id', 'addedAt'];

    if (protectedFields.some(field => field in body)) {
      return res.status(400).json({
        error: 'You cannot set id or addedAt manually'
      });
    }

    if (Object.keys(body).some(field => !allowedFields.includes(field))) {
      return res.status(400).json({ error: 'Unknown field in request body' });
    }

    if (mode === 'create' || mode === 'replace') {
      const requiredFields = [
        'word', 'translation', 'language', 'level', 'difficulty'
      ];

      for (const field of requiredFields) {
        if (!(field in body)) {
          return res.status(400).json({ error: `${field} is required` });
        }
      }
    }

    if (mode === 'patch' && Object.keys(body).length === 0) {
      return res.status(400).json({ error: 'PATCH body cannot be empty' });
    }

    for (const field of ['word', 'translation', 'language']) {
      if (field in body &&
          (typeof body[field] !== 'string' || body[field].trim() === '')) {
        return res.status(400).json({ error: `${field} must be a non-empty string` });
      }
    }

    if ('level' in body && !LEVELS.includes(body.level)) {
      return res.status(400).json({ error: 'Level must be between A1 and C2' });
    }

    if ('difficulty' in body &&
        (typeof body.difficulty !== 'number' ||
         body.difficulty < 1 || body.difficulty > 10)) {
      return res.status(400).json({ error: 'Difficulty must be a number from 1 to 10' });
    }

    if ('tags' in body &&
        (!Array.isArray(body.tags) ||
         !body.tags.every(tag => typeof tag === 'string'))) {
      return res.status(400).json({ error: 'Tags must be an array of strings' });
    }

    if ('learned' in body && typeof body.learned !== 'boolean') {
      return res.status(400).json({ error: 'Learned must be true or false' });
    }

    next();
  };
}