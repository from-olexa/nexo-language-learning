import React, { useRef, useState } from 'react';
import { useBooks, useLibraryItems, useBookProgress } from '../../hooks/useBooks';
import BookUnit from './BookUnit';
import ReviewTest from './ReviewTest';
import BookTest from './BookTest';
import { makeBookTest } from '../../lib/bookTest';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import LinkDialog, { KIND_LABEL } from './LinkDialog';
import Illustration from '../../components/Illustration';
import '../../styles/ds-library.css';

// Library (design "Library A — a shelf of volumes"): imported textbooks and the learner's own links
// (websites, YouTube videos and channels, PDFs) as cards, filtered by type.

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'book', label: 'Books' },
  { id: 'youtube', label: 'YouTube', kinds: ['youtube', 'channel'] },
  { id: 'pdf', label: 'PDF' },
  { id: 'link', label: 'Links' },
];
const TAG = { book: 'Book', youtube: 'YouTube', channel: 'YouTube', pdf: 'PDF', link: 'Link' };

const Icon = ({ kind }) => {
  const paths = {
    book: <path d="M3 5.5C3 4.7 3.7 4 4.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4.5A1.5 1.5 0 0 1 3 16.5v-11ZM21 5.5c0-.8-.7-1.5-1.5-1.5H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h5.5c.8 0 1.5-.7 1.5-1.5v-11Z" />,
    youtube: <><rect x="2.5" y="5" width="19" height="14" rx="4" /><path d="m10 9.2 5 2.8-5 2.8V9.2Z" /></>,
    channel: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></>,
    pdf: <><path d="M6 3h8l5 5v13H6V3Z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
    link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind] || paths.link}</svg>;
};
const PlusIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
const EditIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>;

const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
const exerciseCount = (b) => b.units.reduce((n, u) => n + u.exercises.length, 0) + (b.tests || []).reduce((n, t) => n + t.exercises.length, 0);

function Card({ kind, title, meta, notes, progress, onOpen, href, onEdit, index }) {
  const cover = (
    <span className={`ks-lb-cover ks-wd-mesh ${index % 2 ? 'm3' : 'm1'} ks-dots`}>
      <span className="ks-lb-tag">{TAG[kind]}</span>
      <span className="ks-lb-icon"><Icon kind={kind} /></span>
    </span>
  );
  const body = (
    <span className="ks-lb-body">
      <span className={`ks-lb-title${kind === 'book' ? ' ks-kr' : ''}`}>{title}</span>
      <span className="ks-lb-meta">{meta}</span>
      {notes && <span className="ks-lb-notes">{notes}</span>}
    </span>
  );
  return (
    <article className="ks-card ks-lb-card">
      {href
        ? <a className="ks-lb-open" href={href} target="_blank" rel="noopener noreferrer">{cover}{body}<span className="ks-visually-hidden"> (opens in a new tab)</span></a>
        : <button type="button" className="ks-lb-open" onClick={onOpen}>{cover}{body}</button>}
      {progress !== undefined && (
        <span className="ks-lb-bar" role="progressbar" aria-label="Exercises done" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
      )}
      {onEdit && <button type="button" className="ks-btn-icon ks-lb-edit" onClick={onEdit} aria-label={`Edit ${title}`} title="Edit"><EditIcon /></button>}
    </article>
  );
}

// What a unit contains (three numbers with their labels), then how many of its exercises are done.
// The topic line (titleEn) sits right under the Korean title, so it reads as the title's translation.
function UnitStats({ stats, done, total }) {
  return (
    <>
      <span className="ks-lib-ustats">
        {stats.map(([n, label]) => <span key={label}><b>{n}</b>{label}</span>)}
      </span>
      <span className="ks-lib-uprog">
        <span className="ks-lb-bar" role="progressbar" aria-label="Exercises done" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <span style={{ width: `${total ? Math.round(done / total * 100) : 0}%` }} />
        </span>
        <span><b>{done}</b> of {total} done</span>
      </span>
    </>
  );
}

