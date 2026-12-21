import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const root = fileURLToPath(new URL('..', import.meta.url));
let fixture, dataFile, server, app, baseUrl;

async function startServer() {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = 'http://127.0.0.1:' + server.address().port;
}
async function stopServer() {
  if (server?.listening) {
    await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  }
}

before(async () => {
  fixture = await mkdtemp(path.join(root, '.cards-api-test-'));
  for (const entry of ['app.js', 'controllers', 'data', 'middleware', 'repositories', 'routes', 'services', 'public']) {
    await cp(path.join(root, entry), path.join(fixture, entry), { recursive: true });
  }
  dataFile = path.join(fixture, 'data', 'cards.json');
  app = (await import(pathToFileURL(path.join(fixture, 'app.js')).href)).default;
  await startServer();
});

after(async () => {
  await stopServer();
  if (fixture) await rm(fixture, { recursive: true, force: true });
});

async function request(method = 'GET', endpoint = '/api/cards', body) {
  const response = await fetch(baseUrl + endpoint, {
    method,
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body)
    })
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null, text, headers: response.headers };
}
// Start a fresh Node process against the same temporary JSON file.
async function verifyFreshProcess(id, expected) {
  const previousUrl = baseUrl;
  const child = spawn(process.execPath, ['--input-type=module', '-e',
    "import app from './app.js'; const server = app.listen(0, '127.0.0.1', () => console.log('TEST_PORT=' + server.address().port));"
  ], { cwd: fixture, stdio: ['ignore', 'pipe', 'pipe'] });
  const exited = once(child, 'exit');
  let timer, stdout = '', stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  try {
    const port = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Test server did not start: ' + stderr)), 5000);
      child.once('error', reject);
      child.once('exit', code => reject(new Error('Test server exited: ' + code + ' ' + stderr)));
      child.stdout.on('data', chunk => {
        stdout += chunk;
        const match = stdout.match(/TEST_PORT=(\d+)/);
        if (match) resolve(Number(match[1]));
      });
    });
    baseUrl = 'http://127.0.0.1:' + port;
    const found = await request('GET', endpoint(id));
    assert.equal(found.status, 200);
    assert.deepEqual(found.body, expected);
  } finally {
    clearTimeout(timer);
    baseUrl = previousUrl;
    if (child.exitCode === null) child.kill();
    await exited;
  }
}

async function storedCards() {
  return JSON.parse(await readFile(dataFile, 'utf8'));
}
const sample = (word = 'Integration test word') => ({
  word, translation: 'Тестовый перевод', language: 'English',
  level: 'B1', difficulty: 4, tags: ['test'], learned: false
});
const endpoint = id => '/api/cards/' + id;

test('dataset contains at least 20 complete realistic records with unique numeric IDs', async () => {
  const cards = await storedCards();
  assert.ok(cards.length >= 20, 'Actual record count: ' + cards.length);
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length);
  for (const c of cards) {
    assert.ok(Number.isSafeInteger(c.id) && c.id > 0);
    for (const key of ['word', 'translation', 'language']) assert.ok(typeof c[key] === 'string' && c[key].trim(), key);
    assert.ok(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(c.level));
    assert.ok(typeof c.difficulty === 'number' && c.difficulty >= 1 && c.difficulty <= 10);
    assert.ok(Array.isArray(c.tags) && c.tags.every(t => typeof t === 'string'));
    assert.equal(typeof c.learned, 'boolean');
    assert.ok(typeof c.addedAt === 'string' && !Number.isNaN(Date.parse(c.addedAt)));
  }
});

test('GET returns cards and pagination; individual card remains accessible', async () => {
  const result = await request();
  assert.equal(result.status, 200);
  assert.equal(result.body.data.length, 10);
  assert.equal(result.body.pagination.totalItems, (await storedCards()).length);
  const one = await request('GET', endpoint(1));
  assert.equal(one.status, 200);
  assert.equal(one.body.id, 1);
});

