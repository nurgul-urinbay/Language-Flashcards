const cardsBox = document.getElementById('cards');
const errorBox = document.getElementById('error');
const statusBox = document.getElementById('status-message');
const loadingBox = document.getElementById('loading');

const searchInput = document.getElementById('search');
const filterSelect = document.getElementById('filter');
const sortSelect = document.getElementById('sort');
const orderSelect = document.getElementById('order');
const limitSelect = document.getElementById('limit');

const form = document.getElementById('card-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

const prevPageBtn = document.getElementById('prev-page');
const nextPageBtn = document.getElementById('next-page');
const pageInfo = document.getElementById('page-info');

const statTotal = document.getElementById('stat-total');
const statLearned = document.getElementById('stat-learned');
const statUnlearned = document.getElementById('stat-unlearned');
const statLanguages = document.getElementById('stat-languages');

const state = {
  page: 1,
  limit: 10,
  totalPages: 1,
  editingId: null,
  editingLearned: false
};

let statusTimer = null;
let searchTimer = null;

function showError(message) {
  errorBox.textContent = message;
  if (message) {
    statusBox.textContent = '';
  }
}

function showSuccess(message) {
  errorBox.textContent = '';
  statusBox.textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    statusBox.textContent = '';
  }, 3000);
}

function extractErrorMessage(data) {
  if (data && Array.isArray(data.details) && data.details.length > 0) {
    return data.details.map(d => `${d.field}: ${d.message}`).join(' | ');
  }
  return (data && (data.message || data.error)) || 'Произошла ошибка';
}

function resetForm() {
  state.editingId = null;
  state.editingLearned = false;
  form.reset();
  formTitle.textContent = 'Добавить карточку';
  submitBtn.textContent = 'Добавить';
  cancelEditBtn.hidden = true;
}

function startEdit(card) {
  state.editingId = card.id;
  state.editingLearned = Boolean(card.learned);

  document.getElementById('word').value = card.word;
  document.getElementById('translation').value = card.translation;
  document.getElementById('language').value = card.language;
  document.getElementById('level').value = card.level;
  document.getElementById('difficulty').value = card.difficulty;
  document.getElementById('tags').value = Array.isArray(card.tags) ? card.tags.join(', ') : '';

  formTitle.textContent = `Редактирование карточки #${card.id}`;
  submitBtn.textContent = 'Сохранить изменения';
  cancelEditBtn.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function updateStats(cards) {
  const total = cards.length;
  const learned = cards.filter(c => Boolean(c.learned)).length;
  const unlearned = total - learned;

  const byLang = {};
  for (const c of cards) {
    byLang[c.language] = (byLang[c.language] || 0) + 1;
  }

  statTotal.textContent = String(total);
  statLearned.textContent = String(learned);
  statUnlearned.textContent = String(unlearned);

  const entries = Object.entries(byLang).sort((a, b) => a[0].localeCompare(b[0]));
  if (entries.length === 0) {
    statLanguages.textContent = '—';
  } else {
    statLanguages.textContent = entries.map(([lang, count]) => `${lang}: ${count}`).join(', ');
  }
}

async function loadMetadataAndLanguages() {
  try {
    const allCards = [];
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      const response = await fetch(`/api/cards?page=${page}&limit=10`);
      const result = await response.json();
      if (!response.ok || !Array.isArray(result.data)) return;

      allCards.push(...result.data);
      totalPages = result.pagination?.totalPages || 1;
      page += 1;
    }

    updateStats(allCards);

    const languages = [...new Set(allCards.map(c => c.language))].sort();
    const current = filterSelect.value;

    filterSelect.textContent = '';
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Все языки';
    filterSelect.appendChild(defaultOption);

    for (const lang of languages) {
      const option = document.createElement('option');
      option.value = lang;
      option.textContent = lang;
      filterSelect.appendChild(option);
    }

    filterSelect.value = current;
  } catch (error) {
    console.error('Error loading languages/stats:', error);
  }
}

function buildQueryString() {
  const params = new URLSearchParams();
  const language = filterSelect.value.trim();
  const search = searchInput.value.trim();
  const sort = sortSelect.value;
  const order = orderSelect.value;

  if (language) params.set('language', language);
  if (search) params.set('search', search);
  if (sort) params.set('sort', sort);
  if (order) params.set('order', order);

  params.set('page', String(state.page));
  params.set('limit', String(state.limit));

  return params.toString();
}

function renderPagination(pagination) {
  const page = pagination?.page ?? state.page;
  const totalPages = Math.max(pagination?.totalPages ?? 1, 1);
  const totalItems = pagination?.totalItems ?? 0;

  state.page = page;
  state.totalPages = totalPages;

  pageInfo.textContent = `Страница ${page} из ${totalPages} (всего: ${totalItems})`;
  prevPageBtn.disabled = page <= 1;
  nextPageBtn.disabled = page >= totalPages;
}

