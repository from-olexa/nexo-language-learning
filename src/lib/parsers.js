import { createEntry } from './srs';

export function parseTags(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input.map(t => String(t).trim()).filter(Boolean);
  return String(input).split(',').map(t => t.trim()).filter(Boolean);
}

export function migrateLegacy(entries) {
  return entries.map(e => {
    if (e.type === 'phrase') return { ...e, type: 'child', subtype: 'phrase' };
    if (e.type === 'word' || e.type === 'child') return e;
    return { ...e, type: 'word', subtype: null, parent_id: null };
  });
}

export function parseIndentedBulk(text) {
  const lines = text.split('\n');
  const results = [];
  let currentWordIdx = null;

  lines.forEach((rawLine, i) => {
    const lineNum = i + 1;
    if (!rawLine.trim()) return;
    const line = rawLine.trim();
    const childMatch = line.match(/^([ps])\s*\|\s*(.+)$/i);

    if (childMatch) {
      if (currentWordIdx === null) {
        results.push({ ok: false, error: 'phrase/sentence has no parent word above', lineNum, raw: rawLine });
        return;
      }
      const subtype = childMatch[1].toLowerCase() === 'p' ? 'phrase' : 'sentence';
      const parts = childMatch[2].split('|').map(p => p.trim());
      const hangul = parts[0];
      if (!hangul) { results.push({ ok: false, error: 'missing hangul', lineNum, raw: rawLine }); return; }
      results.push({
        ok: true, lineNum,
        entry: createEntry({
          type: 'child', subtype,
          _parentResultIdx: currentWordIdx,
          hangul, meaning: parts[1] || '', formality: parts[2] || '',
          notes: parts[3] || '', tags: parseTags(parts[4] || ''),
        }),
      });
    } else if (line.length > 0) {
      const parts = line.split('|').map(p => p.trim());
      const hangul = parts[0];
      if (!hangul) { results.push({ ok: false, error: 'missing hangul', lineNum, raw: rawLine }); return; }
      const entry = createEntry({
        type: 'word', subtype: null, parent_id: null,
        hangul, meaning: parts[1] || '', part_of_speech: parts[2] || '',
        formality: parts[3] || '', notes: parts[4] || '',
        tags: parseTags(parts[5] || ''),
      });
      currentWordIdx = results.length;
      results.push({ ok: true, lineNum, entry });
    }
  });

  results.forEach(r => {
    if (r.ok && r.entry._parentResultIdx != null) {
      const parent = results[r.entry._parentResultIdx];
      r.entry.parent_id = parent.entry.id;
      delete r.entry._parentResultIdx;
    }
  });

  return results;
}

export function parseCSV(text, existingWordsByHangul = new Map()) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const parseLine = (line) => {
    const out = []; let cur = ''; let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (c === ',' && !inQ) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]).map(h => h.trim().toLowerCase());
  // Pass 1: create all entries, collect word hangul → id map from this batch
  const wordsByHangul = new Map(existingWordsByHangul);
  const rows = lines.slice(1).map(line => {
    const cols = parseLine(line);
    const obj = {};
    headers.forEach((h, i) => obj[h] = (cols[i] || '').trim());
    // Accept both 'word' (universal) and 'hangul' (legacy) column names
    const wordVal = (obj.word || obj.hangul || '').trim();
    if (!wordVal) return null;
    const isChild = obj.type === 'child' || obj.type === 'phrase';
    const subtype = isChild ? (obj.subtype || 'phrase') : null;
    const entry = createEntry({
      ...(obj.id ? { id: obj.id } : {}),
      type: isChild ? 'child' : 'word', subtype,
      parent_id: obj.parent_id || null,
      hangul: wordVal, meaning: obj.meaning,
      part_of_speech: obj.part_of_speech, formality: obj.formality,
      notes: obj.notes, tags: parseTags(obj.tags),
    });
    if (!isChild) wordsByHangul.set(entry.hangul, entry.id);
    // Accept both 'parent_word' (universal) and 'parent_hangul' (legacy)
    return { entry, parentHangul: (obj.parent_word || obj.parent_hangul || '').trim() };
  }).filter(Boolean);
  // Pass 2: resolve parent word → parent_id for children that lack parent_id
  return rows.map(({ entry, parentHangul }) => {
    if (entry.type === 'child' && !entry.parent_id && parentHangul) {
      entry.parent_id = wordsByHangul.get(parentHangul) || null;
    }
    return entry;
  });
}

export function toCSV(entries) {
  const wordMap = new Map(entries.filter(e => e.type === 'word').map(e => [e.id, e.hangul]));
  const headers = ['id', 'type', 'subtype', 'parent_id', 'parent_word', 'word', 'meaning', 'part_of_speech', 'formality', 'notes', 'tags', 'status', 'date_added', 'last_reviewed', 'srs_interval_days', 'srs_repetitions', 'srs_ease_factor'];
  const esc = (v) => {
    if (v == null) return '';
    const s = Array.isArray(v) ? v.join(',') : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(','),
    ...entries.map(e => headers.map(h => {
      if (h === 'parent_word') return esc(e.parent_id ? (wordMap.get(e.parent_id) || '') : '');
      if (h === 'word') return esc(e.hangul);
      return esc(e[h]);
    }).join(',')),
  ].join('\n');
}

export function downloadFile(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
