import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, '..', 'data', 'cards.json');

async function readData() {
  let raw;
  try {
    raw = await readFile(DATA_FILE, 'utf-8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      await mkdir(path.dirname(DATA_FILE), { recursive: true });
      await writeFile(DATA_FILE, '[]', 'utf-8');
      return [];
    }
    throw error;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('cards.json root must be an array');
    }
    return parsed;
  } catch {
    throw new Error('cards.json contains invalid JSON');
  }
}

async function writeData(data) {
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getAll() {
  return await readData();
}

export async function getById(id) {
  const cards = await readData();
  return cards.find((card) => card.id === Number(id)) ?? null;
}

export async function create(data) {
  const cards = await readData();
  const nextId = cards.reduce((max, c) => Math.max(max, Number(c.id) || 0), 0) + 1;

  const newCard = {
    word: data.word.trim(),
    translation: data.translation.trim(),
    language: data.language.trim(),
    level: data.level.trim(),
    difficulty: Number(data.difficulty),
    tags: Array.isArray(data.tags) ? data.tags : [],
    id: nextId,
    learned: false,
    addedAt: new Date().toISOString().slice(0, 10),
  };

  cards.push(newCard);
  await writeData(cards);
  return newCard;
}