function renderCards(cards) {
  cardsBox.textContent = '';

  if (!cards || cards.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Карточек не найдено. Попробуйте изменить фильтры или добавить новую карточку.';
    cardsBox.appendChild(empty);
    return;
  }

  for (const c of cards) {
    const isLearned = Boolean(c.learned);
    const cardEl = document.createElement('article');
    cardEl.className = isLearned ? 'card learned' : 'card';

    const title = document.createElement('h3');
    title.textContent = c.word;

    const translation = document.createElement('p');
    translation.textContent = c.translation;

    const badges = document.createElement('div');
    badges.className = 'badges';

    const langBadge = document.createElement('span');
    langBadge.className = 'badge';
    langBadge.textContent = c.language;

    const levelBadge = document.createElement('span');
    levelBadge.className = 'badge';
    levelBadge.textContent = c.level;

    badges.append(langBadge, levelBadge);

    const meta = document.createElement('p');
    meta.textContent = `Сложность: ${c.difficulty}/10 · ${isLearned ? '✓ Выучено' : 'Не выучено'}`;

    const tags = document.createElement('p');
    tags.className = 'tags';
    tags.textContent = Array.isArray(c.tags) && c.tags.length > 0
      ? c.tags.map(t => `#${t}`).join(' ')
      : '';

    const addedAt = document.createElement('small');
    addedAt.textContent = `Добавлено: ${c.addedAt || '—'}`;

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const learnBtn = document.createElement('button');
    learnBtn.type = 'button';
    learnBtn.className = 'learn-btn';
    learnBtn.textContent = isLearned ? 'Вернуть в изучение' : 'Я выучила';
    learnBtn.addEventListener('click', () => handleToggleLearned(c));

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'edit-btn';
    editBtn.textContent = 'Редактировать';
    editBtn.addEventListener('click', () => startEdit(c));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', () => handleDelete(c));

    actions.append(learnBtn, editBtn, deleteBtn);
    cardEl.append(title, translation, badges, meta, tags, addedAt, actions);
    cardsBox.appendChild(cardEl);
  }
}

async function loadCards() {
  loadingBox.hidden = false;
  showError('');

  try {
    const query = buildQueryString();
    const response = await fetch(`/api/cards?${query}`);
    const result = await response.json();

    if (!response.ok) {
      showError(extractErrorMessage(result));
      renderCards([]);
      return;
    }

    renderCards(result.data);
    renderPagination(result.pagination);
  } catch (error) {
    console.error('Error loading cards:', error);
    showError('Сервер недоступен');
  } finally {
    loadingBox.hidden = true;
  }
}

async function handleToggleLearned(card) {
  showError('');
  try {
    const response = await fetch(`/api/cards/${encodeURIComponent(card.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ learned: !card.learned })
    });
    const data = await response.json();

    if (!response.ok) {
      showError(extractErrorMessage(data));
      return;
    }

    showSuccess(data.learned ? 'Карточка отмечена как выученная' : 'Карточка возвращена в изучение');
    await Promise.all([loadMetadataAndLanguages(), loadCards()]);
  } catch {
    showError('Сервер недоступен');
  }
}

async function handleDelete(card) {
  const confirmed = window.confirm(`Удалить карточку «${card.word}»?`);
  if (!confirmed) return;

  showError('');
  try {
    const response = await fetch(`/api/cards/${encodeURIComponent(card.id)}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      showError(extractErrorMessage(data));
      return;
    }

    if (state.editingId === card.id) {
      resetForm();
    }

    showSuccess(`Карточка «${card.word}» удалена`);
    await Promise.all([loadMetadataAndLanguages(), loadCards()]);
  } catch {
    showError('Сервер недоступен');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('');

  const payload = {
    word: document.getElementById('word').value.trim(),
    translation: document.getElementById('translation').value.trim(),
    language: document.getElementById('language').value.trim(),
    level: document.getElementById('level').value,
    difficulty: Number(document.getElementById('difficulty').value),
    learned: state.editingId !== null ? state.editingLearned : false,
    tags: document.getElementById('tags').value
      .split(',')
      .map(t => t.trim())
      .filter(Boolean)
  };

  const isEditing = state.editingId !== null;
  const url = isEditing
    ? `/api/cards/${encodeURIComponent(state.editingId)}`
    : '/api/cards';
  const method = isEditing ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok) {
      showError(extractErrorMessage(data));
      return;
    }

    resetForm();
    showSuccess(isEditing ? 'Карточка обновлена' : 'Карточка добавлена');
    await Promise.all([loadMetadataAndLanguages(), loadCards()]);
  } catch {
    showError('Сервер недоступен');
  }
});

cancelEditBtn.addEventListener('click', resetForm);

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.page = 1;
    loadCards();
  }, 250);
});

filterSelect.addEventListener('change', () => {
  state.page = 1;
  loadCards();
});

sortSelect.addEventListener('change', () => {
  state.page = 1;
  loadCards();
});

orderSelect.addEventListener('change', () => {
  state.page = 1;
  loadCards();
});

limitSelect.addEventListener('change', () => {
  state.limit = Number(limitSelect.value);
  state.page = 1;
  loadCards();
});

prevPageBtn.addEventListener('click', () => {
  if (state.page > 1) {
    state.page -= 1;
    loadCards();
  }
});

nextPageBtn.addEventListener('click', () => {
  if (state.page < state.totalPages) {
    state.page += 1;
    loadCards();
  }
});

loadMetadataAndLanguages();
loadCards();