export async function lookupWord(query) {
  const cleanQuery = query?.trim();

  if (!cleanQuery) {
    const err = new Error('Query parameter is required');
    err.status = 400;
    throw err;
  }

  const baseUrl = process.env.EXTERNAL_API_URL;
  if (!baseUrl) {
    const err = new Error('External API URL is not configured');
    err.status = 502;
    throw err;
  }

  let response;
  try {
    response = await fetch(`${baseUrl}/${encodeURIComponent(cleanQuery)}`);
  } catch (error) {
    console.error('External API network error:', error.message);
    const err = new Error('External dictionary service is unavailable');
    err.status = 502;
    throw err;
  }

  if (response.status === 404) {
    const err = new Error(`No dictionary entry found for "${cleanQuery}"`);
    err.status = 404;
    throw err;
  }

  if (!response.ok) {
    const err = new Error('External dictionary service returned an error');
    err.status = 502;
    throw err;
  }

  const data = await response.json();
  const entry = Array.isArray(data) ? data[0] : null;
  const meaning = entry?.meanings?.[0];
  const definitionObj = meaning?.definitions?.[0];

  if (!entry || !definitionObj) {
    const err = new Error(`No definition found for "${cleanQuery}"`);
    err.status = 404;
    throw err;
  }

  return {
    word: entry.word,
    phonetic: entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || '',
    partOfSpeech: meaning.partOfSpeech || '',
    definition: definitionObj.definition || '',
    example: definitionObj.example || null
  };
}