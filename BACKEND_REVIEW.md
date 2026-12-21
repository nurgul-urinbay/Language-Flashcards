# Language Flashcards — Individual backend contribution (Tasks 2–5)

## Review results

The five existing backend files were reviewed and preserved byte-for-byte:

- `services/cards.service.js`
- `repositories/cards.repository.js`
- `middleware/validateCard.js`
- `middleware/errorHandler.js`
- `middleware/requestLogger.js`

The frontend and existing API paths, function names, numeric IDs, response shapes, and JSON storage architecture were preserved.

| Requirement | Result |
| --- | --- |
| Dataset: at least 20 realistic flashcards | Passed: 20 records (12 original, 8 added), complete fields, unique positive integer IDs |
| GET /api/cards and GET /api/cards/:id | Passed |
| POST | Passed: 201, server-assigned numeric ID |
| PUT | Passed: 200, full replacement, ID and addedAt preserved |
| PATCH | Passed: 200, partial update, merged record validated before storage is changed |
| DELETE | Passed: 204 with an empty response body |
| Persistence | Passed: create, update and delete persist after a complete server process restart |
| Filtering and case-insensitive partial search | Passed: language filter and word/translation search |
| Sorting and pagination | Passed together: word and difficulty, both ASC and DESC; page and limit |
| Empty search results | Passed: 200, empty data array |
| Invalid query parameters | Passed: 400, including repeated values, unknown fields and invalid numeric forms |
| Invalid request bodies | Passed: 400, without modifying storage |
| Not found and unsupported HTTP methods | Passed: 404 and 405 |
| Business conflict | Passed: 409 on a duplicate POST, PUT or PATCH |
| Malformed request JSON | Passed: 400 with requestId |
| Invalid stored JSON | Passed: 500; unexpected error logged; server remains running and responds when data is restored |
| Concurrent creates | Passed: unique numeric IDs and both records persisted within one server process |

## Implementation changes

- `data/cards.json`: added 8 realistic flashcards with original field structure.
- `middleware/validateCardsQuery.js`: adds strict checks for recognized, single-valued query parameters and positive safe integer page/limit values. The existing service still checks sort, order and the maximum limit.
- `services/cards.operations.js`: extends the existing service with a business rule and serializes JSON file operations within one process to prevent concurrent read-modify-write races. It forwards storage operations to the original service/repository and preserves their interface.
- `routes/cards.routes.js`: attaches the new query validation middleware to GET.
- `controllers/cards.controller.js`: uses the extended service; existing controller functions and response schemas are unchanged.
- `app.js`: installs requestLogger before express.json() so malformed JSON has a request ID and appears in the request log.
- `tests/`: automated integration and independent-process persistence tests. Tests use temporary copies of data and do not change the project dataset.

Decision for the 409 business rule: a duplicate means the same word, translation and language after case-insensitive normalization and whitespace trimming. Different translations or languages are permitted. This policy was selected to demonstrate a meaningful business conflict; the team can adjust it if required.

## Run and demonstrate

Install dependencies if necessary:

```bash
npm install
npm start
```

Run the tests from the project folder:

```bash
node --test tests/*.test.js
```

Verified on Node.js 24.24.0: **13 test groups passed, 0 failed** (multiple requests and assertions per group).

Examples for the teacher:

- `GET /api/cards?limit=100` — 20 initial flashcards.
- `GET /api/cards?language=English&search=re&sort=difficulty&order=desc&page=1&limit=2`
- `GET /api/cards?search=a&search=b` — 400.
- `GET /api/cards/999999` — 404.
- `PUT /api/cards` — 405.
- POST the same valid word, translation and language twice — first 201 (if not already present), second 409.

## Remaining work / coordination

The pre-existing controller's 404 and router's 405 responses, and the original body-validation 400 responses, use their existing individual JSON shapes and do not all contain requestId. They return the correct HTTP status but full centralized, uniform error bodies (including the example validation details array) would require an agreed API-format change. The protected files and legacy response shapes were intentionally not rewritten.

The JSON write queue works within one Node server process; it is not a database or a cross-process locking solution. The existing repository's numeric-ID allocation can reuse a deleted maximum ID. These are not addressed beyond the assignment's single-server scope.

Front-end Task 6 and the final team report are outside this individual contribution. The frontend remains unchanged.
