
import { pool } from '../config/db.js';

const CARD_FIELDS = `
    c.id,
    c.word,
    c.translation,
    l.name AS language,
    c.level,
    c.difficulty::float8 AS difficulty,
    c.tags,
    c.learned,
    c.added_at AS "addedAt"
`;

// Find language ID
async function getLanguageId(language) {
    const { rows } = await pool.query(
        'SELECT id FROM languages WHERE LOWER(name) = LOWER($1)',
        [language]
    );

    if (!rows.length) {
        const error = new Error('Selected language does not exist');
        error.status = 400;
        throw error;
    }

    return rows[0].id;
}

// GET all cards with filtering and search
export async function getAll({ language, search } = {}) {
    const { rows } = await pool.query(`
        SELECT ${CARD_FIELDS}
        FROM cards c
        JOIN languages l ON c.language_id = l.id
        WHERE ($1::text IS NULL OR LOWER(l.name) = LOWER($1))
        AND (
            $2::text IS NULL
            OR STRPOS(LOWER(c.word), LOWER($2)) > 0
            OR STRPOS(LOWER(c.translation), LOWER($2)) > 0
        )
    `, [language || null, search || null]);

    return rows;
}

// GET card by ID
export async function getById(id) {
    const { rows } = await pool.query(`
        SELECT ${CARD_FIELDS}
        FROM cards c
        JOIN languages l ON c.language_id = l.id
        WHERE c.id = $1
    `, [id]);

    return rows[0] ?? null;
}

// CREATE card
export async function create(data) {
    const languageId = await getLanguageId(data.language);

    const { rows } = await pool.query(`
        WITH inserted AS (
            INSERT INTO cards (
                word, translation, language_id,
                level, difficulty, tags, learned, added_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
            RETURNING *
        )
        SELECT ${CARD_FIELDS}
        FROM inserted c
        JOIN languages l ON c.language_id = l.id
    `, [
        data.word,
        data.translation,
        languageId,
        data.level,
        data.difficulty,
        data.tags || [],
        data.learned ?? false
    ]);

    return rows[0];
}

// UPDATE card (PUT and PATCH)
export async function update(id, data, replace) {
    const current = await getById(id);

    if (!current) return null;

    const updated = replace
        ? { ...data, tags: data.tags || [], learned: data.learned ?? false }
        : { ...current, ...data };

    const languageId = await getLanguageId(updated.language);

    const { rows } = await pool.query(`
        WITH modified AS (
            UPDATE cards
            SET word = $1,
                translation = $2,
                language_id = $3,
                level = $4,
                difficulty = $5,
                tags = $6,
                learned = $7
            WHERE id = $8
            RETURNING *
        )
        SELECT ${CARD_FIELDS}
        FROM modified c
        JOIN languages l ON c.language_id = l.id
    `, [
        updated.word,
        updated.translation,
        languageId,
        updated.level,
        updated.difficulty,
        updated.tags,
        updated.learned,
        id
    ]);

    return rows[0] ?? null;
}

// DELETE card
export async function deleteCard(id) {
    const result = await pool.query(
        'DELETE FROM cards WHERE id = $1',
        [id]
    );

    return result.rowCount > 0;
}
