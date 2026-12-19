import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'cards.json');

async function readData() {
  try {
    const content = await readFile(DATA_FILE, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await mkdir(DATA_DIR, { recursive: true });
      await writeData([]);
      return [];
    }
    throw error;
  }
}

async function writeData(cards) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(cards, null, 2), 'utf-8');
}

export async function getAll() {
  return readData();
}

export async function getById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId < 1) return null;

  const cards = await readData();
  return cards.find(card => card.id === numericId) || null;
}

export async function create(data) {
  const cards = await readData();

  const newId = cards.length
    ? Math.max(...cards.map(card => card.id)) + 1
    : 1;

  const newCard = {
    id: newId,
    word: data.word,
    translation: data.translation,
    language: data.language,
    level: data.level,
    difficulty: data.difficulty,
    tags: data.tags || [],
    learned: data.learned ?? false,
    addedAt: new Date().toISOString()
  };

  cards.push(newCard);
  await writeData(cards);

  return newCard;
}

export async function update(id, data, replace) {
  const numericId = Number(id);
  const cards = await readData();
  const index = cards.findIndex(card => card.id === numericId);

  if (index === -1) return null;

  const current = cards[index];

  const updated = replace
    ? {
        id: current.id,
        word: data.word,
        translation: data.translation,
        language: data.language,
        level: data.level,
        difficulty: data.difficulty,
        tags: data.tags || [],
        learned: data.learned ?? false,
        addedAt: current.addedAt
      }
    : { ...current, ...data };

  if (
    typeof updated.word !== 'string' || !updated.word.trim() ||
    typeof updated.translation !== 'string' || !updated.translation.trim() ||
    typeof updated.language !== 'string' || !updated.language.trim() ||
    !['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(updated.level) ||
    typeof updated.difficulty !== 'number' ||
    updated.difficulty < 1 || updated.difficulty > 10 ||
    !Array.isArray(updated.tags) ||
    !updated.tags.every(tag => typeof tag === 'string') ||
    typeof updated.learned !== 'boolean'
  ) {
    const error = new Error('Updated card would be invalid');
    error.status = 400;
    throw error;
  }

  cards[index] = updated;
  await writeData(cards);

  return updated;
}

export async function deleteCard(id) {
  const numericId = Number(id);
  const cards = await readData();
  const index = cards.findIndex(card => card.id === numericId);

  if (index === -1) return false;

  cards.splice(index, 1);
  await writeData(cards);

  return true;
}