import React, { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { useGrammar } from '../../hooks/useGrammar';
import GrammarBrowse from './GrammarBrowse';
import GrammarForm from './GrammarForm';

export default function Grammar() {
  const { patterns, addPattern, updatePattern, deletePattern } = useGrammar();
  const [tab, setTab] = useState('browse');

  return (
    <>
      <PageHeader
        title="Grammar"
        subtitle={`${patterns.length} patterns`}
      />

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button className={`ks-tab ${tab === 'browse' ? 'active' : ''}`} onClick={() => setTab('browse')}>Browse</button>
        <button className={`ks-tab ${tab === 'add' ? 'active' : ''}`} onClick={() => setTab('add')}>+ Add pattern</button>
      </div>

      {tab === 'browse' && (
        <GrammarBrowse patterns={patterns} onUpdate={updatePattern} onDelete={deletePattern} />
      )}

      {tab === 'add' && (
        <GrammarForm
          onSave={p => { addPattern(p); setTab('browse'); }}
          onCancel={() => setTab('browse')}
        />
      )}
    </>
  );
}
