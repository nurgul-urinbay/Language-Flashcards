import { lookupWord } from '../services/external.service.js';

export async function getExternalWord(req, res, next) {
  try {
    const { query } = req.query;
    const result = await lookupWord(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
}