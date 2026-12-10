// Lines up a pasted translation of a whole song with the song's lines.
// A translation copied from a lyrics site covers every line, English ones included, and rarely matches the
// song line for line: it adds ad-libs ("Woah"), words English lines a little differently, merges two short
// lines into one ("I still want more, chasing a bigger dream" for 더 많은 걸 원해 + 더 높은 dream) or splits
// one in two. So instead of counting lines we align the two lists like a diff:
//   - the song's English lines anchor the alignment wherever the paste repeats them;
//   - English words inside Korean lines ("speed", "dream") show which translation belongs to which line;
//   - one pasted line may cover two Korean lines (split at a comma), or two pasted lines one Korean line.

const STOP = new Set('a an the i im you we he she it its they me my your our to of in on at and or but so is am are was be do dont not no oh yeah yeh ooh uh la na hey'.split(' '));
const allWords = (s) => (s.toLowerCase().match(/[a-z0-9']+/g) || []).map(w => w.replace(/'/g, ''));
// Meaningful words of an English line; a line made only of small words ("Oh oh oh") keeps them.
const words = (s) => { const all = allWords(s), kept = all.filter(w => !STOP.has(w)); return new Set(kept.length ? kept : all); };
const share = (a, b) => { if (!a.size) return 0; let c = 0; for (const w of a) if (b.has(w)) c++; return c / a.size; };

// How alike two English lines are, 0..1.
export function similarity(a, b) {
  const wa = words(a), wb = words(b);
  return wa.size && wb.size ? Math.max(share(wa, wb), share(wb, wa)) : 0;
}

// English words that a Korean line keeps ("멈춤 없이 올려 내 speed" → speed): its translation says them too.
const hints = (text) => new Set(allWords(text).filter(w => !STOP.has(w) && w.length > 1));
const hintScore = (h, t) => (h.size ? share(h, words(t)) : 0);

// Splits a merged translation in two at the clause break that best fits the two lines' hints.
function splitFor(text, h1, h2) {
  const cuts = [...text.matchAll(/[,;:–—]\s+|\s+[-–—]\s+/g)];
  let best = null;
  for (const c of cuts) {
    const a = text.slice(0, c.index).trim(), b = text.slice(c.index + c[0].length).trim();
    if (!a || !b) continue;
    const balance = 1 - Math.abs(a.length - b.length) / text.length; // without hints, prefer the middle
    const fit = hintScore(h1, a) + hintScore(h2, b) - hintScore(h2, a) - hintScore(h1, b);
    const s = fit * 2 + balance * 0.3;
    if (!best || s > best.s) best = { a, b, s, fit };
  }
  return best;
}

// The second pasted line goes on from the first: it starts in lowercase or with "and", or the first ends in a comma.
const continues = (a, b) => /[,–—-]$/.test(a.trim()) || /^[a-z]/.test(b.trim()) || /^(?:and|but|or|so|that|'?cause)\b/i.test(b.trim());

// A pasted line that starts with an English song line and goes on: the rest translates the next Korean line.
function leadFor(text, english) {
  let best = null;
  for (const c of text.matchAll(/[,;:–—]\s+|\s+[-–—]\s+/g)) {
    const a = text.slice(0, c.index), rest = text.slice(c.index + c[0].length).trim();
    const sim = Math.min(share(words(english), words(a)), share(words(a), words(english)));
    if (rest && sim >= 0.75 && (!best || sim > best.sim || (sim === best.sim && a.length > best.len))) best = { sim, rest, len: a.length };
  }
  return best;
}

const LIKE = 0.6; // from here on, a pasted line counts as a copy of an English song line

// Backing vocals in brackets ("(Woah)", "(Run it everywhere)") say nothing about which line this is.
const core = (s) => s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() || s;
// A Korean line with English words gets a translation that says them; one that says none is likely another line's.
const misses = (h, t) => (h.size && !hintScore(h, t) ? 1 : 0);
const MISS = 1.6;

// song: [{ text, korean: bool }] (sections removed); pasted: string[].
// Returns the translation for each song line ('' when none; English lines always get '').
export function alignTranslation(song, pasted) {
  const n = song.length, m = pasted.length;
  // A pasted line that repeats one of the song's English lines is not a translation of a Korean line.
  const englishWords = song.filter(s => !s.korean).map(s => words(core(s.text)));
  const text = pasted.map(core);
  const echo = text.map(p => { const w = words(p); return englishWords.some(e => share(w, e) >= LIKE); });
  const h = song.map(s => (s.korean ? hints(core(s.text)) : new Set()));

  const pair = (i, j) => {
    if (!song[i].korean) { const sim = similarity(core(song[i].text), text[j]); return sim >= LIKE ? 1 + 2 * sim : -2; }
    if (echo[j]) return -3;
    return 1 + 1.5 * hintScore(h[i], text[j]) - MISS * misses(h[i], text[j]);
  };
  const SKIP_KOREAN = -1;    // a Korean line left without a translation
  const SKIP_ENGLISH = -0.2; // the paste left out an English line: common, it needs no translation
  const SKIP_PASTED = -0.6;  // an extra pasted line (ad-lib, repeated "Woah")

  // score[i][j]: best alignment of song[i..] with pasted[j..]; how[i][j]: the move taken there.
  // Moves: 1 pair, 2 skip song line, 3 skip pasted line, 4 two Korean lines ← one pasted, 5 one Korean line ← two pasted,
// 6 an English line + the Korean line after it ← one pasted ("If you feel it, hands up, reaching for the sky above").
  const score = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const how = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  const splits = new Map(), leads = new Map();
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (i === n && j === m) continue;
      let best = -Infinity, mv = 0;
      const take = (v, k) => { if (v > best) { best = v; mv = k; } };
      if (i < n && j < m) take(pair(i, j) + score[i + 1][j + 1], 1);
      if (i < n) take((song[i].korean ? SKIP_KOREAN : SKIP_ENGLISH) + score[i + 1][j], 2);
      if (j < m) take(SKIP_PASTED + score[i][j + 1], 3);
      if (i + 1 < n && j < m && song[i].korean && song[i + 1].korean && !echo[j]) {
        const sp = splitFor(text[j], h[i], h[i + 1]);
        if (sp) {
          splits.set(i * (m + 1) + j, sp);
          take(1.4 + Math.max(0, sp.fit) - MISS * (misses(h[i], sp.a) + misses(h[i + 1], sp.b)) + score[i + 2][j + 1], 4);
        }
      }
      if (j + 1 < m && i < n && song[i].korean && !echo[j] && !echo[j + 1]) {
        const joined = text[j] + ' ' + text[j + 1];
        take(0.6 + 1.5 * hintScore(h[i], joined) - MISS * misses(h[i], joined) + (continues(text[j], text[j + 1]) ? 0.8 : -0.3) + score[i + 1][j + 2], 5);
      }
      if (i + 1 < n && j < m && !song[i].korean && song[i + 1].korean) {
        const lead = leadFor(text[j], core(song[i].text));
        if (lead) {
          leads.set(i * (m + 1) + j, lead.rest);
          take(1 + 2 * lead.sim + 1 + 1.5 * hintScore(h[i + 1], lead.rest) - MISS * misses(h[i + 1], lead.rest) + score[i + 2][j + 1], 6);
        }
      }
      score[i][j] = best; how[i][j] = mv;
    }
  }
  const out = new Array(n).fill('');
  // The bracketed backing vocals stay only where the Korean line has them too.
  const keep = (i, j) => (/[()]/.test(song[i].text) ? pasted[j] : text[j]);
  for (let i = 0, j = 0; i < n || j < m;) {
    const mv = how[i][j];
    if (mv === 1) { if (song[i].korean) out[i] = keep(i, j); i++; j++; }
    else if (mv === 2) i++;
    else if (mv === 3) j++;
    else if (mv === 4) { const sp = splits.get(i * (m + 1) + j); out[i] = sp.a; out[i + 1] = sp.b; i += 2; j++; }
    else if (mv === 6) { out[i + 1] = leads.get(i * (m + 1) + j); i += 2; j++; }
    else { out[i] = keep(i, j) + ' ' + keep(i, j + 1); i++; j += 2; }
  }
  // A repeated Korean line (chorus) that got nothing takes the translation of its twin.
  const key = (t) => core(t).replace(/[^\p{L}\p{N}]+/gu, '');
  const known = new Map();
  song.forEach((s, i) => { if (s.korean && out[i] && !known.has(key(s.text))) known.set(key(s.text), out[i]); });
  song.forEach((s, i) => { if (s.korean && !out[i]) out[i] = known.get(key(s.text)) || ''; });
  return out;
}
