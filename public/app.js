const cardsBox = document.getElementById('cards');
const errorBox = document.getElementById('error');
const statusBox = document.getElementById('status-message');
const loadingBox = document.getElementById('loading');

const searchInput = document.getElementById('search');
const filterSelect = document.getElementById('filter');
const languageSelect = document.getElementById('language');
const sortSelect = document.getElementById('sort');
const orderSelect = document.getElementById('order');
const limitSelect = document.getElementById('limit');

const form = document.getElementById('card-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

const dictionaryForm = document.getElementById('dictionary-form');
const dictionaryInput = document.getElementById('dictionary-query');
const dictionaryBtn = document.getElementById('dictionary-btn');
const dictionaryError = document.getElementById('dictionary-error');
const dictionaryResult = document.getElementById('dictionary-result');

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
  return (data && (data.message || data.error)) || 'An unexpected error occurred';
}

function resetForm() {
  state.editingId = null;
  state.editingLearned = false;
  form.reset();
  formTitle.textContent = 'Add Flashcard';
  submitBtn.textContent = 'Add';
  cancelEditBtn.hidden = true;
}

function startEdit(card) {
  state.editingId = card.id;
  state.editingLearned = Boolean(card.learned);

  document.getElementById('word').value = card.word;
  document.getElementById('translation').value = card.translation;
  languageSelect.value = card.language;
  document.getElementById('level').value = card.level;
  document.getElementById('difficulty').value = card.difficulty;
  document.getElementById('tags').value = Array.isArray(card.tags) ? card.tags.join(', ') : '';

  formTitle.textContent = `Edit Flashcard #${card.id}`;
  submitBtn.textContent = 'Save changes';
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

function populateLanguageSelects(languageNames) {
  const currentFilter = filterSelect.value;
  const currentFormLang = languageSelect.value;

  filterSelect.textContent = '';
  const allOption = document.createElement('option');
  allOption.value = '';
  allOption.textContent = 'All languages';
  filterSelect.appendChild(allOption);

  languageSelect.textContent = '';
  const placeholderOption = document.createElement('option');
  placeholderOption.value = '';
  placeholderOption.textContent = 'Select language';
  languageSelect.appendChild(placeholderOption);

  for (const name of languageNames) {
    const filterOption = document.createElement('option');
    filterOption.value = name;
    filterOption.textContent = name;
    filterSelect.appendChild(filterOption);

    const formOption = document.createElement('option');
    formOption.value = name;
    formOption.textContent = name;
    languageSelect.appendChild(formOption);
  }

  filterSelect.value = currentFilter;
  languageSelect.value = currentFormLang;
}

async function loadLanguagesFromApi() {
  try {
    const response = await fetch('/api/languages');
    if (!response.ok) return;
    const data = await response.json();
    const list = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
    const names = [...new Set(list.map(item => (typeof item === 'string' ? item : item.name)).filter(Boolean))].sort();
    populateLanguageSelects(names);
  } catch (error) {
    console.error('Error loading languages:', error);
  }
}

async function loadStats() {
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
  } catch (error) {
    console.error('Error loading stats:', error);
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

  pageInfo.textContent = `Page ${page} of ${totalPages} (total: ${totalItems})`;
  prevPageBtn.disabled = page <= 1;
  nextPageBtn.disabled = page >= totalPages;
}

function renderCards(cards) {
  cardsBox.textContent = '';

  if (!cards || cards.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No flashcards found. Try changing your filters or add a new card.';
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
    meta.textContent = `Difficulty: ${c.difficulty}/10 · ${isLearned ? '✓ Learned' : 'Not learned'}`;

    const tags = document.createElement('p');
    tags.className = 'tags';
    tags.textContent = Array.isArray(c.tags) && c.tags.length > 0
      ? c.tags.map(t => `#${t}`).join(' ')
      : '';

    const addedAt = document.createElement('small');
    addedAt.textContent = `Added: ${c.addedAt || c.added_at || '—'}`;

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const learnBtn = document.createElement('button');
    learnBtn.type = 'button';
    learnBtn.className = 'learn-btn';
    learnBtn.textContent = isLearned ? 'Return to study' : 'Mark as learned';
    learnBtn.addEventListener('click', () => handleToggleLearned(c));

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'edit-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEdit(c));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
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
    showError('Server is unavailable');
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

    showSuccess(data.learned ? 'Card marked as learned' : 'Card moved back to study');
    await Promise.all([loadStats(), loadCards()]);
  } catch {
    showError('Server is unavailable');
  }
}

async function handleDelete(card) {
  const confirmed = window.confirm(`Delete flashcard "${card.word}"?`);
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

    showSuccess(`Flashcard "${card.word}" deleted`);
    await Promise.all([loadStats(), loadCards()]);
  } catch {
    showError('Server is unavailable');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('');

  const payload = {
    word: document.getElementById('word').value.trim(),
    translation: document.getElementById('translation').value.trim(),
    language: languageSelect.value,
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
    showSuccess(isEditing ? 'Flashcard updated' : 'Flashcard added');
    await Promise.all([loadStats(), loadCards()]);
  } catch {
    showError('Server is unavailable');
  }
});

dictionaryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = dictionaryInput.value.trim();

  dictionaryError.textContent = '';
  dictionaryResult.hidden = true;
  dictionaryResult.textContent = '';

  if (!query) {
    dictionaryError.textContent = 'Please enter an English word to look up.';
    return;
  }

  dictionaryBtn.disabled = true;
  dictionaryBtn.textContent = 'Searching...';

  try {
    const response = await fetch(`/api/external?query=${encodeURIComponent(query)}`);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      dictionaryError.textContent = extractErrorMessage(data);
      return;
    }

    const heading = document.createElement('div');
    heading.className = 'dict-word-row';

    const wordEl = document.createElement('strong');
    wordEl.className = 'dict-word';
    wordEl.textContent = data.word;

    heading.appendChild(wordEl);

    if (data.phonetic) {
      const phoneticEl = document.createElement('span');
      phoneticEl.className = 'dict-phonetic';
      phoneticEl.textContent = data.phonetic;
      heading.appendChild(phoneticEl);
    }

    if (data.partOfSpeech) {
      const posEl = document.createElement('span');
      posEl.className = 'badge';
      posEl.textContent = data.partOfSpeech;
      heading.appendChild(posEl);
    }

    const defEl = document.createElement('p');
    defEl.className = 'dict-definition';
    defEl.textContent = data.definition;

    dictionaryResult.append(heading, defEl);

    if (data.example) {
      const exampleEl = document.createElement('p');
      exampleEl.className = 'dict-example';
      exampleEl.textContent = `Example: "${data.example}"`;
      dictionaryResult.appendChild(exampleEl);
    }

    dictionaryResult.hidden = false;
  } catch {
    dictionaryError.textContent = 'External dictionary service is unavailable.';
  } finally {
    dictionaryBtn.disabled = false;
    dictionaryBtn.textContent = 'Look up';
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

loadLanguagesFromApi();
loadStats();
loadCards();