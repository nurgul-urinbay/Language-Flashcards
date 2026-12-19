const cardsBox = document.getElementById('cards');
const errorBox = document.getElementById('error');
const filter = document.getElementById('filter');
const form = document.getElementById('card-form');

function getLearnedIds() {
  try {
    return JSON.parse(localStorage.getItem('learnedIds')) || [];
  } catch {
    return [];
  }
}

function toggleLearned(id) {
  const ids = getLearnedIds();
  const updated = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
  try {
    localStorage.setItem('learnedIds', JSON.stringify(updated));
  } catch {
  
  }
}

async function loadLanguages() {
  try {
    const response = await fetch('/api/cards');
    const result = await response.json();
    if (!response.ok) return;

    const cards = result.data;
    const languages = [...new Set(cards.map(c => c.language))].sort();
    const current = filter.value;

    filter.innerHTML = '<option value="">Все языки</option>';

    for (const lang of languages) {
      const option = document.createElement('option');
      option.value = lang;
      option.textContent = lang;
      filter.appendChild(option);
    }

    filter.value = current;
  } catch (error) {
    console.error('Error loading languages:', error);
  }
}

async function loadCards(language = '') {
  try {
    const url = language
      ? '/api/cards?language=' + encodeURIComponent(language)
      : '/api/cards';

    const response = await fetch(url);
    const result = await response.json();

    if (!response.ok) {
      errorBox.textContent = result.error;
      return;
    }

    errorBox.textContent = '';
    renderCards(result.data);
  } catch (error) {
    console.error('Error loading cards:', error);
    errorBox.textContent = 'Сервер недоступен';
  }
}

function renderCards(cards) {
  cardsBox.innerHTML = '';
  if (cards.length === 0) {
    cardsBox.textContent = 'Карточек не найдено';
    return;
  }

  const learnedIds = getLearnedIds();

  for (const c of cards) {
    const isLearned = learnedIds.includes(String(c.id));
    const div = document.createElement('div');
    div.className = isLearned ? 'card learned' : 'card';
    div.innerHTML = `
      <h3>${c.word}</h3>
      <p>${c.translation}</p>
      <span class="badge">${c.language}</span>
      <span class="badge">${c.level}</span>
      <p>Сложность: ${c.difficulty} · ${isLearned ? '✓ Выучено' : 'Не выучено'}</p>
      <p class="tags">${c.tags.map(t => '#' + t).join(' ')}</p>
      <small>Добавлено: ${c.addedAt}</small>
      <button class="learn-btn" data-id="${c.id}">
        ${isLearned ? 'Вернуть в изучение' : 'Я выучила'}
      </button>`;
    cardsBox.appendChild(div);
  }

  cardsBox.querySelectorAll('.learn-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleLearned(btn.dataset.id);
      renderCards(cards);
    });
  });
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
    learned: false,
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
    await loadLanguages();
    loadCards(filter.value);
  } catch {
    errorBox.textContent = 'Сервер недоступен';
  }
});

loadLanguages();
loadCards();