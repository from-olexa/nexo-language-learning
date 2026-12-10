import React, { useState } from 'react';
import '../../styles/ds-grammar.css';
import '../../styles/ds-practice.css';
import PageHeader from '../../components/PageHeader';
import { useGrammar } from '../../hooks/useGrammar';
import GrammarBrowse from './GrammarBrowse';
import GrammarForm from './GrammarForm';
import GrammarSession from './GrammarSession';
import { SessionFrame } from '../Practice/SessionTop';

export default function Grammar() {
  const { patterns, addPattern, updatePattern, deletePattern } = useGrammar();
  const [adding, setAdding] = useState(false);
  const [practising, setPractising] = useState(null); // { pattern, mode }

  if (practising) {
    // Same full-screen session frame as Practice.
    return <SessionFrame label="Grammar practice"><GrammarSession patterns={[practising.pattern]} mode={practising.mode} onExit={() => setPractising(null)} /></SessionFrame>;
  }

  const examples = patterns.reduce((n, p) => n + (p.examples || []).length, 0);

  return (
    <>
      <PageHeader
        title="Grammar"
        subtitle={`${patterns.length} ${patterns.length === 1 ? 'pattern' : 'patterns'}, ${examples} ${examples === 1 ? 'example' : 'examples'}`}
        right={<button className="ks-btn" onClick={() => setAdding(true)}>Add pattern</button>}
      />

      <GrammarBrowse
        patterns={patterns}
        onUpdate={updatePattern}
        onDelete={deletePattern}
        onPractise={(pattern, mode) => setPractising({ pattern, mode })}
      />

      {adding && (
        <div className="ks-modal-bg" onClick={e => e.target === e.currentTarget && setAdding(false)}>
          <div className="ks-modal ks-gr-modal">
            <GrammarForm onSave={p => { addPattern(p); setAdding(false); }} onCancel={() => setAdding(false)} />
          </div>
        </div>
      )}
    </>
  );
}