test('POST, PUT, PATCH, DELETE and persistence after restart', async () => {
  const created = await request('POST', '/api/cards', sample());
  assert.equal(created.status, 201);
  const { id, addedAt } = created.body;
  assert.ok(Number.isSafeInteger(id));
  try {
    const put = await request('PUT', endpoint(id), { ...sample('Replacement word'), difficulty: 7 });
    assert.equal(put.status, 200);
    assert.equal(put.body.id, id);
    assert.equal(put.body.addedAt, addedAt);
    assert.equal(put.body.word, 'Replacement word');
    const patch = await request('PATCH', endpoint(id), { learned: true });
    assert.equal(patch.status, 200);
    assert.equal(patch.body.learned, true);
    assert.equal(patch.body.word, put.body.word);
    assert.equal(patch.body.difficulty, 7);
    assert.deepEqual((await storedCards()).find(c => c.id === id), patch.body);
    await stopServer();
    try {
      await verifyFreshProcess(id, patch.body);
    } finally {
      await startServer();
    }
    assert.deepEqual((await request('GET', endpoint(id))).body, patch.body);
    const del = await request('DELETE', endpoint(id));
    assert.equal(del.status, 204);
    assert.equal(del.text, '');
    assert.equal((await request('GET', endpoint(id))).status, 404);
    assert.ok(!(await storedCards()).some(c => c.id === id));
  } finally {
    await request('DELETE', endpoint(id));
  }
});

test('invalid bodies for POST, PUT, PATCH return 400 without modifying storage', async () => {
  const original = await readFile(dataFile, 'utf8');
  const cases = [
    ['POST', '/api/cards', {}],
    ['POST', '/api/cards', []],
    ['POST', '/api/cards', { ...sample(), word: '  ' }],
    ['POST', '/api/cards', { ...sample(), level: 'D1' }],
    ['POST', '/api/cards', { ...sample(), difficulty: 11 }],
    ['POST', '/api/cards', { ...sample(), difficulty: '4' }],
    ['POST', '/api/cards', { ...sample(), tags: [42] }],
    ['POST', '/api/cards', { ...sample(), learned: 'false' }],
    ['POST', '/api/cards', { ...sample(), unknown: true }],
    ['PUT', endpoint(1), { word: 'Incomplete' }],
    ['PATCH', endpoint(1), {}],
    ['PATCH', endpoint(1), { id: 100 }],
    ['PATCH', endpoint(1), { addedAt: '2030-01-01' }],
    ['PATCH', endpoint(1), { translation: '' }]
  ];
  for (const [method, url, body] of cases) {
    assert.equal((await request(method, url, body)).status, 400, method + ' ' + JSON.stringify(body));
  }
  assert.equal(await readFile(dataFile, 'utf8'), original);
});

test('PATCH validates the resulting merged record, not just submitted fields', async () => {
  const original = await readFile(dataFile, 'utf8');
  try {
    const corrupted = JSON.parse(original);
    corrupted[0].translation = '';
    const fixtureText = JSON.stringify(corrupted, null, 2);
    await writeFile(dataFile, fixtureText);
    assert.equal((await request('PATCH', endpoint(corrupted[0].id), { learned: true })).status, 400);
    assert.equal(await readFile(dataFile, 'utf8'), fixtureText);
  } finally {
    await writeFile(dataFile, original);
  }
});

