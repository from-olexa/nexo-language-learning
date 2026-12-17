function stripFences(raw) {
  return raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
}

// Reads the JSON in an AI answer. Models sometimes add a sentence around it, or the answer is cut off at the
// output limit mid-list: then the complete items before the cut are kept instead of failing on the whole answer.
export function parseJSON(raw) {
  const text = stripFences(String(raw || ''));
  try { return JSON.parse(text); } catch { /* try harder below */ }
  const start = text.search(/[[{]/);
  if (start < 0) throw new Error('The AI answer had no data in it. Try again.');
  const body = text.slice(start);
  const close = body[0] === '[' ? ']' : '}';
  try { return JSON.parse(body.slice(0, body.lastIndexOf(close) + 1)); } catch { /* maybe cut off */ }
  // Cut off: keep everything up to the last complete object, then close the open brackets.
  for (let end = body.lastIndexOf('}'); end > 0; end = body.lastIndexOf('}', end - 1)) {
    const part = body.slice(0, end + 1);
    const stack = [];
    let inStr = false, esc = false;
    for (const ch of part) {
      if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true;
      else if (ch === '[' || ch === '{') stack.push(ch === '[' ? ']' : '}');
      else if (ch === ']' || ch === '}') stack.pop();
    }
    if (inStr) continue;
    try { return JSON.parse(part + stack.reverse().join('')); } catch { /* try an earlier cut */ }
  }
  throw new Error('The AI answer was cut off. Try again.');
}

// The browser says only "Failed to fetch" when a request never got an answer (connection dropped,
// no internet, a VPN or blocker in the way). That is often brief, so it is tried once more.
function fetchWithTimeout(url, opts, ms = 45000, retried = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...opts, signal: controller.signal })
    .finally(() => clearTimeout(timer))
    .catch(async err => {
      if (err.name === 'AbortError') throw new Error('AI request timed out');
      if (!retried) { await new Promise(r => setTimeout(r, 1500)); return fetchWithTimeout(url, opts, ms, true); }
      throw new Error(`Could not reach ${new URL(url).hostname}: no answer came back. Check the internet connection, or turn off a VPN or ad blocker for this site, and try again.`);
    });
}

// Reads a provider's JSON reply. An empty or broken body (a dropped connection) becomes a clear error
// that names who sent it, instead of the browser's "Unexpected end of JSON input".
async function readReply(res, who) {
  const text = await res.text();
  if (!text.trim()) { const e = new Error(`${who} sent an empty answer. Try again.`); e.empty = true; throw e; }
  try { return JSON.parse(text); } catch { const e = new Error(`${who} sent a broken answer. Try again.`); e.empty = true; throw e; }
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
  const text = (await readReply(res, 'Claude')).content?.[0]?.text;
  if (!text) throw new Error('Claude returned an empty answer. Try again.');
  return text;
}

// ── Google Gemini ──────────────────────────────────────────────────────────
// Google moves "gemini-flash-latest" to newer models, which can be slow or busy on the free tier, so a
// request that times out or fails on the server side tries the next model. The one that answered is kept per key.
const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite'];
const geminiWorks = new Map(); // api key → model that answered last

