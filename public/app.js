const cardsBox = document.getElementById('cards');
const errorBox = document.getElementById('error');
const filter = document.getElementById('filter');
const form = document.getElementById('card-form');

async function loadCards(language = '') {
  try {
    const url = language
      ? '/api/cards?language=' + encodeURIComponent(language)
      : '/api/cards';
    const response = await fetch(url);
    const cards = await response.json();
    if (!response.ok) {
      errorBox.textContent = cards.error;
      return;
    }
    renderCards(cards);
  } catch {
    errorBox.textContent = 'Сервер недоступен';
  }
}

function renderCards(cards) {
  cardsBox.innerHTML = '';
  if (cards.length === 0) {
    cardsBox.textContent = 'Карточек не найдено';
    return;
  }
  for (const c of cards) {
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `
      <h3>${c.word}</h3>
      <p>${c.translation}</p>
      <span class="badge">${c.language}</span>
      <span class="badge">${c.level}</span>
      <p>Сложность: ${c.difficulty} · ${c.learned ? '✓ Выучено' : 'Не выучено'}</p>
      <p class="tags">${c.tags.map(t => '#' + t).join(' ')}</p>
      <small>Добавлено: ${c.addedAt}</small>`;
    cardsBox.appendChild(div);
  }
}

filter.addEventListener('change', () => loadCards(filter.value));

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox.textContent = '';

  const newCard = {
    word: document.getElementById('word').value.trim(),
    translation: document.getElementById('translation').value.trim(),
    language: document.getElementById('language').value.trim(),
    level: document.getElementById('level').value,
    difficulty: Number(document.getElementById('difficulty').value),
    learned: document.getElementById('learned').checked,
    tags: document.getElementById('tags').value
      .split(',').map(t => t.trim()).filter(Boolean)
  };

  try {
    const response = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCard)
    });
    const data = await response.json();
    if (!response.ok) {
      errorBox.textContent = data.error;
      return;
    }
    form.reset();
    loadCards(filter.value);
  } catch {
    errorBox.textContent = 'Сервер недоступен';
  }
});

loadCards();