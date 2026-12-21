import * as cardService from '../services/cards.operations.js';

export async function getAllCards(req, res, next) {
  try {
    const result = await cardService.getAllCards(req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getCardById(req, res, next) {
  try {
    const card = await cardService.getCardById(req.params.id);

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.status(200).json(card);
  } catch (error) {
    next(error);
  }
}

export async function createCard(req, res, next) {
  try {
    const card = await cardService.createCard(req.body);
    res.status(201).json(card);
  } catch (error) {
    next(error);
  }
}

export async function replaceCard(req, res, next) {
  try {
    const card = await cardService.updateCard(req.params.id, req.body, true);

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.status(200).json(card);
  } catch (error) {
    next(error);
  }
}

export async function patchCard(req, res, next) {
  try {
    const card = await cardService.updateCard(req.params.id, req.body, false);

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.status(200).json(card);
  } catch (error) {
    next(error);
  }
}

export async function deleteCard(req, res, next) {
  try {
    const deleted = await cardService.deleteCard(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}