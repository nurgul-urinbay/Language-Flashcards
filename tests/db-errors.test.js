
import test from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../middleware/errorHandler.js';

function simulateError(code) {
    const req = { requestId: 'test-request' };

    const res = {
        statusCode: null,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };

    const error = new Error('Database error details');
    error.code = code;

    errorHandler(error, req, res, () => {});

    return res;
}

test('Duplicate record returns 409', () => {
    const res = simulateError('23505');
    assert.equal(res.statusCode, 409);
});

test('Foreign key violation returns 400', () => {
    const res = simulateError('23503');
    assert.equal(res.statusCode, 400);
});

test('Unexpected database error returns 500', () => {
    const res = simulateError('ECONNREFUSED');
    assert.equal(res.statusCode, 500);
    assert.equal(
        res.body.message,
        'Something went wrong on the server'
    );
});