function BookPage({ book, done, onOpenUnit, onOpenTest, onOpenAiTest, onMakeAiTest, aiRun, hasAI, onBack, onDelete }) {
  const [confirm, setConfirm] = useState(false);
  const { progress } = useBookProgress(book.id);
  const doneIn = (exercises) => exercises.filter(ex => { const sc = progress?.[ex.id]?.score; return sc?.total && sc.right === sc.total; }).length;
  return (
    <div className="ks-lib-unitview ks-lib-bookpage">
      <button className="ks-btn-ghost ks-lib-back" onClick={onBack}>← Library</button>
      <div className="ks-lib-book-head">
        <div>
          <h1 className="ks-page-title ks-kr">{book.title}</h1>
          <div className="ks-lib-muted">{book.subtitle} · {book.units.length} {book.units.length === 1 ? 'unit' : 'units'}{book.tests?.length ? ` · ${book.tests.length} review tests` : ''} · {done} exercises done</div>
        </div>
        {confirm ? (
          <div className="ks-lib-row">
            <span className="ks-lib-muted">Remove the book and your answers?</span>
            <button className="ks-btn-danger" onClick={onDelete}>Remove</button>
            <button className="ks-btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        ) : <button className="ks-btn-ghost" onClick={() => setConfirm(true)}>Remove book</button>}
      </div>
      <h2 className="ks-lb-h2">Units</h2>
      <div className="ks-lib-units">
        {book.units.map(u => (
          <button key={u.id} className="ks-card ks-lib-unit" onClick={() => onOpenUnit(u.id)}>
            <span className="ks-lib-unit-n">Unit {u.number}</span>
            <span className="ks-lib-unit-title ks-kr">{u.title}</span>
            <span className="ks-lib-unit-en">{u.titleEn}</span>
            <UnitStats stats={[[u.vocab.length, 'words'], [u.grammar.length, 'grammar'], [u.exercises.length, 'exercises']]}
              done={doneIn(u.exercises)} total={u.exercises.length} />
          </button>
        ))}
      </div>
      <h2 className="ks-lb-h2">Book test</h2>
      <div className="ks-lib-units">
        {/* One test over the whole book with new exercises written by AI; needs an AI key */}
        <button className="ks-card ks-lib-unit ks-lb-test ks-lb-aitest" disabled={!!aiRun || (!book.aiTest && !hasAI)}
          onClick={() => (book.aiTest ? onOpenAiTest() : onMakeAiTest())}>
          <span className="ks-lib-unit-n">All {book.units.length} units · written by AI</span>
          <span className="ks-lib-unit-title">{book.aiTest ? 'Book test' : 'Make a book test'}</span>
          <span className="ks-lib-unit-en">
            {aiRun ? `Writing… unit ${aiRun.done} of ${aiRun.total}`
              : book.aiTest ? 'New exercises on the words and grammar of every unit'
              : hasAI ? 'AI writes new exercises on every unit: words, grammar and use. About a minute.'
              : 'Add an AI key in Settings → AI Settings to make one.'}
          </span>
          {book.aiTest && <UnitStats stats={[[book.aiTest.exercises.length, 'parts']]} done={doneIn(book.aiTest.exercises)} total={book.aiTest.exercises.length} />}
        </button>
      </div>
      {book.tests?.length > 0 && (
        <>
          <h2 className="ks-lb-h2">Review tests</h2>
          <div className="ks-lib-units">
            {book.tests.map(t => (
              <button key={t.id} className="ks-card ks-lib-unit ks-lb-test" onClick={() => onOpenTest(t.id)}>
                <span className="ks-lib-unit-n">Review test {t.number}</span>
                <span className="ks-lib-unit-title ks-kr">{t.title}</span>
                <span className="ks-lib-unit-en">{t.titleEn}</span>
                <UnitStats stats={[[t.exercises.length, 'parts'], [`${t.pages.wb[0]}–${t.pages.wb[1]}`, 'workbook pages']]}
                  done={doneIn(t.exercises)} total={t.exercises.length} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Library({ entries, onAddMany, flash }) {
  const { books, importBook, deleteBook, doneByBook, saveAiTest, downloading } = useBooks();
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const [aiRun, setAiRun] = useState(null); // { bookId, done, total } while AI writes a book test
  const { items, saveItem, deleteItem } = useLibraryItems();
  const [filter, setFilter] = useState('all');
  const [dialog, setDialog] = useState(null); // null | 'new' | link item being edited
  // What is open is remembered in this browser, so a reload returns to it: { bookId, unitId?, testId? }.
  const [open, setOpenState] = useState(() => {
    try { return JSON.parse(localStorage.getItem('nexo_library_open')) || null; } catch { return null; }
  });
  const setOpen = (next) => {
    setOpenState(next);
    try { localStorage.setItem('nexo_library_open', JSON.stringify(next)); } catch { /* storage unavailable */ }
  };
  const fileRef = useRef(null);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const book = await importBook(file);
      flash(`Imported "${book.title}"`, 'success');
    } catch (err) {
      flash(err.message, 'error');
    }
  };

  const book = open && books?.find(b => b.id === open.bookId);
  const unit = open?.unitId && book?.units.find(u => u.id === open.unitId);
  const test = open?.testId && book?.tests?.find(t => t.id === open.testId);
  const backToBook = () => setOpen({ bookId: book.id });
  const runFor = (b) => (aiRun?.bookId === b?.id ? aiRun : null);

  // Writes a new AI book test for the open book, then opens it.
  const makeAiTest = async (b) => {
    if (aiRun || !apiKey) return;
    setAiRun({ bookId: b.id, done: 0, total: b.units.length });
    try {
      const t = await makeBookTest({ provider, apiKey, language, book: b, onProgress: (done, total) => setAiRun({ bookId: b.id, done, total }) });
      await saveAiTest(b.id, t);
      flash(`Book test ready: ${t.exercises.length} parts`, 'success');
      setOpen({ bookId: b.id, aiTest: true });
    } catch (e) {
      flash(`Could not write the test: ${e.message || 'try again'}`, 'error');
    } finally { setAiRun(null); }
  };
  if (unit) return <BookUnit book={book} unit={unit} entries={entries} onAddMany={onAddMany} flash={flash} onBack={backToBook} />;
  if (test) return <ReviewTest book={book} test={test} onBack={backToBook} />;
  if (open?.aiTest && book?.aiTest) return <BookTest book={book} test={book.aiTest} run={runFor(book)} onRemake={() => makeAiTest(book)} onBack={backToBook} />;
  if (book) {
    return (
      <BookPage book={book} done={doneByBook[book.id] || 0} onBack={() => setOpen(null)}
        onOpenUnit={unitId => setOpen({ bookId: book.id, unitId })} onOpenTest={testId => setOpen({ bookId: book.id, testId })}
        onOpenAiTest={() => setOpen({ bookId: book.id, aiTest: true })} onMakeAiTest={() => makeAiTest(book)} aiRun={runFor(book)} hasAI={!!apiKey}
        onDelete={() => { deleteBook(book.id); setOpen(null); flash('Book removed', 'default'); }} />
    );
  }

  const loading = !books || !items;
  const all = loading ? [] : [
    ...books.map(b => ({ kind: 'book', id: b.id, book: b })),
    ...items.map(it => ({ kind: it.kind || 'link', id: it.id, item: it })),
  ];
  const inFilter = (f, x) => f.id === 'all' || (f.kinds || [f.id]).includes(x.kind);
  const shown = all.filter(x => inFilter(FILTERS.find(f => f.id === filter), x));

  return (
    <div className="ks-lb">
      <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onFile} />
      <header className="ks-lb-head">
        <h1 className="ks-lb-hero"><span>Library</span><span className="ks-lb-hero-sub">Books, videos and links you study from.</span></h1>
        <button className="ks-btn ks-lb-add" onClick={() => setDialog('new')}><PlusIcon /> Add to library</button>
      </header>

      {!loading && all.length > 0 && (
        <div className="ks-lb-filters" role="group" aria-label="Show">
          {FILTERS.map(f => {
            const n = all.filter(x => inFilter(f, x)).length;
            if (!n && f.id !== 'all' && filter !== f.id) return null;
            return (
              <button key={f.id} type="button" className={`ks-lb-chip${filter === f.id ? ' on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label} <span>{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {downloading > 0 && (
        <div className="ks-lib-muted" role="status">Downloading your {downloading === 1 ? 'textbook' : `${downloading} textbooks`} from your account…</div>
      )}

      {!loading && !downloading && all.length === 0 && (
        <div className="ks-card ks-lib-empty">
          <Illustration name="reading" size={170} />
          <h3>Your library is empty</h3>
          <p>Add the websites, YouTube channels and PDFs you learn from, or import a textbook file (<code>.nexobook.json</code>). Everything is saved to your account, so it is on all your devices. Textbooks are private: only you see them.</p>
          <div className="ks-lib-row">
            <button className="ks-btn" onClick={() => setDialog('new')}>Add a link</button>
            <button className="ks-btn-ghost" onClick={() => fileRef.current?.click()}>Import a book file</button>
          </div>
        </div>
      )}

      <div className="ks-lb-grid">
        {shown.map((x, i) => x.book ? (
          <Card key={x.id} index={i} kind="book" title={x.book.title}
            meta={`${x.book.units.length} ${x.book.units.length === 1 ? 'unit' : 'units'}${x.book.tests?.length ? ` · ${x.book.tests.length} tests` : ''} · ${doneByBook[x.id] || 0} exercises done`}
            progress={(doneByBook[x.id] || 0) / Math.max(1, exerciseCount(x.book))}
            onOpen={() => setOpen({ bookId: x.id })} />
        ) : (
          <Card key={x.id} index={i} kind={x.kind} title={x.item.title} href={x.item.url}
            meta={`${KIND_LABEL[x.kind]} · ${host(x.item.url)}`} notes={x.item.notes}
            onEdit={() => setDialog(x.item)} />
        ))}
      </div>

      {dialog && (
        <LinkDialog item={dialog === 'new' ? null : dialog} onClose={() => setDialog(null)}
          onSave={async (it) => { await saveItem(it); flash(dialog === 'new' ? 'Added to library' : 'Saved', 'success'); }}
          onDelete={deleteItem} onImportBook={() => fileRef.current?.click()} />
      )}
    </div>
  );
}
