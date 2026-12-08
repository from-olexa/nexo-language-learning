import React, { useState, useMemo, useEffect, useRef } from 'react';
import PageHeader from '../../components/PageHeader';
import { shuffle } from '../../lib/utils';
import { useLanguage } from '../../contexts/LanguageContext';

const PAIRS_PER_ROUND = 6;

function separateByHangul(items) {
  const result = [];
  const pending = [...items];
  while (pending.length > 0) {
    const roundStart = Math.floor(result.length / PAIRS_PER_ROUND) * PAIRS_PER_ROUND;
    const usedInRound = new Set(result.slice(roundStart).map(i => i.hangul));
    const safeIdx = pending.findIndex(item => !usedInRound.has(item.hangul));
    result.push(pending.splice(safeIdx !== -1 ? safeIdx : 0, 1)[0]);
  }
  return result;
}

export default function MatchSession({ items, onExit, onMiss }) {
  const { language } = useLanguage();
  const [round, setRound] = useState(0);
  const [pool] = useState(() => separateByHangul(items));
  const missedIds = useRef(new Set());
  const [matched, setMatched] = useState(new Set());
  const [selected, setSelected] = useState(null);
  const [wrong, setWrong] = useState(null);
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 200);
    return () => clearInterval(t);
  }, [startTime]);

  const currentRoundItems = useMemo(() => {
    const start = round * PAIRS_PER_ROUND;
    return pool.slice(start, start + PAIRS_PER_ROUND);
  }, [pool, round]);

  const [krTiles, setKrTiles] = useState([]);
  const [enTiles, setEnTiles] = useState([]);
  useEffect(() => {
    setKrTiles(shuffle(currentRoundItems));
    setEnTiles(shuffle(currentRoundItems));
    setMatched(new Set());
    setSelected(null);
  }, [round, currentRoundItems]);

  const roundComplete = currentRoundItems.length > 0 && matched.size === currentRoundItems.length;
  const noMoreRounds = (round + 1) * PAIRS_PER_ROUND >= pool.length;
  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const onTile = (side, id) => {
    if (matched.has(id) || wrong) return;
    if (!selected) { setSelected({ side, id }); return; }
    if (selected.side === side) { setSelected({ side, id }); return; }
    if (selected.id === id) {
      setMatched(m => new Set([...m, id]));
      setSelected(null);
    } else {
      setMistakes(m => m + 1);
      const krId = side === 'kr' ? id : selected.id;
      const enId = side === 'en' ? id : selected.id;
      if (onMiss) {
        if (!missedIds.current.has(krId)) { missedIds.current.add(krId); onMiss(krId); }
        if (!missedIds.current.has(enId)) { missedIds.current.add(enId); onMiss(enId); }
      }
      setWrong({ krId, enId });
      setTimeout(() => { setWrong(null); setSelected(null); }, 600);
    }
  };

  if (round * PAIRS_PER_ROUND >= pool.length) {
    return (
      <>
        <PageHeader title="Match" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 8px' }}>All matched</p>
          <p style={{ color: 'var(--text-2)', margin: '0 0 8px' }}>Time: {formatTime(elapsed)} · Mistakes: {mistakes}</p>
          <button className="ks-btn" style={{ marginTop: 12 }} onClick={onExit}>Back to practice</button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Match" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)' }}>Round {round + 1}</span>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>{matched.size} / {currentRoundItems.length} pairs</span>
        </div>
        <div style={{ display: 'flex', gap: 14, fontSize: 13, color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' }}>
          <span>⏱ {formatTime(elapsed)}</span>
          <span>✗ {mistakes}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 18, gridTemplateColumns: '1fr 1fr' }}>
        <div>
          <div className="ks-label">{language}</div>
          <div className="ks-match-grid" style={{ gridTemplateColumns: '1fr' }}>
            {krTiles.map(item => (
              <button
                key={'kr_' + item.id}
                className={`ks-match-tile kr ${matched.has(item.id) ? 'matched' : ''} ${selected?.side === 'kr' && selected.id === item.id ? 'selected' : ''} ${wrong?.krId === item.id ? 'wrong' : ''}`}
                onClick={() => onTile('kr', item.id)}
              >
                {item.hangul}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="ks-label">English</div>
          <div className="ks-match-grid" style={{ gridTemplateColumns: '1fr' }}>
            {enTiles.map(item => (
              <button
                key={'en_' + item.id}
                className={`ks-match-tile en ${matched.has(item.id) ? 'matched' : ''} ${selected?.side === 'en' && selected.id === item.id ? 'selected' : ''} ${wrong?.enId === item.id ? 'wrong' : ''}`}
                onClick={() => onTile('en', item.id)}
              >
                {item.meaning}
              </button>
            ))}
          </div>
        </div>
      </div>

      {roundComplete && (
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: 'var(--green)', marginBottom: 12, fontWeight: 600 }}>✓ Round complete</div>
          <button className="ks-btn" onClick={() => setRound(r => r + 1)}>
            {noMoreRounds ? 'Finish' : 'Next round →'}
          </button>
        </div>
      )}
    </>
  );
}
