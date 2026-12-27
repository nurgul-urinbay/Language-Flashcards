
-- Drop tables if they already exist (for a clean setup)
DROP TABLE IF EXISTS cards;
DROP TABLE IF EXISTS languages;

-- Second table: languages
CREATE TABLE languages (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- Main table: cards
CREATE TABLE cards (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    word VARCHAR(200) NOT NULL,
    translation VARCHAR(200) NOT NULL,
    language_id INTEGER NOT NULL
        REFERENCES languages(id) ON DELETE RESTRICT,
    level VARCHAR(2) NOT NULL
        CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
    difficulty INTEGER NOT NULL
        CHECK (difficulty BETWEEN 1 AND 10),
    tags TEXT[] NOT NULL DEFAULT '{}',
    learned BOOLEAN NOT NULL DEFAULT FALSE,
    added_at DATE NOT NULL DEFAULT CURRENT_DATE,
    UNIQUE (word, translation, language_id)
);
