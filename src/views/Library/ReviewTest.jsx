import React from 'react';
import { useBookProgress } from '../../hooks/useBooks';
import Exercise from './Exercise';

// A review test (복습) of the book: its own page, covering two units.
export default function ReviewTest({ book, test, onBack }) {
  const { progress, saveExercise, resetExercise } = useBookProgress(book.id);
  const done = test.exercises.filter(ex => progress?.[ex.id]?.score?.total && progress[ex.id].score.right === progress[ex.id].score.total).length;
  return (
    <div className="ks-lib-unitview">
      <button className="ks-btn-ghost ks-lib-back" onClick={onBack}>← {book.title}</button>
      <header className="ks-lib-hero">
        <div className="ks-lib-unit-n">Review test · WB p.{test.pages.wb[0]}–{test.pages.wb[1]}</div>
        <h1 className="ks-kr">{test.title}</h1>
        <div className="ks-lib-muted ks-lib-hero-en">{test.titleEn}</div>
        <div className="ks-lib-stats"><span><b>{done}</b>/{test.exercises.length} parts done</span></div>
      </header>
      {progress && test.exercises.map(ex => (
        <Exercise key={ex.id} ex={ex} book={book} saved={progress[ex.id]} onSave={(patch) => saveExercise(ex.id, patch)} onReset={() => resetExercise(ex.id)} />
      ))}
    </div>
  );
}