async function geminiOnce(apiKey, model, system, user, maxTokens, thinking) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${system}\n\n${user}` }] }],
      // No hidden reasoning: it would use up the output budget and these tasks don't need it.
      generationConfig: { maxOutputTokens: maxTokens, ...(thinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}) },
    }),
  }, maxTokens <= 64 ? 20000 : 45000);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e = new Error(err?.error?.message || `Gemini API error ${res.status}`);
    e.status = res.status;
    throw e;
  }
  const data = await readReply(res, `Gemini (${model})`);
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  if (!text) {
    // Gemini stops on song lyrics it thinks are copyrighted (RECITATION) or on its safety rules.
    const why = data.candidates?.[0]?.finishReason || data.promptFeedback?.blockReason;
    const e = new Error(why === 'RECITATION' ? 'Gemini refused: it treats these lyrics as copyrighted text. Try Groq or Claude in Settings.'
      : why === 'SAFETY' || why === 'PROHIBITED_CONTENT' ? 'Gemini refused this text under its safety rules. Try Groq or Claude in Settings.'
      : `Gemini (${model}) returned an empty answer. Try again.`);
    e.empty = !why || why === 'MAX_TOKENS' || why === 'OTHER';
    throw e;
  }
  return text;
}

async function callGemini(apiKey, system, user, maxTokens = 1024) {
  const first = geminiWorks.get(apiKey);
  const order = first ? [first, ...GEMINI_MODELS.filter(m => m !== first)] : GEMINI_MODELS;
  let lastErr;
  for (const model of order) {
    try {
      let text;
      try { text = await geminiOnce(apiKey, model, system, user, maxTokens, true); }
      catch (e) {
        // A model that can't switch thinking off says so: ask again without that setting.
        if (e.status === 400 && /thinking/i.test(e.message)) text = await geminiOnce(apiKey, model, system, user, maxTokens, false);
        else throw e;
      }
      geminiWorks.set(apiKey, model);
      return text;
    } catch (e) {
      lastErr = e;
      // Worth another model: timeouts, busy or missing models, a model's own quota. A bad key or request is not.
      const retry = e.empty || e.message === 'AI request timed out' || !e.status || e.status === 404 || e.status === 429 || e.status >= 500;
      if (!retry) throw e;
    }
  }
  throw lastErr;
}

// ── Groq ───────────────────────────────────────────────────────────────────
// Groq retires models often, so the model is not fixed: the key's model list is asked once and the
// first available one from this list (good at following JSON instructions) is used.
// Plain models first: reasoning models (gpt-oss, qwen3) spend the output budget on hidden thinking.
const GROQ_PREFERRED = ['llama-3.3-70b-versatile', 'moonshotai/kimi-k2', 'meta-llama/llama-4-maverick', 'meta-llama/llama-4-scout', 'openai/gpt-oss-120b', 'qwen/qwen3-32b', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'];
// Reasoning models: as little thinking as they allow, and extra room so the answer itself still fits.
const groqReasoning = (model) => (/gpt-oss/.test(model) ? { reasoning_effort: 'low', include_reasoning: false }
  : /qwen3/.test(model) ? { reasoning_effort: 'none' } : null);
const NOT_CHAT = /whisper|guard|tts|playai|orpheus|compound|prompt-guard|distil/i;
const groqModel = new Map(); // api key → model id
const groqRefused = new Set(); // model ids a request was refused for (retired or not open to this key)

async function pickGroqModel(apiKey) {
  if (groqModel.has(apiKey)) return groqModel.get(apiKey);
  const res = await fetchWithTimeout('https://api.groq.com/openai/v1/models', { headers: { authorization: `Bearer ${apiKey}` } }, 15000);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Groq API error ${res.status}`);
  }
  const ids = ((await res.json()).data || []).filter(m => m.active !== false).map(m => m.id).filter(id => !NOT_CHAT.test(id) && !groqRefused.has(id));
  const model = GROQ_PREFERRED.map(p => ids.find(id => id === p || id.startsWith(p))).find(Boolean) || ids[0];
  if (!model) throw new Error('Groq has no chat model available for this key.');
  groqModel.set(apiKey, model);
  return model;
}

async function callGroq(apiKey, system, user, maxTokens = 1024, retried = false) {
  const model = await pickGroqModel(apiKey);
  const res = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: groqReasoning(model) ? maxTokens + 4096 : maxTokens,
      ...groqReasoning(model),
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message || `Groq API error ${res.status}`;
    // The chosen model is retired or not open to this key: pick another from the list, once.
    if (!retried && /model/i.test(msg) && /(not exist|decommission|not found|no longer)/i.test(msg)) {
      groqModel.delete(apiKey);
      groqRefused.add(model);
      return callGroq(apiKey, system, user, maxTokens, true);
    }
    throw new Error(msg);
  }
  const text = (await readReply(res, `Groq (${model})`).catch(e => { if (!retried) return null; throw e; }))?.choices?.[0]?.message?.content;
  if (!text) {
    // An empty answer (often a reasoning model that ran out of room): try another model, once.
    if (!retried) { groqModel.delete(apiKey); groqRefused.add(model); return callGroq(apiKey, system, user, maxTokens, true); }
    throw new Error(`Groq (${model}) returned an empty answer. Try again, or switch to Gemini in Settings.`);
  }
  return text;
}

