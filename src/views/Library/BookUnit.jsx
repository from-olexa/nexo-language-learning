import React, { useMemo, useState } from 'react';
import SpeakButton from '../../components/SpeakButton';
import { createEntry, createGrammarPattern } from '../../lib/srs';
import { describeBlank } from '../../lib/bookAnswers';
import { useBookProgress } from '../../hooks/useBooks';
import { useGrammar } from '../../hooks/useGrammar';
import Exercise from './Exercise';
import WritingTask from './WritingTask';
import { buildWordCards, findParentWord, sourceInfo } from './cards';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { writeAIExamples, needsExamples, summarize } from '../../lib/aiExamples';

const TABS = [
  { id: 'words', label: 'Vocabulary' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'dialogues', label: 'Dialogues' },
  { id: 'reading', label: 'Reading & writing' },
  { id: 'listening', label: 'Listening' },
  { id: 'exercises', label: 'Exercises' },
  { id: 'more', label: 'Culture & sounds' },
];

// Older book files store example sentences as plain strings; newer ones as { ko, en, enBy }.
const asSentence = (x) => (typeof x === 'string' ? { ko: x } : x);
// Grammar examples may show optional parts "(의)" and "X / O" marks; a card should hold the plain sentence.
const cardText = (ko) => ko.replace(/\((.*?)\)/g, '$1').replace(/\s*\((O|X)\)\s*$/, '').trim();

const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
);

const NexoMark = () => <span className="ks-lib-by" title="Not in the book: translated by Nexo">Nexo translation</span>;

// A Korean sentence with its translation hidden until asked for. With `noToggle` the translation is
// controlled by the block around it (a dialogue or text has one button for all its lines).
function Sentence({ s, showAll, noToggle, children }) {
  const [open, setOpen] = useState(false);
  const visible = showAll || open;
  return (
    <span className="ks-lib-sentence">
      <span className="ks-kr ks-lib-sentence-ko">{s.ko}</span>
      {s.en && visible && <span className="ks-lib-sentence-en">{s.en}{s.enBy === 'nexo' && <> <NexoMark /></>}</span>}
      {s.en && !noToggle && !showAll && (
        <button type="button" className="ks-lib-reveal" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? 'Hide translation' : 'Show translation'}</button>
      )}
      {children}
    </span>
  );
}

// One "Show translation" button for a whole dialogue or text.
function BlockToggle({ open, onToggle, nexo }) {
  return (
    <div className="ks-lib-blocktoggle">
      <button type="button" className="ks-lib-reveal" aria-expanded={open} onClick={onToggle}>{open ? 'Hide translation' : 'Show translation'}</button>
      {open && nexo && <NexoMark />}
    </div>
  );
}

