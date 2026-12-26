
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';

test('PostgreSQL CRUD and API validation', {
    skip: !process.env.TEST_DATABASE_URL
}, async () => {

    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

    const { default: app } = await import('../app.js');
    const { pool } = await import('../config/db.js');

    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const base = `http://127.0.0.1:${server.address().port}/api/cards`;

    let cardId;

    const card = {
        word: `Test-${randomUUID()}`,
        translation: 'Test translation',
        language: 'English',
        level: 'B1',
        difficulty: 5,
        tags: ['test'],
        learned: false
    };

    async function request(path, method = 'GET', body) {
        return fetch(base + path, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined
        });
    }

    try {
        // GET all cards
        let res = await request('?limit=100');
        assert.equal(res.status, 200);

        // POST
        res = await request('', 'POST', card);
        assert.equal(res.status, 201);

        const created = await res.json();
        cardId = created.id;
        assert.equal(created.word, card.word);

        // Duplicate card
        res = await request('', 'POST', card);
        assert.equal(res.status, 409);

        // GET by ID
        res = await request(`/${cardId}`);
        assert.equal(res.status, 200);

        // Search and filter
        res = await request(
            `?language=English&search=${encodeURIComponent(card.word)}`
        );
        assert.equal(res.status, 200);

        const result = await res.json();
        assert.ok(result.data.some(c => c.id === cardId));

        // PUT
        res = await request(`/${cardId}`, 'PUT', {
            ...card,
            translation: 'Updated translation'
        });
        assert.equal(res.status, 200);
        assert.equal((await res.json()).translation, 'Updated translation');

        // PATCH
        res = await request(`/${cardId}`, 'PATCH', {
            learned: true
        });
        assert.equal(res.status, 200);
        assert.equal((await res.json()).learned, true);

        // Invalid ID
        res = await request('/abc');
        assert.equal(res.status, 400);

        // Invalid body
        res = await request('', 'POST', {});
        assert.equal(res.status, 400);

        // Invalid language
        res = await request('', 'POST', {
            ...card,
            language: 'Unknown language'
        });
        assert.equal(res.status, 400);

        // DELETE
        res = await request(`/${cardId}`, 'DELETE');
        assert.equal(res.status, 204);

        // Check deleted card
        res = await request(`/${cardId}`);
        assert.equal(res.status, 404);

        cardId = null;

    } finally {
        if (cardId) {
            await request(`/${cardId}`, 'DELETE');
        }

        await new Promise(resolve => server.close(resolve));
        await pool.end();
    }
});
