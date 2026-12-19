import * as repository from '../repositories/cards.repository.js';

export async function getAllCards(query) {
  const {
    language,
    search,
    sort = 'word',
    order = 'asc',
    page = '1',
    limit = '10'
  } = query;

  const allowedSortFields = ['word', 'language', 'level', 'difficulty'];

  if (!allowedSortFields.includes(sort)) {
    const error = new Error('Invalid sort field');
    error.status = 400;
    throw error;
  }

  if (!['asc', 'desc'].includes(order)) {
    const error = new Error('Order must be asc or desc');
    error.status = 400;
    throw error;
  }

  const pageNumber = Number(page);
  const limitNumber = Number(limit);

  if (!Number.isInteger(pageNumber) || pageNumber < 1 ||
      !Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 100) {
    const error = new Error('Invalid page or limit');
    error.status = 400;
    throw error;
  }

  let cards = await repository.getAll();

  if (language) {
    cards = cards.filter(
      card => card.language.toLowerCase() === language.toLowerCase()
    );
  }

  if (search) {
    const term = search.toLowerCase();
    cards = cards.filter(card =>
      card.word.toLowerCase().includes(term) ||
      card.translation.toLowerCase().includes(term)
    );
  }

  cards.sort((a, b) => {
    const first = a[sort];
    const second = b[sort];

    const comparison = typeof first === 'number'
      ? first - second
      : String(first).localeCompare(String(second));

    return order === 'asc' ? comparison : -comparison;
  });

  const totalItems = cards.length;
  const totalPages = Math.ceil(totalItems / limitNumber);
  const start = (pageNumber - 1) * limitNumber;

  return {
    data: cards.slice(start, start + limitNumber),
    pagination: {
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages
    }
  };
}

export async function getCardById(id) {
  return repository.getById(id);
}

export async function createCard(data) {
  return repository.create(data);
}

export async function updateCard(id, data, replace) {
  return repository.update(id, data, replace);
}

export async function deleteCard(id) {
  return repository.deleteCard(id);
}