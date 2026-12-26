
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';

async function startServer() {
    const child = spawn(
        process.execPath,
        ['--input-type=module', '-e', `
            import app from './app.js';

            const server = app.listen(0, '127.0.0.1', () => {
                console.log('TEST_PORT:' + server.address().port);
            });
        `],
        {
            env: {
                ...process.env,
                DATABASE_URL: process.env.TEST_DATABASE_URL
            }
        }
    );

    child.stderr.on('data', data => process.stderr.write(data));

    const port = await new Promise((resolve, reject) => {
        let output = '';

        const timer = setTimeout(() => {
            child.kill();
            reject(new Error('Server startup timeout'));
        }, 10000);

        child.stdout.on('data', data => {
            output += data.toString();

            const match = output.match(/TEST_PORT:(\d+)/);

            if (match) {
                clearTimeout(timer);
                resolve(Number(match[1]));
            }
        });

        child.once('error', error => {
            clearTimeout(timer);
            reject(error);
        });

        child.once('exit', () => {
            clearTimeout(timer);
            reject(new Error('Server stopped'));
        });
    });

    return {
        child,
        url: `http://127.0.0.1:${port}/api/cards`
    };
}

async function stopServer(server) {
    if (!server) return;

    if (server.child.exitCode !== null ||
        server.child.signalCode !== null) return;

    const stopped = once(server.child, 'exit');
    server.child.kill();
    await stopped;
}

test('Data survives PostgreSQL server application restart', {
    skip: !process.env.TEST_DATABASE_URL
}, async () => {

    let server;
    let cardId;

    const card = {
        word: `Restart-${randomUUID()}`,
        translation: 'Persistence test',
        language: 'English',
        level: 'B1',
        difficulty: 5,
        tags: ['test'],
        learned: false
    };

    async function request(path, method = 'GET', body) {
        return fetch(server.url + path, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined
        });
    }

    try {
        server = await startServer();

        // Create a card
        let res = await request('', 'POST', card);
        assert.equal(res.status, 201);

        cardId = (await res.json()).id;

        // Update learned status
        res = await request(`/${cardId}`, 'PATCH', {
            learned: true
        });

        assert.equal(res.status, 200);

        // Stop and restart the server
        await stopServer(server);
        server = await startServer();

        // Verify that the card still exists
        res = await request(`/${cardId}`);
        assert.equal(res.status, 200);

        const saved = await res.json();

        assert.equal(saved.word, card.word);
        assert.equal(saved.learned, true);

        // Delete the card
        res = await request(`/${cardId}`, 'DELETE');
        assert.equal(res.status, 204);

        // Verify deletion after restart
        await stopServer(server);
        server = await startServer();

        res = await request(`/${cardId}`);
        assert.equal(res.status, 404);

        cardId = null;

    } finally {
        try {
            if (cardId && server &&
                server.child.exitCode === null &&
                server.child.signalCode === null) {
                await request(`/${cardId}`, 'DELETE');
            }
        } finally {
            await stopServer(server);
        }
    }
});
