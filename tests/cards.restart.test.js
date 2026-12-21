import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { once } from 'node:events';

const root = fileURLToPath(new URL('..', import.meta.url));

test('data survives a full server process restart', async () => {
  const fixture = await mkdtemp(path.join(root, '.cards-restart-test-'));
  let child;
  async function stop() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }
  async function start() {
    child = spawn(process.execPath, ['--input-type=module', '-e',
      "import app from './app.js'; const server = app.listen(0, '127.0.0.1', () => console.log('PORT:' + server.address().port));"
    ], { cwd: fixture, stdio: ['ignore', 'pipe', 'pipe'] });
    return new Promise((resolve, reject) => {
      let output = '';
      const timer = setTimeout(() => reject(new Error('Server startup timed out')), 10000);
      child.stdout.on('data', data => {
        output += data;
        const match = output.match(/PORT:(\d+)/);
        if (match) {
          clearTimeout(timer);
          resolve('http://127.0.0.1:' + match[1]);
        }
      });
      child.stderr.on('data', data => process.stderr.write(data));
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited: ' + code)); });
    });
  }
  async function request(base, method, suffix = '', body) {
    return fetch(base + '/api/cards' + suffix, {
      method,
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
    });
  }
  try {
    for (const entry of ['app.js', 'controllers', 'data', 'middleware', 'repositories', 'routes', 'services', 'public']) {
      await cp(path.join(root, entry), path.join(fixture, entry), { recursive: true });
    }
    let base = await start();
    const initialPID = child.pid;
    const response = await request(base, 'POST', '', {
      word: 'Persistence test card', translation: 'Проверка сохранения',
      language: 'English', level: 'A2', difficulty: 3
    });
    assert.equal(response.status, 201);
    const created = await response.json();
    const changed = await request(base, 'PATCH', '/' + created.id, { learned: true });
    assert.equal(changed.status, 200);
    const updated = await changed.json();

    await stop();
    base = await start();
    assert.notEqual(child.pid, initialPID);
    const restored = await request(base, 'GET', '/' + created.id);
    assert.equal(restored.status, 200);
    assert.deepEqual(await restored.json(), updated);

    const deletion = await request(base, 'DELETE', '/' + created.id);
    assert.equal(deletion.status, 204);
    assert.equal(await deletion.text(), '');
    await stop();
    base = await start();
    assert.equal((await request(base, 'GET', '/' + created.id)).status, 404);
    const stored = JSON.parse(await readFile(path.join(fixture, 'data', 'cards.json'), 'utf8'));
    assert.ok(!stored.some(card => card.id === created.id));
  } finally {
    await stop();
    await rm(fixture, { recursive: true, force: true });
  }
});