test('filter, partial case-insensitive search, sort and pagination work together', async () => {
  const all = await storedCards();
  for (const field of ['word', 'difficulty']) {
    for (const order of ['asc', 'desc']) {
      const expected = all.filter(c => c.language.toLowerCase() === 'english' &&
        [c.word, c.translation].some(v => v.toLowerCase().includes('re')))
        .sort((a, b) => (order === 'asc' ? 1 : -1) *
          (typeof a[field] === 'number' ? a[field] - b[field] : a[field].localeCompare(b[field])));
      const found = await request('GET', '/api/cards?language=eNgLiSh&search=RE&sort=' + field + '&order=' + order + '&page=2&limit=1');
      assert.equal(found.status, 200);
      assert.deepEqual(found.body.data, expected.slice(1, 2));
      assert.deepEqual(found.body.pagination, { page: 2, limit: 1, totalItems: expected.length, totalPages: expected.length });
    }
  }
  const empty = await request('GET', '/api/cards?search=nonexistent-term-987654321');
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body.data, []);
  assert.equal(empty.body.pagination.totalItems, 0);
});

test('invalid query parameters return 400', async () => {
  for (const query of [
    'sort=bad', 'order=bad', 'page=0', 'page=1.5', 'limit=101', 'limit=abc',
    'page=1e3', 'page=9007199254740992', 'search=a&search=b',
    'language=English&language=French', 'limit=1&limit=2', 'unknown=1'
  ]) {
    const result = await request('GET', '/api/cards?' + query);
    assert.equal(result.status, 400, query);
  }
});

test('missing resources and unsupported methods return 404 / 405', async () => {
  for (const [method, body] of [['GET'], ['PUT', sample()], ['PATCH', { learned: true }], ['DELETE']]) {
    assert.equal((await request(method, endpoint(99999999), body)).status, 404);
  }
  assert.equal((await request('GET', '/api/nonexistent')).status, 404);
  const unsupported = await request('PUT', '/api/cards', sample());
  assert.equal(unsupported.status, 405);
  assert.ok(unsupported.headers.get('allow').includes('POST'));
  assert.equal((await request('POST', endpoint(1), sample())).status, 405);
});

test('duplicate word, translation and language return 409 on POST, PUT and PATCH', async () => {
  const records = await storedCards();
  const target = records[0];
  const existing = records[1];
  const before = await readFile(dataFile, 'utf8');
  const duplicate = { ...sample(), word: target.word.toUpperCase(), translation: target.translation, language: target.language };
  assert.equal((await request('POST', '/api/cards', duplicate)).status, 409);
  assert.equal((await request('PUT', endpoint(existing.id), duplicate)).status, 409);
  assert.equal((await request('PATCH', endpoint(existing.id), { word: target.word, translation: target.translation, language: target.language })).status, 409);
  assert.equal(await readFile(dataFile, 'utf8'), before);
});

test('malformed JSON returns 400 with requestId; server stays available', async () => {
  const malformed = await request('POST', '/api/cards', '{"word":');
  assert.equal(malformed.status, 400);
  assert.equal(typeof malformed.body.requestId, 'string');
  assert.equal((await request()).status, 200);
});

test('invalid stored JSON returns 500, unexpected details are logged, and recovery works', async () => {
  const original = await readFile(dataFile, 'utf8');
  const logged = [];
  const previous = console.error;
  console.error = (...args) => { logged.push(args); previous(...args); };
  try {
    await writeFile(dataFile, '{broken JSON');
    const result = await request();
    assert.equal(result.status, 500);
    assert.equal(result.body.error, 'Internal Server Error');
    assert.equal(typeof result.body.requestId, 'string');
    assert.ok(logged.length > 0);
  } finally {
    console.error = previous;
    await writeFile(dataFile, original);
  }
  assert.equal((await request()).status, 200);
});

test('parallel creates return distinct numeric IDs and persist both records', async () => {
  const before = await readFile(dataFile, 'utf8');
  try {
    const results = await Promise.all([
      request('POST', '/api/cards', sample('Parallel A')),
      request('POST', '/api/cards', sample('Parallel B'))
    ]);
    assert.deepEqual(results.map(r => r.status), [201, 201]);
    assert.notEqual(results[0].body.id, results[1].body.id);
    const cards = await storedCards();
    for (const r of results) assert.ok(cards.some(c => c.id === r.body.id && c.word === r.body.word));
  } finally {
    await writeFile(dataFile, before);
  }
});
