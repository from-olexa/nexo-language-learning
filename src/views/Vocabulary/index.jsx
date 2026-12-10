import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import BrowseDS from './BrowseDS';
import BulkPaste from './BulkPaste';
import { AddWordModal } from './WordModals';
import { buildStarterData } from '../../lib/starter-data';
import { useLanguage } from '../../contexts/LanguageContext';

// Words: the word list with "Add word" as a dialog over it and "Import" as its own page.
export default function Vocabulary({ entries, onAdd, onAddMany, onUpdate, onDelete, onUpsertWithChildren, flash, onPractise, startAdding = false }) {
  const [importing, setImporting] = useState(false);
  const [adding, setAdding] = useState(startAdding); // "Add words" on Today opens the dialog straight away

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

  const examples = entries.length - topLevel.length;
  const subtitle = `${topLevel.length} ${topLevel.length === 1 ? 'word' : 'words'}, ${examples} ${examples === 1 ? 'example' : 'examples'}`;

  // The built-in starter set is Korean, so it is only offered to Korean learners with an empty list.
  const { language } = useLanguage();
  const onAddStarter = language === 'Korean' ? async () => {
    const items = buildStarterData();
    await onAddMany(items);
    flash(`Added ${items.filter(e => e.type === 'word').length} starter words`, 'success');
  } : undefined;

  if (importing) {
    return (
      <>
        <PageHeader title="Import words" subtitle="Paste a list, or let AI fill in meanings and examples." right={<button className="ks-btn-ghost" onClick={() => setImporting(false)}>← All words</button>} />
        <BulkPaste entries={topLevel} onImport={(items) => { onAddMany(items); flash(`Imported ${items.length}`, 'success'); setImporting(false); }} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Words"
        subtitle={subtitle}
        right={<>
          <button className="ks-btn-ghost" onClick={() => setImporting(true)}>Import</button>
          <button className="ks-btn" onClick={() => setAdding(true)}>Add word</button>
        </>}
      />
      <BrowseDS topLevel={topLevel} childrenByParent={childrenByParent} onUpsertWithChildren={onUpsertWithChildren} onDelete={onDelete} flash={flash} onPractise={onPractise} onAddStarter={onAddStarter} />
      {adding && (
        <AddWordModal
          topLevel={topLevel}
          onClose={() => setAdding(false)}
          onSave={(word, children, { another } = {}) => {
            onUpsertWithChildren(word, children);
            flash(`Added "${word.hangul}"${children.length ? ` with ${children.length} ${children.length === 1 ? 'example' : 'examples'}` : ''}`, 'success');
            if (!another) setAdding(false);
          }}
        />
      )}
    </>
  );
}
