
import { getAllLanguages } from '../repositories/languages.repository.js';

export async function getLanguages(req, res, next) {
    try {
        const languages = await getAllLanguages();
        res.status(200).json(languages);
    } catch (error) {
        next(error);
    }
}
