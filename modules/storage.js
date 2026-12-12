import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
function processCards(cards){

}
export default processCards;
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
    return JSON.parse(raw);
  } catch {
    throw new Error('cards.json contains invalid JSON');
  }
}

async function writeData(data) {
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getAll() {
  return readData();
}

export async function getById(id) {
  const cards = await readData();
  return cards.find((card) => card.id === Number(id)) ?? null;
}

export async function create(data) {
  const cards = await readData();
  const nextId = cards.reduce((max, c) => Math.max(max, c.id), 0) + 1;
  const card = {
    ...data,
    id: nextId,
    learned: false,
    addedAt: new Date().toISOString().slice(0, 10),
  };
  cards.push(card);
  await writeData(cards);
  return card;
}