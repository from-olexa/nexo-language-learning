function stripFences(raw) {
  return raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
}

function fetchWithTimeout(url, opts, ms = 45000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...opts, signal: controller.signal })
    .catch(err => { throw err.name === 'AbortError' ? new Error('AI request timed out') : err; })
    .finally(() => clearTimeout(timer));
}

// ── Anthropic ──────────────────────────────────────────────────────────────
async function callAnthropic(apiKey, system, user, maxTokens = 1024) {
  const res = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Anthropic API error ${res.status}`);
  }
  return (await res.json()).content[0].text;
}

// ── Google Gemini ──────────────────────────────────────────────────────────
async function callGemini(apiKey, system, user, maxTokens = 1024) {
  // "gemini-flash-latest" always points at Google's current Flash model (the 1.5 models were retired).
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${system}\n\n${user}` }] }],
      // No hidden reasoning: it would use up the output budget and these tasks don't need it.
      generationConfig: { maxOutputTokens: maxTokens, thinkingConfig: { thinkingBudget: 0 } },
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Gemini API error ${res.status}`);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  if (!text) throw new Error('Gemini returned an empty answer. Try again.');
  return text;
}

// ── Groq ───────────────────────────────────────────────────────────────────
async function callGroq(apiKey, system, user, maxTokens = 1024) {
  const res = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Groq API error ${res.status}`);
  }
  return (await res.json()).choices[0].message.content;
}

// ── Router ─────────────────────────────────────────────────────────────────
function callAI(provider, apiKey, system, user, maxTokens = 1024) {
  if (provider === 'anthropic') return callAnthropic(apiKey, system, user, maxTokens);
  if (provider === 'groq') return callGroq(apiKey, system, user, maxTokens);
  return callGemini(apiKey, system, user, maxTokens);
}

// ── Public API ─────────────────────────────────────────────────────────────
export async function testConnection(provider, apiKey) {
  await callAI(provider, apiKey, 'You are a helpful assistant.', 'Reply with just "ok".');
}

export async function generatePhrases(provider, apiKey, language, word, meaning) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Give 3 short common phrases or collocations in ${language} that use the word "${word}" (${meaning}). Each should be 2-5 words — idiomatic expressions, fixed collocations, or very common short usages. Not full sentences.\nReturn: {"phrases":[{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."}]}`
  );
  return JSON.parse(stripFences(raw)).phrases;
}

export async function generateExamples(provider, apiKey, language, word, meaning) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Give 2 natural example sentences in ${language} for the word "${word}" (${meaning}).\nReturn: {"sentences":[{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."}]}`
  );
  return JSON.parse(stripFences(raw)).sentences;
}

export async function explainGrammar(provider, apiKey, language, pattern, meaning) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Explain the grammar pattern "${pattern}" (${meaning}) in 3-4 sentences: what it means, when to use it, one common mistake.\nReturn: {"explanation":"..."}`
  );
  return JSON.parse(stripFences(raw)).explanation;
}

export async function correctWriting(provider, apiKey, language, text) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Correct this ${language} text: "${text}"\nReturn: {"corrected":"...","corrections":[{"wrong":"...","right":"...","explanation":"..."}]}`
  );
  return JSON.parse(stripFences(raw));
}

export async function enrichWords(provider, apiKey, language, words) {
  const CHUNK = 10;
  const results = [];
  for (let i = 0; i < words.length; i += CHUNK) {
    const chunk = words.slice(i, i + CHUNK);
    const raw = await callAI(
      provider, apiKey,
      `You are a ${language} language teacher. Return JSON only, no markdown fences, no explanation.`,
      `For each word, provide: hangul (exactly as given), meaning (English), part_of_speech (noun/verb/adjective/adverb/particle/expression/other), formality (formal/informal/neutral), sentences (2 natural examples, each with hangul and meaning).
Words: ${JSON.stringify(chunk)}
Return a JSON array: [{"hangul":"...","meaning":"...","part_of_speech":"...","formality":"...","sentences":[{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."}]}]`,
      2048
    );
    results.push(...JSON.parse(stripFences(raw)));
  }
  return results;
}

