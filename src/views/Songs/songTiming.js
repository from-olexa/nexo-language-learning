// Lyrics timing vs. the video. Line times come from the lyrics (usually the album version); a music video
// often starts later or is cut differently, so the lyrics are shifted by an offset (seconds added to video time).
// song.offset shifts the whole song; song.timing = [{ from, offset }] changes the shift from the line starting
// at lyric time `from` onward, for videos that drift partway through (a longer intro, a dance break).

const anchors = (song) => [...(song.timing || [])].sort((a, b) => a.from - b.from);

// The shift in force for a moment of the lyrics (lyric time, seconds).
export function offsetForLyric(song, lyricTime) {
  let off = song.offset || 0;
  for (const a of anchors(song)) if (a.from <= lyricTime + 0.01) off = a.offset;
  return off;
}

// Where a line starts in the video, given its start in the lyrics.
export const videoStart = (song, lyricTime) => lyricTime - offsetForLyric(song, lyricTime);

// "This line starts now": the shift that makes the line start at the video's current time, from that line on.
// The first match on an untouched song applies to the whole song.
export function matchLine(song, lineTime, videoTime) {
  const offset = Math.round((lineTime - videoTime) * 10) / 10;
  if (!song.timing?.length && !song.offset) return { ...song, offset };
  const rest = (song.timing || []).filter(a => Math.abs(a.from - lineTime) > 0.01);
  return { ...song, timing: [...rest, { from: lineTime, offset }].sort((a, b) => a.from - b.from) };
}

// ±0.5 s on the shift in force at this lyric time (the whole song when no partial shift applies there).
export function nudgeAt(song, lyricTime, d) {
  const round = (v) => Math.round(v * 10) / 10;
  const list = anchors(song);
  const active = list.filter(a => a.from <= lyricTime + 0.01).pop();
  if (!active) return { ...song, offset: round((song.offset || 0) + d) };
  return { ...song, timing: list.map(a => (a === active ? { ...a, offset: round(a.offset + d) } : a)) };
}

export const resetTiming = ({ timing, offset, ...song }) => song;
export const hasTimingFix = (song) => !!(song.offset || song.timing?.length);