export default function BookUnit({ book, unit, entries, onAddMany, flash, onBack }) {
  const [tab, setTab] = useState('words');
  const [exBook, setExBook] = useState('WB');
  const [showAll, setShowAll] = useState(false);
  // The unit intro is open the first time a unit is visited, then starts collapsed.
  const introKey = `nexo_intro_seen_${book.id}_${unit.id}`;
  const [introOpen, setIntroOpen] = useState(() => {
    try { const seen = localStorage.getItem(introKey); localStorage.setItem(introKey, '1'); return !seen; } catch { return true; }
  });
  const [selected, setSelected] = useState(() => new Set());
  const [openBlocks, setOpenBlocks] = useState({}); // dialogues and texts whose translation is shown
  const toggleBlock = (id) => setOpenBlocks(o => ({ ...o, [id]: !o[id] }));
  const { progress, saveExercise, resetExercise } = useBookProgress(book.id);
  const { patterns, addPattern } = useGrammar();

  const unitTag = `${book.id}-u${String(unit.number).padStart(2, '0')}`;
  const known = useMemo(() => new Set((entries || []).map(e => e.hangul.trim())), [entries]);
  const knownPatterns = useMemo(() => new Set(patterns.map(p => p.pattern.trim())), [patterns]);

  // Adds word cards for the given vocabulary items, skipping any already in the flashcards. Each new word
  // gets the unit's sentences that use it as child cards.
  // With ai: true, words that got fewer than two of the book's sentences also get AI-written examples.
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const [aiRun, setAiRun] = useState(null); // { done, total } while AI writes examples
  const addWords = async (items, { ai = false } = {}) => {
    const fresh = [...new Map(items.filter(w => !known.has(w.ko.trim())).map(w => [w.ko.trim(), w])).values()];
    const cards = fresh.length ? buildWordCards(fresh, sentences, known, book, unit) : [];
    if (cards.length) await onAddMany(cards);
    if (ai && cards.length) {
      const kidsOf = (id) => cards.filter(c => c.parent_id === id);
      const lacking = cards.filter(c => c.type === 'word' && needsExamples(c, kidsOf(c.id)));
      if (lacking.length) {
        setAiRun({ done: 0, total: lacking.length });
        try {
          const extra = await writeAIExamples({ provider, apiKey, language, words: lacking, childrenOf: kidsOf, onProgress: (done, total) => setAiRun({ done, total }) });
          if (extra.length) await onAddMany(extra);
          flash(`Added ${fresh.length} ${fresh.length === 1 ? 'word' : 'words'} · ${summarize(extra).replace(/^Added /, 'AI wrote ')}`, 'success');
        } catch (e) {
          flash(`Added ${fresh.length} words, but AI examples failed: ${e.message || 'try again'}. Use "AI examples" in Words.`, 'error');
        } finally { setAiRun(null); setSelected(new Set()); }
        return;
      }
    }
    const skipped = items.length - fresh.length, kids = cards.length - fresh.length;
    flash(fresh.length
      ? `Added ${fresh.length} ${fresh.length === 1 ? 'word' : 'words'}${kids ? ` with ${kids} example ${kids === 1 ? 'sentence' : 'sentences'}` : ''}${skipped ? ` · ${skipped} already there` : ''}`
      : 'Already in your flashcards', fresh.length ? 'success' : 'default');
    setSelected(new Set());
  };

  // Adds sentences or phrases. One whose word is already a flashcard goes under that word as a child card.
  const addSentences = async (items) => {
    const fresh = [...new Map(items.filter(s => !known.has(s.ko.trim())).map(s => [s.ko.trim(), s])).values()];
    const parents = new Map();
    const cards = fresh.map(s => {
      const parent = findParentWord(s.ko, entries);
      if (parent) parents.set(parent.id, parent);
      return createEntry({
        ...(parent ? { type: 'child', subtype: s.kind === 'phrase' ? 'phrase' : 'sentence', parent_id: parent.id } : {}),
        hangul: s.ko, meaning: s.en || '', part_of_speech: 'expression', ...sourceInfo(book, unit, { ...s, kind: s.kind || 'sentence' }),
      });
    });
    if (cards.length) await onAddMany(cards);
    if (!fresh.length) return flash('Already in your flashcards', 'default');
    const under = [...parents.values()].map(p => p.hangul);
    flash(fresh.length === 1
      ? (under.length ? `Added to ${under[0]}` : 'Added to flashcards')
      : `Added ${fresh.length} sentences${under.length ? ` · ${cards.filter(c => c.parent_id).length} under their words` : ''}`, 'success');
  };

  // Copies a grammar point into the Grammar section, with the book's examples and model dialogue.
  const addGrammar = async (g) => {
    const examples = g.examples.map(asSentence);
    await addPattern(createGrammarPattern({
      pattern: g.pattern,
      meaning: g.short || g.meaningEn,
      type: 'sentence pattern',
      notes: [g.meaningEn, ...g.notes.map(n => `• ${n.en || n.ko}`)].filter(Boolean).join('\n'),
      side_notes: [g.meaningKo, ...(g.box || [])].filter(Boolean).join('\n'),
      examples: examples.map(e => ({ korean: cardText(e.ko), english: e.en || '', targetText: '' })),
      conversation: g.dialogue.map(([speaker, text]) => ({ speaker, text })),
      tags: [book.id, unitTag],
    }));
    flash(`Added ${g.pattern} to Grammar`, 'success');
  };

  const AddButton = ({ item }) => known.has(item.ko.trim())
    ? <span className="ks-lib-added" title="Already in flashcards"><CheckIcon /> Added</span>
    : <button className="ks-lib-add" onClick={() => (item.kind === 'sentence' || item.kind === 'phrase' ? addSentences([item]) : addWords([item]))} aria-label={`Add ${item.ko} to flashcards`}><PlusIcon /> Card</button>;

  const groups = useMemo(() => {
    const map = new Map();
    unit.vocab.forEach(w => { if (!map.has(w.group)) map.set(w.group, []); map.get(w.group).push(w); });
    return [...map];
  }, [unit]);
  const missing = unit.vocab.filter(w => !known.has(w.ko.trim()));
  const listening = unit.exercises.filter(ex => ex.listening || ex.section === 'Listening');
  // Exercises on the unit's reading text are shown with the text, in "Reading & writing".
  const readingExercises = unit.reading ? unit.exercises.filter(ex => ex.reading && !listening.includes(ex)) : [];
  const practice = unit.exercises.filter(ex => !listening.includes(ex) && !readingExercises.includes(ex));
  const byBook = { SB: practice.filter(ex => ex.book === 'SB'), WB: practice.filter(ex => ex.book === 'WB') };
  const isDone = (ex) => progress?.[ex.id]?.score?.total && progress[ex.id].score.right === progress[ex.id].score.total;
  const doneCount = unit.exercises.filter(isDone).length;
  const grammarAdded = unit.grammar.filter(g => knownPatterns.has(g.pattern.trim())).length;

  // Every sentence of the unit that has a translation, for the "add all sentences" button.
  const sentences = useMemo(() => {
    const out = [];
    unit.dialogues.forEach(d => d.lines.forEach(([, ko, en]) => en && out.push({ ko, en, kind: 'sentence', page: d.page })));
    unit.grammar.forEach(g => g.examples.map(asSentence).forEach(e => e.en && out.push({ ko: cardText(e.ko), en: e.en, kind: 'sentence', page: g.page })));
    (unit.reading?.paragraphs || []).map(asSentence).forEach(p => p.en && out.push({ ko: p.ko, en: p.en, kind: 'sentence', page: unit.reading.page }));
    return out;
  }, [unit]);
  const missingSentences = sentences.filter(s => !known.has(s.ko.trim()));

  // Mistakes across the unit's exercises: how often answers were checked, how many were right, and the
  // blanks missed most often.
  const mistakes = useMemo(() => {
    let tries = 0, misses = 0;
    const missed = [];
    unit.exercises.forEach(ex => Object.entries(progress?.[ex.id]?.stats || {}).forEach(([key, st]) => {
      tries += st.tries; misses += st.misses;
      if (st.misses) { const d = describeBlank(ex, key); if (d) missed.push({ ...d, misses: st.misses, ex }); }
    }));
    missed.sort((a, b) => b.misses - a.misses);
    return { tries, misses, top: missed.slice(0, 5) };
  }, [unit, progress]);

  const toggle = (ko) => setSelected(s => { const n = new Set(s); n.has(ko) ? n.delete(ko) : n.add(ko); return n; });
  const renderExercises = (list, lead) => progress && list.map((ex, i) => (
    <Exercise key={ex.id} ex={ex} book={book} saved={progress[ex.id]} lead={i === 0 ? lead : undefined} onSave={(patch) => saveExercise(ex.id, patch)} onReset={() => resetExercise(ex.id)} />
  ));
  const paragraphs = (unit.reading?.paragraphs || []).map(asSentence);
  const readingText = unit.reading && (
    <div className="ks-lib-readingblock">
      {!readingExercises.length && <div className="ks-lib-unit-n">Reading · SB p.{unit.reading.page}</div>}
      <h4 className="ks-kr">{unit.reading.title}</h4>
      {paragraphs.some(p => p.en) && <BlockToggle open={!!openBlocks.reading} onToggle={() => toggleBlock('reading')} nexo={paragraphs.some(p => p.enBy === 'nexo')} />}
      <div className="ks-lib-reading">
        {paragraphs.map(p => (
          <p key={p.ko}>
            <Sentence s={{ ko: p.ko, en: p.en }} showAll={!!openBlocks.reading} noToggle>
              <SpeakButton text={p.ko} />
              {p.en && <AddButton item={{ ko: p.ko, en: p.en, kind: 'sentence', page: unit.reading.page }} />}
            </Sentence>
          </p>
        ))}
      </div>
    </div>
  );
  const translationToggle = (
    <label className="ks-lib-switch"><input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} /> Show all translations</label>
  );

  return (
    <div className="ks-lib-unitview">
      <button className="ks-btn-ghost ks-lib-back" onClick={onBack}>← {book.title}</button>
      <header className="ks-lib-hero">
        <div className="ks-lib-unit-n">Unit {unit.number} · SB p.{unit.pages.sb[0]}–{unit.pages.sb[1]} · WB p.{unit.pages.wb[0]}–{unit.pages.wb[1]}</div>
        <h1 className="ks-kr">{unit.title}</h1>
        <div className="ks-lib-muted ks-lib-hero-en">{unit.titleEn}</div>
        <div className="ks-lib-stats">
          <span><b>{unit.vocab.length - missing.length}</b>/{unit.vocab.length} words in flashcards</span>
          <span><b>{grammarAdded}</b>/{unit.grammar.length} grammar points in Grammar</span>
          <span><b>{doneCount}</b>/{unit.exercises.length} exercises done</span>
        </div>
      </header>

      {unit.goals?.length > 0 && (
        <section className="ks-card ks-lib-intro">
          <button className="ks-lib-intro-head" onClick={() => setIntroOpen(o => !o)} aria-expanded={introOpen}>
            <span>In this unit you will learn</span><span aria-hidden="true">{introOpen ? '−' : '+'}</span>
          </button>
          {introOpen && (
            <dl className="ks-lib-goals">
              {unit.goals.map(g => <React.Fragment key={g.label}><dt>{g.label}</dt><dd className="ks-kr">{g.items.map(i => <div key={i}>{i}</div>)}</dd></React.Fragment>)}
            </dl>
          )}
        </section>
      )}

      <nav className="ks-lib-tabs" role="tablist">
        {TABS.filter(t => (t.id !== 'listening' || listening.length) && (t.id !== 'reading' || unit.reading)).map(t => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`ks-tab${tab === t.id ? ' active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </nav>

      {tab === 'words' && (
        <>
          <div className="ks-lib-toolbar">
            <button className="ks-btn" disabled={!missing.length || !!aiRun} onClick={() => addWords(missing)}>
              {missing.length ? `Add all ${missing.length} unit words to flashcards` : 'All unit words are in flashcards'}
            </button>
            {apiKey && missing.length > 0 && (
              <button className="ks-btn-ghost" disabled={!!aiRun} onClick={() => addWords(missing, { ai: true })}
                title="Adds the words with the book's sentences; AI writes a phrase and two sentences for words that have too few">
                {aiRun ? `Writing examples… ${aiRun.done}/${aiRun.total}` : 'Add with AI examples'}
              </button>
            )}
            {missingSentences.length > 0 && (
              <button className="ks-btn-ghost" onClick={() => addSentences(missingSentences)}>Add all {missingSentences.length} sentences</button>
            )}
            {selected.size > 0 && (
              <button className="ks-btn-ghost" onClick={() => addWords(unit.vocab.filter(w => selected.has(w.ko)))}>Add {selected.size} selected</button>
            )}
          </div>
          {groups.map(([group, words]) => (
            <section key={group} className="ks-card ks-lib-section">
              <h3>{group}</h3>
              <ul className="ks-lib-words">
                {words.map(w => {
                  const have = known.has(w.ko.trim());
                  return (
                    <li key={w.ko + w.en}>
                      <input type="checkbox" disabled={have} checked={have || selected.has(w.ko)} onChange={() => toggle(w.ko)} aria-label={`Select ${w.ko}`} />
                      <span className="ks-kr ks-lib-ko">{w.ko}</span>
                      <span className="ks-lib-speak"><SpeakButton text={w.ko} /></span>
                      <span className="ks-lib-en">{w.en}</span>
                      <span className="ks-lib-page">{w.source} p.{w.page}</span>
                      <AddButton item={w} />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {unit.honorificPairs && (
            <section className="ks-card ks-lib-section">
              <h3>Regular → honorific</h3>
              <table className="ks-lib-table">
                <thead><tr><th>Regular</th><th>Honorific</th><th>Meaning</th></tr></thead>
                <tbody>{unit.honorificPairs.map(([a, b, en]) => <tr key={a}><td className="ks-kr">{a}</td><td className="ks-kr"><b>{b}</b></td><td>{en}</td></tr>)}</tbody>
              </table>
            </section>
          )}
        </>
      )}

      {tab === 'grammar' && (
        <>
          <div className="ks-lib-toolbar">{translationToggle}</div>
          {unit.grammar.map((g, i) => (
            <section key={g.id} className="ks-card ks-lib-section ks-lib-grammar">
              <div className="ks-lib-grammar-head">
                <div>
                  <div className="ks-lib-unit-n">Grammar {i + 1} · SB p.{g.page}</div>
                  <h2 className="ks-kr">{g.pattern}</h2>
                  {g.short && <div className="ks-lib-muted">{g.short}</div>}
                </div>
                {knownPatterns.has(g.pattern.trim())
                  ? <span className="ks-lib-added"><CheckIcon /> In Grammar</span>
                  : <button className="ks-btn-ghost" onClick={() => addGrammar(g)}>Add to Grammar</button>}
              </div>
              <div className="ks-lib-dialogue-mini">
                {g.dialogue.map(([s, line]) => <div key={line}><b>{s}</b> <span className="ks-kr">{line}</span> <SpeakButton text={line} /></div>)}
              </div>
              <p className="ks-kr">{g.meaningKo}</p>
              <p className="ks-lib-muted">{g.meaningEn}</p>
              <div className="ks-lib-muted ks-lib-small">{g.forms.title}</div>
              <table className="ks-lib-table">
                <thead><tr>{g.forms.head.map(h => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{g.forms.rows.map(r => <tr key={r.join()}>{r.map(c => <td key={c} className="ks-kr">{c}</td>)}</tr>)}</tbody>
              </table>
              {g.box && <div className="ks-lib-box ks-kr">{g.box.map(l => <div key={l}>{l}</div>)}</div>}
              <h4>Examples</h4>
              <ul className="ks-lib-examples">
                {g.examples.map(asSentence).map(ex => (
                  <li key={ex.ko}>
                    <Sentence s={ex} showAll={showAll}>
                      <SpeakButton text={cardText(ex.ko)} />
                      {ex.en && <AddButton item={{ ko: cardText(ex.ko), en: ex.en, kind: 'sentence', page: g.page }} />}
                    </Sentence>
                  </li>
                ))}
              </ul>
              {g.notes.map(n => (
                <div key={n.ko} className="ks-lib-note">
                  <div className="ks-kr"><b>+</b> {n.ko}</div>
                  <div className="ks-lib-muted">{n.en}</div>
                  <ul className="ks-lib-examples">{n.examples.map(asSentence).map(ex => <li key={ex.ko}><Sentence s={ex} showAll={showAll} /></li>)}</ul>
                </div>
              ))}
            </section>
          ))}
        </>
      )}

      {tab === 'dialogues' && (
        <>
          {unit.dialogues.map(d => (
            <section key={d.id} className="ks-card ks-lib-section">
              <div className="ks-lib-unit-n">SB p.{d.page}</div>
              <h3 className="ks-kr">{d.title}</h3>
              <div className="ks-lib-muted">{d.titleEn}</div>
              {d.lines.some(l => l[2]) && <BlockToggle open={!!openBlocks[d.id]} onToggle={() => toggleBlock(d.id)} nexo={d.lines.some(l => l[3] === 'nexo')} />}
              <ol className="ks-lib-dialogue">
                {d.lines.map(([speaker, ko, en]) => (
                  <li key={ko}>
                    <span className="ks-lib-speaker ks-kr">{speaker}</span>
                    <Sentence s={{ ko, en }} showAll={!!openBlocks[d.id]} noToggle />
                    <span className="ks-lib-speak"><SpeakButton text={ko} /></span>
                    <AddButton item={{ ko, en, kind: 'sentence', page: d.page }} />
                  </li>
                ))}
              </ol>
              {d.pron?.length > 0 && <div className="ks-lib-muted ks-lib-small">Pronunciation: {d.pron.map(([w, p]) => <span key={w} className="ks-kr">{w} [{p}] </span>)}</div>}
              {d.tips?.map(t => (
                <div key={t.title} className="ks-lib-box">
                  <div className="ks-kr"><b>{t.title}</b></div>
                  {t.lines.map(l => <div key={l} className="ks-kr">{l} <SpeakButton text={l} /></div>)}
                </div>
              ))}
            </section>
          ))}
        </>
      )}

      {tab === 'reading' && unit.reading && (
        <>
          {readingExercises.length
            ? renderExercises(readingExercises, readingText)
            : <section className="ks-card ks-lib-section">{readingText}</section>}
          {unit.reading.writing && <WritingTask book={book} unit={unit} unitTag={unitTag} flash={flash} />}
        </>
      )}

      {tab === 'listening' && (
        <>
          <div className="ks-lib-muted ks-lib-small ks-lib-lead">
            The book's audio isn't included, so dialogues are read by your browser's voice from the book's listening scripts. Try first without opening the script.
          </div>
          {renderExercises(listening)}
        </>
      )}

      {tab === 'exercises' && (
        <>
          <div className="ks-lib-toolbar">
            <div className="ks-lib-segment" role="tablist" aria-label="Book">
              {[['SB', "Student's book"], ['WB', 'Workbook']].map(([id, label]) => (
                <button key={id} role="tab" aria-selected={exBook === id} className={exBook === id ? 'on' : ''} onClick={() => setExBook(id)}>
                  {label} <span>{byBook[id].filter(isDone).length}/{byBook[id].length}</span>
                </button>
              ))}
            </div>
            <span className="ks-lib-muted ks-lib-small">Type or pick your answers, then press Enter or "Check exercise". Answers come from the book's answer key.</span>
          </div>
          {mistakes.tries > 0 && (
            <section className="ks-card ks-lib-section ks-lib-mistakes" aria-label="Your mistakes in this unit">
              <div className="ks-lib-mistakes-nums">
                <div><b>{Math.round(100 * (mistakes.tries - mistakes.misses) / mistakes.tries)}%</b><span>accuracy</span></div>
                <div><b>{mistakes.tries}</b><span>answers checked</span></div>
                <div><b>{mistakes.misses}</b><span>mistakes</span></div>
              </div>
              {mistakes.top.length > 0 && (
                <div>
                  <h4>Missed most often</h4>
                  <ul className="ks-lib-missed">
                    {mistakes.top.map(m => (
                      <li key={m.ex.id + m.context}>
                        <span className="ks-kr">{m.context}</span>
                        <span className="ks-lib-muted"> → </span><b className="ks-kr">{m.answer}</b>
                        <span className="ks-lib-muted ks-lib-small"> · {m.ex.book} p.{m.ex.page} · {m.misses} {m.misses === 1 ? 'miss' : 'misses'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
          {byBook[exBook].length ? renderExercises(byBook[exBook]) : <div className="ks-lib-muted">No checkable exercises in this book for this unit.</div>}
        </>
      )}

      {tab === 'more' && (
        <>
          {unit.culture && (
            <section className="ks-card ks-lib-section">
              <div className="ks-lib-unit-n">Culture · SB p.{unit.culture.page}</div>
              <h3 className="ks-kr">{unit.culture.title}</h3>
              {(unit.culture.table || unit.culture.rows) && (
                <table className="ks-lib-table">
                  <thead><tr>{(unit.culture.table?.head || unit.culture.head).map(h => <th key={h} className="ks-kr">{h}</th>)}</tr></thead>
                  <tbody>{(unit.culture.table?.rows || unit.culture.rows).map(r => <tr key={r.join()}>{r.map(c => <td key={c} className="ks-kr">{c}</td>)}</tr>)}</tbody>
                </table>
              )}
              {(unit.culture.blocks || [{ ko: unit.culture.text, en: unit.culture.textEn }]).filter(b => b.ko).map(b => (
                <div key={b.ko}><p className="ks-kr">{b.ko}</p>{b.en && <p className="ks-lib-muted">{b.en}</p>}</div>
              ))}
              {unit.culture.note && <div className="ks-lib-box">{unit.culture.note}</div>}
            </section>
          )}
          {unit.pronunciation && (
            <section className="ks-card ks-lib-section">
              <div className="ks-lib-unit-n">Pronunciation · SB p.{unit.pronunciation.page}</div>
              <h3 className="ks-kr">{unit.pronunciation.title}</h3>
              {unit.pronunciation.rules?.length > 0 && (
                <table className="ks-lib-table">
                  <thead><tr><th>Where</th><th>Sounds like</th><th>Example</th></tr></thead>
                  <tbody>{unit.pronunciation.rules.map(r => <tr key={r.join()}>{r.map(c => <td key={c} className="ks-kr">{c}</td>)}</tr>)}</tbody>
                </table>
              )}
              <h4>Listen and repeat</h4>
              <ul className="ks-lib-examples">{[...(unit.pronunciation.warmup || []), ...(unit.pronunciation.practice || [])].map(s => <li key={s} className="ks-kr">{s} <SpeakButton text={s} /></li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
