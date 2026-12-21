import * as service from './cards.service.js';
import * as repository from '../repositories/cards.repository.js';

// The JSON repository reads and writes the full file. Serialize requests within
// this server process so concurrent writes cannot assign the same ID or lose data.
let pending = Promise.resolve();

function inOrder(operation) {
  const result = pending.then(operation);
  // A rejected operation must not block subsequent requests.
  pending = result.catch(() => {});
  return result;
}

const normalize = value => typeof value === 'string'
  ? value.trim().normalize('NFC').toLowerCase()
  : null;

// Business rule: a card with the same word, translation and language is a duplicate.
// A word may still have multiple meanings or belong to different languages.
async function rejectDuplicate(candidate, excludedId = null) {
  const keys = ['word', 'translation', 'language'];
  const values = keys.map(key => normalize(candidate[key]));
  // Let the existing repository validate an invalid merged record on PATCH.
  if (values.some(value => value === null || value === '')) return;

  const cards = await repository.getAll();
  const duplicate = cards.some(card => card.id !== excludedId &&
    keys.every((key, index) => normalize(card[key]) === values[index]));
  if (duplicate) {
    const error = new Error('A card with this word, translation and language already exists');
    error.status = 409;
    throw error;
  }
}

// Keep the same service API: controller response formats and IDs remain unchanged.
export function getAllCards(query) {
  return inOrder(() => service.getAllCards(query));
}

export function getCardById(id) {
  return inOrder(() => service.getCardById(id));
}

export function createCard(data) {
  return inOrder(async () => {
    await rejectDuplicate(data);
    return service.createCard(data);
  });
}

export function updateCard(id, data, replace) {
  return inOrder(async () => {
    const current = await service.getCardById(id);
    if (!current) return null;

    const candidate = replace ? data : { ...current, ...data };
    await rejectDuplicate(candidate, current.id);
    return service.updateCard(id, data, replace);
  });
}

export function deleteCard(id) {
  return inOrder(() => service.deleteCard(id));
}