// ── Router ─────────────────────────────────────────────────────────────────
function callAI(provider, apiKey, system, user, maxTokens = 1024) {
  if (provider === 'anthropic') return callAnthropic(apiKey, system, user, maxTokens);
  if (provider === 'groq') return callGroq(apiKey, system, user, maxTokens);
  return callGemini(apiKey, system, user, maxTokens);
}

// ── Public API ─────────────────────────────────────────────────────────────
export async function testConnection(provider, apiKey) {
  await callAI(provider, apiKey, 'You are a helpful assistant.', 'Reply with just "ok".', 16);
}

export async function generatePhrases(provider, apiKey, language, word, meaning) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Give 3 short common phrases or collocations in ${language} that use the word "${word}" (${meaning}). Each should be 2-5 words — idiomatic expressions, fixed collocations, or very common short usages. Not full sentences.\nReturn: {"phrases":[{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."}]}`
  );
  return parseJSON(raw).phrases;
}

export async function generateExamples(provider, apiKey, language, word, meaning) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Give 2 natural example sentences in ${language} for the word "${word}" (${meaning}).\nReturn: {"sentences":[{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."}]}`
  );
  return parseJSON(raw).sentences;
}

export async function explainGrammar(provider, apiKey, language, pattern, meaning) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Explain the grammar pattern "${pattern}" (${meaning}) in 3-4 sentences: what it means, when to use it, one common mistake.\nReturn: {"explanation":"..."}`
  );
  return parseJSON(raw).explanation;
}

export async function correctWriting(provider, apiKey, language, text) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Correct this ${language} text: "${text}"\nReturn: {"corrected":"...","corrections":[{"wrong":"...","right":"...","explanation":"..."}]}`
  );
  return parseJSON(raw);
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
    results.push(...parseJSON(raw));
  }
  return results;
}

// Example phrases and sentences for many words at once (Words → "AI examples", Library → "Add with AI examples").
// words: [{ hangul, meaning }]. Returns [{ hangul, phrases: [{hangul, meaning}], sentences: [{hangul, meaning}] }],
// in chunks so one long list doesn't hit the output limit.
export async function generateExamplesBatch(provider, apiKey, language, words, { onChunk } = {}) {
  const CHUNK = 8;
  const results = [];
  for (let i = 0; i < words.length; i += CHUNK) {
    const chunk = words.slice(i, i + CHUNK).map(w => ({ word: w.hangul, meaning: w.meaning }));
    const raw = await callAI(
      provider, apiKey,
      `You are a ${language} language teacher writing flashcards for a beginner. Return JSON only, no markdown fences, no explanation.`,
      `For each word give 1 short common phrase or collocation (2-4 words) and 2 short natural example sentences that use the word.
Keep them simple: everyday situations, very common vocabulary, the polite style a beginner textbook uses. Each with an English meaning.
Words: ${JSON.stringify(chunk)}
Return a JSON array in the same order: [{"word":"...","phrases":[{"hangul":"...","meaning":"..."}],"sentences":[{"hangul":"...","meaning":"..."},{"hangul":"...","meaning":"..."}]}]`,
      3000
    );
    const list = parseJSON(raw);
    chunk.forEach((w, k) => {
      const r = list.find(x => x.word === w.word) || list[k] || {};
      results.push({ hangul: w.word, phrases: r.phrases || [], sentences: r.sentences || [] });
    });
    onChunk?.(Math.min(i + CHUNK, words.length), words.length);
  }
  return results;
}

// exclude: base forms already taken from this song, so asking again brings the next words instead of the same ones.
export async function extractVocabFromLyrics(provider, apiKey, language, lyricsText, exclude = []) {
  const skip = exclude.length ? `\nThe learner already has these words from this song; do not return them or other forms of them: ${exclude.join(', ')}.` : '';
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} language teacher. Return JSON only, no markdown fences.`,
    `Extract the most useful vocabulary (at most 50 words) from these ${language} lyrics for a language learner. Return base forms only, deduplicated. Skip trivial particles and basic conjugation endings. For each word return hangul (base form), meaning (English), part_of_speech (noun/verb/adjective/adverb/particle/expression/other), formality (formal/informal/neutral).${skip}
