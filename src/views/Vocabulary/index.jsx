import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import Browse from './Browse';
import WordForm from './WordForm';
import BulkPaste from './BulkPaste';
import { buildStarterData } from '../../lib/starter-data';
import { useLanguage } from '../../contexts/LanguageContext';

export default function Vocabulary({ entries, onAdd, onAddMany, onUpdate, onDelete, onUpsertWithChildren, flash }) {
  const [tab, setTab] = useState('browse');
  const { language } = useLanguage();

  const topLevel = useMemo(() => entries.filter(e => e.type === 'word'), [entries]);
  const childrenByParent = useMemo(() => {
    const m = {};
    entries.forEach(e => {
      if (e.type === 'child' && e.parent_id) {
        (m[e.parent_id] = m[e.parent_id] || []).push(e);
      }
    });
    return m;
  }, [entries]);

  return (
    <>
      <PageHeader
        title="Vocabulary"
        subtitle={`${topLevel.length} ${topLevel.length === 1 ? 'word' : 'words'} · ${entries.filter(e => e.type === 'child').length} attached phrases & sentences`}
      />

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button className={`ks-tab ${tab === 'browse' ? 'active' : ''}`} onClick={() => setTab('browse')}>Browse</button>
        <button className={`ks-tab ${tab === 'add' ? 'active' : ''}`} onClick={() => setTab('add')}>Add word</button>
        <button className={`ks-tab ${tab === 'bulk' ? 'active' : ''}`} onClick={() => setTab('bulk')}>Bulk paste</button>
      </div>

      {tab === 'browse' && (
        <Browse
          topLevel={topLevel}
          childrenByParent={childrenByParent}
          onUpsertWithChildren={onUpsertWithChildren}
          onDelete={onDelete}
          flash={flash}
          // The starter set is Korean, so it is only offered to Korean learners.
          onAddStarter={language === 'Korean' ? async () => {
            const items = buildStarterData();
            await onAddMany(items);
            flash(`Added ${items.filter(e => e.type === 'word').length} starter words`, 'success');
          } : undefined}
        />
      )}
      {tab === 'add' && (
        <WordForm
          entries={topLevel}
          onSave={(word, children) => {
            onUpsertWithChildren(word, children);
            flash(`Added "${word.hangul}"${children.length ? ` + ${children.length} children` : ''}`, 'success');
            setTab('browse');
          }}
        />
      )}
      {tab === 'bulk' && (
        <BulkPaste entries={topLevel} onImport={(items) => { onAddMany(items); flash(`Imported ${items.length}`, 'success'); setTab('browse'); }} />
      )}
    </>
  );
}