export async function extractVocabFromLyrics(provider, apiKey, language, lyricsText) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Extract useful vocabulary from these ${language} lyrics for a language learner. Return base forms only, deduplicated. Skip trivial particles and basic conjugation endings. For each word return hangul (base form), meaning (English), part_of_speech (noun/verb/adjective/adverb/particle/expression/other), formality (formal/informal/neutral).
Lyrics:\n${lyricsText}
Return: [{"hangul":"...","meaning":"...","part_of_speech":"...","formality":"..."}]`,
    2048
  );
  return JSON.parse(stripFences(raw));
}

// Natural English for each lyric line, in order. Lines go in chunks with the whole song as context,
// so a line is translated as part of the song, not on its own.
export async function translateLyrics(provider, apiKey, language, lines, { title = '', artist = '' } = {}) {
  const CHUNK = 20;
  const out = [];
  for (let i = 0; i < lines.length; i += CHUNK) {
    const chunk = lines.slice(i, i + CHUNK);
    const raw = await callAI(
      provider, apiKey,
      `You translate ${language} song lyrics for a language learner. Return JSON only, no markdown fences.`,
      `Song: ${title}${artist ? ` by ${artist}` : ''}.
Translate each line into natural English that stays close to the original meaning, one translation per line, same order, same count (${chunk.length}).
Lines: ${JSON.stringify(chunk)}
Return: ["...", "..."]`,
      4096
    );
    const parsed = JSON.parse(stripFences(raw));
    out.push(...chunk.map((_, j) => (typeof parsed[j] === 'string' ? parsed[j] : '')));
  }
  return out;
}

// Checks a translation put together from a lyrics site: each Korean line against the English under it.
// Returns only the lines that need attention: [{ index, problem, fix }] (index into `pairs`).
// A pasted translation can drift by a line, or give a line half of its neighbour's translation; the model
// sees the lines around each one, so it can tell which translation belongs where.
export async function checkLyricTranslations(provider, apiKey, language, pairs, { title = '', artist = '' } = {}) {
  const CHUNK = 30;
  const out = [];
  for (let i = 0; i < pairs.length; i += CHUNK) {
    const chunk = pairs.slice(i, i + CHUNK).map(([ko, en], k) => ({ n: k, line: ko, translation: en || '' }));
    const raw = await callAI(
      provider, apiKey,
      `You check English translations of ${language} song lyrics for a language learner. Return JSON only, no markdown fences.`,
      `Song: ${title}${artist ? ` by ${artist}` : ''}.
Each item is a lyric line and the English translation shown under it. The translations were copied from a lyrics site and lined up automatically, so some may belong to a neighbouring line, cover only part of the line, include another line's words, or be empty.
For every item whose translation does not match its own line, give a short reason and a correct natural translation of that line only. Ignore small differences in wording or style. English words that are already in the line stay as they are.
Items: ${JSON.stringify(chunk)}
Return: [{"n": 0, "problem": "...", "fix": "..."}] (an empty list when every translation is right)`,
      4096
    );
    const parsed = JSON.parse(stripFences(raw));
    for (const f of Array.isArray(parsed) ? parsed : []) {
      if (Number.isInteger(f?.n) && f.n >= 0 && f.n < chunk.length && typeof f.fix === 'string' && f.fix.trim()) {
        out.push({ index: i + f.n, problem: String(f.problem || ''), fix: f.fix.trim() });
      }
    }
  }
  return out;
}

// Natural English for textbook sentences (exercise items with their answers filled in), same order and count.
export async function translateSentences(provider, apiKey, language, sentences) {
  const raw = await callAI(
    provider, apiKey,
    `You translate ${language} textbook sentences for a beginner. Return JSON only, no markdown fences.`,
    `Translate each item into natural English, one translation per item, same order, same count (${sentences.length}).
An item may hold two parts separated by " · " (a table row) or "→" (a prompt and its answer): translate each part and keep the separator.
Items: ${JSON.stringify(sentences)}
Return: ["...", "..."]`,
    4096
  );
  const parsed = JSON.parse(stripFences(raw));
  return sentences.map((_, i) => (typeof parsed[i] === 'string' ? parsed[i] : ''));
}