Lyrics:\n${lyricsText}
Return: [{"hangul":"...","meaning":"...","part_of_speech":"...","formality":"..."}]`,
    6144
  );
  return parseJSON(raw);
}

// A full teacher's breakdown of one lyric line ("Explain this line" in Songs).
// context: the lines around it, so the model reads the line inside the song, not on its own.
export async function explainLyricLine(provider, apiKey, language, line, { title = '', artist = '', before = [], after = [], english = '' } = {}) {
  const raw = await callAI(
    provider, apiKey,
    `You are a friendly ${language} tutor explaining song lyrics to an adult beginner (about the second half of a first-year course). You are precise: you never invent grammar, and you point out what is special about song language (dropped particles, casual or poetic endings, contractions, slang).
HOW YOU WRITE — this matters most:
- Explain like you are talking to a friend who is not a linguist. Plain everyday English.
- Short sentences, about 15 words at most. One idea per sentence.
- No linguistics terms: never write words like attributive, adnominal, conjugated, modifier, nominalization, connective, declarative, honorific suffix, morpheme. Say what the thing DOES instead ("turns the verb into a describing word: 'the pain that …'").
- No Korean grammar terms in brackets (no "(관형사형)", "(부사)", "(연결어미)").
- Show, don't lecture: a tiny before → after chain teaches more than a paragraph.
Return JSON only, no markdown fences.`,
    `Song: ${title || 'unknown'}${artist ? ` by ${artist}` : ''}.
Lines before: ${JSON.stringify(before)}
THE LINE TO EXPLAIN: ${JSON.stringify(line)}
Lines after: ${JSON.stringify(after)}${english ? `\nThe learner's translation of this line (may be imperfect): ${JSON.stringify(english)}` : ''}

Break the line down completely:
1. translation: natural English for this line, read in the context of the song.
2. literal: a word-by-word literal gloss that shows the ${language} word order.
3. words: EVERY word of the line, in order, none skipped (particles attached to a word stay with it). For each: text (exactly as written in the line), base (dictionary form), meaning (English, the sense used here), pos (noun/verb/adjective/adverb/particle/pronoun/expression/other), note (a few plain words on what the ending or particle on it adds, e.g. "-를: marks what she misses"; empty if nothing to say).
4. grammar: every grammar pattern and ending used in the line, in textbook notation only (for example "-고 싶다", "-(으)면", "-아/어 버리다", "N에서", "-네요"; plain words like 또 are words, not grammar — leave them out). For each:
   - pattern;
   - inLine: the exact fragment from the line, copied character for character;
   - mark: the part of inLine that carries the pattern, copied exactly from inLine, whole syllables (e.g. "린" in "속아버린" for -ㄴ, "고 싶어" in "가고 싶어" for -고 싶다, "에서" in "학교에서" for N에서);
   - meaning: 2-6 plain English words, the feel of it (e.g. "the … that happened", "end up …, sadly");
   - what: ONE short sentence, what it adds to the meaning, in plain words;
   - how: the build-up as a chain with arrows, each step with a short English gloss, e.g. "속다 (be fooled) → 속아 버리다 (end up fooled) → 속아버린 (that ended up fooled)";
   - why: ONE short sentence, why the singer uses it here (feeling, rhythm, who is talking);
   - example: one new very simple sentence using the pattern, with English, and mark = the part of the example that carries the pattern, copied exactly from it.
5. pronunciation: spoken (the whole line written as it actually sounds, in Hangul inside brackets, with all sound changes applied, e.g. "[가치 가요]"), romanization (Revised Romanization of the spoken form), rules (each sound change in the line: where = the written fragment, sounds = how it sounds in brackets, rule = a plain name and what happens in one short sentence, e.g. "Linking: the final ㄱ moves to the next syllable", "Nasal sound: ㄱ before ㄴ sounds like ㅇ"). Empty rules array if the line has none.
6. notes: 1-4 short plain points about what makes this line special: who is talking to whom and how casual it is, dropped words, song-only or casual forms and their normal form, idioms, slang, wordplay, culture. One sentence each. Do not repeat what is already said above.

