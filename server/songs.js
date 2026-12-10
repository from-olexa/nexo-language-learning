import { Router } from 'express';

// Song lookup for "Add song": from a YouTube link (or a typed name) to title, artist and lyrics with
// line times. Video titles come from YouTube oEmbed; lyrics from LRCLIB (https://lrclib.net), an open
// database of synced lyrics. Both are called from the server: LRCLIB asks apps to identify themselves.
export const songsRouter = Router();

const UA = 'Nexo/1.0 (https://github.com/from-olexa/nexo-language-learning)';
const HANGUL = /[가-힣]/;

songsRouter.use((req, res, next) => {
  if (!req.session.user) return res.status(401).json({ error: 'not_logged_in' });
  next();
});

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json();
}

// "[MV] IU(아이유) _ Palette(팔레트) (Feat. G-DRAGON)" → { artist: 'IU(아이유)', track: 'Palette(팔레트)' }
export function parseVideoTitle(raw) {
  let t = raw
    .replace(/\[[^\]]*\]|【[^】]*】/g, ' ')
    .replace(/\((?:feat|ft|prod)\.?[^)]*\)/gi, ' ')
    .replace(/\b(?:official\s+)?(?:music\s+video|m\/v|mv|lyric\s+video|lyrics?|audio|visualizer|performance\s+video|live)\b/gi, ' ')
    .replace(/\((?:han|rom|eng)[^)]*\)|color\s+coded[^|]*/gi, ' ')
    .split('|')[0]
    .replace(/\s+/g, ' ').trim();
  // Agency style: ARTIST (한글) 'TRACK (English)' — the quoted part is the track.
  const quoted = t.match(/^(.*?)\s*['‘’"“”]([^'‘’"“”]+)['‘’"“”]/);
  if (quoted && quoted[1].trim()) return { artist: quoted[1].trim(), track: quoted[2].trim() };
  const parts = t.split(/\s+[_\-–—]\s+|\s+_\s*|\s*_\s+/).map(s => s.trim()).filter(Boolean);
  if (parts.length >= 2) return { artist: parts[0], track: parts.slice(1).join(' ') };
  return { artist: '', track: t };
}

// "IU(아이유)" → ['IU', '아이유']; "아이유" → ['아이유']
const variants = (s) => {
  const m = s.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  return m ? [m[1].trim(), m[2].trim()].filter(Boolean) : [s.trim()].filter(Boolean);
};

// "[01:12.30] text" lines → [{ time: 72.3, text }]; lines without text (music breaks) are dropped.
export function parseLrc(lrc) {
  const out = [];
  for (const line of (lrc || '').split('\n')) {
    const m = line.match(/^\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]\s*(.*)$/);
    if (m && m[3].trim()) out.push({ time: Math.round((Number(m[1]) * 60 + Number(m[2])) * 100) / 100, text: m[3].trim() });
  }
  return out;
}

const norm = (s) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

async function searchLyrics(queries) {
  const seen = new Map();
  for (const q of queries) {
    if (seen.size >= 12) break;
    try {
      const res = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`);
      for (const r of res) if (!seen.has(r.id) && !r.instrumental) seen.set(r.id, r);
    } catch { /* one failed query should not end the lookup */ }
  }
  return [...seen.values()];
}

songsRouter.get('/lookup', async (req, res) => {
  const url = String(req.query.url || '').trim();
  const typed = String(req.query.q || '').trim();
  if (!url && !typed) return res.status(400).json({ error: 'missing_query' });

  let video = null;
  let guess = { artist: '', track: typed };
  if (url) {
    try {
      const o = await getJson(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
      video = { title: o.title, channel: o.author_name, thumbnail: o.thumbnail_url };
      guess = parseVideoTitle(o.title);
    } catch {
      return res.status(422).json({ error: 'video_not_found' });
    }
  }

  const artists = variants(guess.artist), tracks = variants(guess.track);
  const queries = [...new Set([
    ...tracks.flatMap(t => artists.map(a => `${a} ${t}`)),
    ...tracks,
    typed,
  ].filter(Boolean))];
  const found = await searchLyrics(queries);

  // Best first: has line times, title matches the video, Korean lyrics.
  const wanted = tracks.map(norm).filter(Boolean);
  const score = (r) => (r.syncedLyrics ? 4 : 0)
    + (wanted.some(w => norm(r.trackName).includes(w) || w.includes(norm(r.trackName))) ? 3 : 0)
    + (HANGUL.test(r.syncedLyrics || r.plainLyrics || '') ? 1 : 0);
  const candidates = found
    .filter(r => r.syncedLyrics || r.plainLyrics)
    .sort((a, b) => score(b) - score(a))
    .map(r => {
      const synced = parseLrc(r.syncedLyrics);
      const lines = synced.length ? synced : (r.plainLyrics || '').split('\n').map(s => s.trim()).filter(Boolean).map(text => ({ text }));
      return { id: r.id, track: r.trackName, artist: r.artistName, album: r.albumName, duration: Math.round(r.duration || 0), synced: synced.length > 0, lines };
    })
    // The same lyrics are often uploaded several times; keep one of each.
    .filter((c, i, all) => all.findIndex(o => o.synced === c.synced && o.lines.length === c.lines.length
      && norm(o.lines.slice(0, 3).map(l => l.text).join()) === norm(c.lines.slice(0, 3).map(l => l.text).join())) === i)
    .slice(0, 6);

  res.json({ video, guess: { artist: guess.artist, track: guess.track }, candidates });
});
