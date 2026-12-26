import express from 'express';

import {
    getAllCards,
    getCardById,
    createCard,
    replaceCard,
    patchCard,
    deleteCard
} from '../controllers/cards.controller.js';

import { validateCard } from '../middleware/validateCard.js';
import { validateCardsQuery } from '../middleware/validateCardsQuery.js';

const router = express.Router();

router.param('id', (req, res, next, id) => {
    const numericId = Number(id);

    if (!/^\d+$/.test(id) ||
        !Number.isInteger(numericId) ||
        numericId < 1 ||
        numericId > 2147483647) {

        const error = new Error('Invalid card ID');
        error.status = 400;
        return next(error);
    }

    next();
});

//GET all cards, POST a new card
router.route('/')
    .get(validateCardsQuery, getAllCards)
    .post(validateCard('create'), createCard)
    .all((req, res) => {
        res.set('Allow', 'GET, POST');
        res.status(405).json({
            error: 'Method Not Allowed',
            message: 'Method not supported'
        });
    });

//GET, PUT, PATCH, DELETE individual cards
router.route('/:id')
    .get(getCardById)
    .put(validateCard('replace'), replaceCard)
    .patch(validateCard('patch'), patchCard)
    .delete(deleteCard)
    .all((req, res) => {
        res.set('Allow', 'GET, PUT, PATCH, DELETE');
        res.status(405).json({
            error: 'Method Not Allowed',
            message: 'Method not supported'
        });
    });

export default router;
