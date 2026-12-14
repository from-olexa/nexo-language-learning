import React, { useState } from 'react';
import { useBookProgress } from '../../hooks/useBooks';
import Exercise from './Exercise';

// The AI book test: new exercises over every unit of the book, on its own page, grouped by unit.
// run: { done, total } while a new test is being written.
export default function BookTest({ book, test, run, onRemake, onBack }) {
  const { progress, saveExercise, resetExercise } = useBookProgress(book.id);
  const [confirm, setConfirm] = useState(false);
  const isDone = (ex) => { const sc = progress?.[ex.id]?.score; return !!sc?.total && sc.right === sc.total; };
  const done = test.exercises.filter(isDone).length;
  const units = book.units.filter(u => test.exercises.some(ex => ex.unit === u.number));
  const made = new Date(test.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'long' });

  return (
    <div className="ks-lib-unitview">
      <button className="ks-btn-ghost ks-lib-back" onClick={onBack}>← {book.title}</button>
      <header className="ks-lib-hero">
        <div className="ks-lib-unit-n">Book test · written by AI on {made}</div>
        <h1 className="ks-kr">{book.title} 종합 시험</h1>
        <div className="ks-lib-muted ks-lib-hero-en">One test over the whole book: new exercises on the words and grammar of every unit.</div>
        <div className="ks-lib-stats"><span><b>{done}</b>/{test.exercises.length} parts done</span><span><b>{units.length}</b> units</span></div>
        <div className="ks-lib-row ks-lb-remake">
          {run ? <span className="ks-lib-muted" role="status">Writing a new test… unit {run.done} of {run.total}</span>
            : confirm ? (
              <>
                <span className="ks-lib-muted">A new test replaces this one and its answers.</span>
                <button className="ks-btn" onClick={() => { setConfirm(false); onRemake(); }}>Write a new test</button>
                <button className="ks-btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
              </>
            ) : <button className="ks-btn-ghost" onClick={() => setConfirm(true)}>Write a new test</button>}
        </div>
        {test.failed?.length > 0 && <div className="ks-lib-muted">AI could not write the part for {test.failed.length === 1 ? 'unit' : 'units'} {test.failed.join(', ')}. A new test may include it.</div>}
      </header>
      {progress && units.map(u => (
        <React.Fragment key={u.id}>
          <h2 className="ks-lb-h2 ks-lb-testunit"><span>Unit {u.number}</span> <span className="ks-kr">{u.title}</span></h2>
          {test.exercises.filter(ex => ex.unit === u.number).map(ex => (
            <Exercise key={ex.id} ex={ex} book={book} saved={progress[ex.id]} onSave={(patch) => saveExercise(ex.id, patch)} onReset={() => resetExercise(ex.id)} />
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}
