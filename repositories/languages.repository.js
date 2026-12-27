
import pool from '../config/db.js';

export async function getAllLanguages() {
    const result = await pool.query(
        'SELECT id, name FROM languages ORDER BY id'
    );

    return result.rows;
}