Return: {"translation":"...","literal":"...","words":[{"text":"...","base":"...","meaning":"...","pos":"...","note":"..."}],"grammar":[{"pattern":"...","inLine":"...","mark":"...","meaning":"...","what":"...","how":"...","why":"...","example":{"ko":"...","en":"...","mark":"..."}}],"pronunciation":{"spoken":"...","romanization":"...","rules":[{"where":"...","sounds":"...","rule":"..."}]},"notes":["..."]}`,
    4096
  );
  const r = parseJSON(raw);
  return {
    translation: r.translation || '', literal: r.literal || '',
    words: Array.isArray(r.words) ? r.words : [], grammar: Array.isArray(r.grammar) ? r.grammar : [],
    pronunciation: r.pronunciation || {}, notes: Array.isArray(r.notes) ? r.notes : [],
  };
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
    const parsed = parseJSON(raw);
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
    const parsed = parseJSON(raw);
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
An item may be a short dialogue with speaker labels "여:" (woman) and "남:" (man): translate every line and write the labels as "W:" and "M:".
Items: ${JSON.stringify(sentences)}
Return: ["...", "..."]`,
    4096
  );
  const parsed = parseJSON(raw);
  return sentences.map((_, i) => (typeof parsed[i] === 'string' ? parsed[i] : ''));
}

// One unit's part of the AI book test (Library → "Book test"): new exercises, not the book's own, on the unit's
// words and grammar, written in the Library's exercise format so the same checker marks them.
// unit: { number, title, titleEn, words: [{ko, en}], grammar: [{pattern, meaning}] }; earlier: patterns from earlier units.
export async function writeBookTestPart(provider, apiKey, language, bookTitle, unit, earlier = []) {
  const raw = await callAI(
    provider, apiKey,
    `You are a ${language} teacher writing a review test for adult learners who finished the textbook "${bookTitle}". You write fresh exercises (never copied from the book), natural everyday sentences, the polite 해요/합니다 style the book teaches, and only vocabulary and grammar the learner has met: this unit's lists, earlier units' grammar, and very common basic words. Every blank must have one clearly right answer. Return JSON only, no markdown fences.`,
    `Unit ${unit.number}: ${unit.title} (${unit.titleEn}).
Words of this unit: ${JSON.stringify(unit.words)}
Grammar of this unit: ${JSON.stringify(unit.grammar)}
Grammar from earlier units (may be used, not tested): ${JSON.stringify(earlier)}

Write exactly 3 exercises:
1. section "Vocabulary": 6 items. Each item is one Korean sentence with a pick-one blank for a word of this unit: {{option1|option2|option3|option4=correct}} (4 options from this unit's words, same part of speech, exactly one fits).
2. section "Grammar": 6 items that practise this unit's grammar, at least one item per pattern. Each item is a Korean sentence with a typed blank [[answer|other accepted answer]] for the conjugated form, followed by the dictionary form in parentheses as a hint, e.g. "어제 친구를 [[만났어요]] (만나다)". Inside an answer, "(x)" marks an optional part: [[친구(를) 만나요]]. List every natural correct answer.
3. section "Use it": 4 multiple-choice questions. Each is a short situation or mini dialogue (A: ... B: ___) with 4 options; exactly one is correct and natural. Test the meaning and use of this unit's grammar and words, not spelling tricks.

Rules: blanks only in the syntax above; never put a blank inside the hint; do not number items; Korean text in Hangul; titleEn is the instruction in English.
Return: {"exercises":[
 {"section":"Vocabulary","title":"알맞은 단어를 고르세요.","titleEn":"Choose the right word.","items":[{"text":"..."}]},
 {"section":"Grammar","title":"알맞은 형태로 쓰세요.","titleEn":"Write the right form.","items":[{"text":"..."}]},
 {"section":"Use it","title":"알맞은 것을 고르세요.","titleEn":"Choose the right answer.","choices":[{"q":"...","options":["...","...","...","..."],"answer":0}]}
]}`,
    4096
  );
  const parsed = parseJSON(raw);
  return Array.isArray(parsed?.exercises) ? parsed.exercises : [];
}
