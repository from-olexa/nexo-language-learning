import React, { useEffect } from 'react';
import SpeakButton from '../../components/SpeakButton';

// The part of `text` that carries a grammar pattern. AI names it (`mark`); a breakdown written before it did,
// or a mark that is not really in the text, falls back to the pattern's own letters ("또 (부사)" → "또",
// "N에서" → "에서"). A pattern hidden inside a syllable (-ㄴ in 속아버린) then gets no mark.
function findMark(text, mark, pattern) {
  if (!text) return '';
  if (mark && text.includes(mark)) return mark;
  const bare = String(pattern || '').replace(/\([^)]*\)/g, '').replace(/[-~NVA]/g, '').trim();
  return [bare, ...bare.split(/[/,\s]+/)].find(c => /[가-힣]/.test(c) && text.includes(c)) || '';
}

// `text` with `frag` (where the pattern sits) shaded and `mark` (the pattern itself) picked out inside it.
function Marked({ text, frag, mark }) {
  const at = frag ? text.indexOf(frag) : -1;
  const inner = (s) => {
    const m = mark ? s.indexOf(mark) : -1;
    return m < 0 ? s : <>{s.slice(0, m)}<mark className="ks-sg-ex-mark">{mark}</mark>{s.slice(m + mark.length)}</>;
  };
  if (at < 0) return <>{inner(text)}</>;
  return <>{text.slice(0, at)}<span className="ks-sg-ex-frag">{inner(frag)}</span>{text.slice(at + frag.length)}</>;
}

// "Explain this line": AI's breakdown of one lyric line — translation, every word, the grammar,
// how it sounds, and what is special about it. state: { loading } | { error } | { data }.
// The breakdown is kept on the line, so opening it again is instant; "Ask again" writes a new one.
export default function LineExplainModal({ line, state, onRetry, onAddWord, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const d = state.data;
  const pr = d?.pronunciation || {};

  return (
    <div className="ks-modal-bg" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ks-modal ks-sg-explain" role="dialog" aria-modal="true" aria-label="Line explained">
        <div className="ks-sg-ex-head">
          <div className="ks-kr ks-sg-ex-line">{line}</div>
          <SpeakButton text={line} />
        </div>

        {state.loading && <div className="ks-sg-ex-wait" role="status">AI is reading the line…</div>}
        {state.error && <div className="ks-sg-error" role="alert">{state.error}</div>}

        {d && (
          <div className="ks-sg-ex-body">
            <section>
              <h3>Translation</h3>
              <p className="ks-sg-ex-tr">{d.translation}</p>
              {d.literal && <p className="ks-sg-ex-lit"><span>Word for word</span>{d.literal}</p>}
            </section>

            {d.words.length > 0 && (
              <section>
                <h3>Words</h3>
                <div className="ks-sg-ex-words">
                  {d.words.map((w, i) => (
                    <div key={i} className="ks-sg-ex-word">
                      <div className="ks-sg-ex-wk">
                        <span className="ks-kr">{w.text}</span>
                        {w.base && w.base !== w.text && <span className="ks-kr ks-sg-ex-base">← {w.base}</span>}
                      </div>
                      <div className="ks-sg-ex-wm">
                        <span>{w.meaning}</span>{w.pos && <span className="ks-sg-word-pos">{w.pos}</span>}
                        {w.note && <small>{w.note}</small>}
                      </div>
                      {onAddWord && w.pos !== 'particle' && (
                        <button className="ks-btn-ghost ks-sg-ex-add" onClick={() => onAddWord(w.base || w.text)} aria-label={`Add ${w.base || w.text} to Words`}>Add</button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {d.grammar.length > 0 && (
              <section>
                <h3>Grammar</h3>
                {d.grammar.map((g, i) => {
                  const inLine = line.includes(g.inLine || '\u0000');
                  const lineMark = findMark(g.inLine, g.mark, g.pattern);
                  return (
                    <div key={i} className="ks-sg-ex-gr">
                      <div className="ks-sg-ex-grh"><b className="ks-kr">{g.pattern}</b>{g.meaning && <span>{g.meaning}</span>}</div>
                      {g.inLine && (
                        <div className="ks-sg-ex-in">In the line: <span className="ks-kr">
                          <Marked text={inLine ? line : g.inLine} frag={inLine ? g.inLine : ''} mark={lineMark} />
                        </span></div>
                      )}
                      {g.what || g.how || g.why ? (
                        <dl className="ks-sg-ex-steps">
                          {g.what && <><dt>Means</dt><dd>{g.what}</dd></>}
                          {g.how && <><dt>Built</dt><dd className="ks-kr">{g.how}</dd></>}
                          {g.why && <><dt>Here</dt><dd>{g.why}</dd></>}
                        </dl>
                      ) : g.explanation && <p>{g.explanation}</p>}
                      {g.example?.ko && (
                        <div className="ks-sg-ex-eg">
                          <span className="ks-kr"><Marked text={g.example.ko} mark={findMark(g.example.ko, g.example.mark, g.pattern)} /></span>
                          <span>{g.example.en}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {(pr.spoken || pr.rules?.length > 0) && (
              <section>
                <h3>Pronunciation</h3>
                {pr.spoken && <div className="ks-sg-ex-spoken"><span className="ks-kr">{pr.spoken}</span>{pr.romanization && <small>{pr.romanization}</small>}</div>}
                {pr.rules?.length > 0 && (
                  <ul className="ks-sg-ex-rules">
                    {pr.rules.map((r, i) => <li key={i}><span className="ks-kr">{r.where} → {r.sounds}</span>{r.rule}</li>)}
                  </ul>
                )}
              </section>
            )}

            {d.notes.length > 0 && (
              <section>
                <h3>Worth knowing</h3>
                <ul className="ks-sg-ex-notes">{d.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
              </section>
            )}
            <p className="ks-sg-ex-foot">Written by AI. It is usually right, but check anything that looks odd with a teacher or a grammar book.</p>
          </div>
        )}

        <div className="ks-sg-modal-actions">
          {(d || state.error) && <button className="ks-btn-ghost" onClick={onRetry} disabled={state.loading}>Ask again</button>}
          <button className="ks-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
