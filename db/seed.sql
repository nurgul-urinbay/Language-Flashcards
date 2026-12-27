
-- Insert languages
INSERT INTO languages (name) VALUES
('English'),
('Kazakh'),
('Russian'),
('Spanish'),
('French');

-- Insert 20 flashcards
INSERT INTO cards
(word, translation, language_id, level, difficulty, tags, learned, added_at)
SELECT
    data.word,
    data.translation,
    languages.id,
    data.level,
    data.difficulty,
    data.tags,
    data.learned,
    data.added_at::DATE
FROM (VALUES
('Ephemeral', 'Өткінші', 'English', 'C1', 7, ARRAY['adjective','abstract'], FALSE, '2026-12-01'),
('Resilient', 'Төзімді', 'English', 'B2', 4, ARRAY['adjective','character'], TRUE, '2026-12-01'),
('Қанағат', 'Contentment', 'Kazakh', 'B2', 5, ARRAY['noun','values'], TRUE, '2026-12-02'),
('Алғыс', 'Gratitude', 'Kazakh', 'A2', 2, ARRAY['noun','daily'], TRUE, '2026-12-02'),
('Вдохновение', 'Inspiration', 'Russian', 'B1', 3, ARRAY['noun','art'], TRUE, '2026-12-03'),
('Мировоззрение', 'Worldview', 'Russian', 'C1', 8, ARRAY['noun','philosophy'], FALSE, '2026-12-03'),
('Madrugada', 'Таң алды', 'Spanish', 'B1', 5, ARRAY['noun','time'], FALSE, '2026-12-04'),
('Aprovechar', 'Тиімді пайдалану', 'Spanish', 'B2', 6, ARRAY['verb','daily'], TRUE, '2026-12-05'),
('Épanouissement', 'Өркендеу', 'French', 'C1', 8, ARRAY['noun','abstract'], FALSE, '2026-12-13'),
('Bienveillance', 'Ізгі ниет', 'French', 'B2', 6, ARRAY['noun','character'], FALSE, '2026-12-13'),
('Serendipity', 'Счастливая случайность', 'English', 'C1', 6, ARRAY['#noun','#positive'], FALSE, '2026-12-13'),
('Sabiduria', 'Даналық', 'Spanish', 'B2', 5, ARRAY['#noun','#abstract'], FALSE, '2026-12-13'),
('Remarkable', 'Таңғаларлық', 'English', 'B2', 5, ARRAY['adjective','daily'], FALSE, '2026-12-21'),
('Resourceful', 'Тапқыр', 'English', 'B2', 6, ARRAY['adjective','character'], FALSE, '2026-12-21'),
('Ынтымақ', 'Solidarity', 'Kazakh', 'B1', 4, ARRAY['noun','values'], FALSE, '2026-12-21'),
('Благодарность', 'Gratitude', 'Russian', 'B1', 4, ARRAY['noun','emotions'], FALSE, '2026-12-21'),
('Amanecer', 'Рассвет', 'Spanish', 'A2', 3, ARRAY['noun','time'], FALSE, '2026-12-21'),
('Sérénité', 'Тыныштық', 'French', 'B2', 5, ARRAY['noun','emotions'], FALSE, '2026-12-21'),
('Curiosity', 'Қызығушылық', 'English', 'B1', 4, ARRAY['noun','learning'], FALSE, '2026-12-21'),
('Persévérance', 'Табандылық', 'French', 'B2', 6, ARRAY['noun','character'], FALSE, '2026-12-21')
) AS data(word, translation, language, level, difficulty, tags, learned, added_at)
JOIN languages ON languages.name = data.language;
