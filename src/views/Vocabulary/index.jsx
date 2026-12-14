import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import BrowseDS from './BrowseDS';
import BulkPaste from './BulkPaste';
import { AddWordModal } from './WordModals';
import { buildStarterData } from '../../lib/starter-data';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAISettings } from '../../hooks/useAISettings';
import { writeAIExamples, needsExamples, summarize } from '../../lib/aiExamples';
import { todaysCards } from '../../lib/srs';
import { useMeta } from '../../hooks/useMeta';

// Words: the word list with "Add word" as a dialog over it and "Import" as its own page.
export default function Vocabulary({ entries, onAdd, onAddMany, onUpdate, onDelete, onUpsertWithChildren, flash, onPractise, startAdding = false, preset = null }) {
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

  // Words in today's set (the word itself or one of its phrases/sentences is due today or was done today)
  const { newPerDay } = useMeta();
  const todayWordIds = useMemo(() => {
    const ids = new Set();
    todaysCards(entries, newPerDay).all.forEach(e => ids.add(e.type === 'word' ? e.id : e.parent_id));
    return ids;
  }, [entries, newPerDay]);

  const examples = entries.length - topLevel.length;
  const subtitle = `${topLevel.length} ${topLevel.length === 1 ? 'word' : 'words'}, ${examples} ${examples === 1 ? 'example' : 'examples'}`;

  // The built-in starter set is Korean, so it is only offered to Korean learners with an empty list.
  const { language } = useLanguage();
  const onAddStarter = language === 'Korean' ? async () => {
    const items = buildStarterData();
    await onAddMany(items);
    flash(`Added ${items.filter(e => e.type === 'word').length} starter words`, 'success');
  } : undefined;

  // "AI examples": one phrase and two sentences for every word that has fewer than two examples.
  const { apiKey, provider } = useAISettings();
  const [aiRun, setAiRun] = useState(null); // { done, total } while writing
  const lacking = useMemo(() => topLevel.filter(w => needsExamples(w, childrenByParent[w.id])), [topLevel, childrenByParent]);
  const addAIExamples = async (words = lacking) => {
    if (!words.length || aiRun) return;
    setAiRun({ done: 0, total: words.length });
    try {
      const cards = await writeAIExamples({ provider, apiKey, language, words, childrenOf: id => childrenByParent[id], onProgress: (done, total) => setAiRun({ done, total }) });
      if (cards.length) await onAddMany(cards);
      flash(cards.length ? summarize(cards) : 'AI wrote nothing new', cards.length ? 'success' : 'default');
    } catch (e) {
      flash(`AI examples failed: ${e.message || 'try again'}`, 'error');
    } finally { setAiRun(null); }
  };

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
          {apiKey && lacking.length > 0 && (
            <button className="ks-btn-ghost" onClick={() => addAIExamples()} disabled={!!aiRun}
              title={`AI writes a phrase and two sentences for each of the ${lacking.length} words with fewer than two examples`}>
              {aiRun ? `Writing examples… ${aiRun.done}/${aiRun.total}` : `AI examples for ${lacking.length} ${lacking.length === 1 ? 'word' : 'words'}`}
            </button>
          )}
          <button className="ks-btn-ghost" onClick={() => setImporting(true)}>Import</button>
          <button className="ks-btn" onClick={() => setAdding(true)}>Add word</button>
        </>}
      />
      <BrowseDS topLevel={topLevel} childrenByParent={childrenByParent} todayWordIds={todayWordIds} preset={preset} onUpsertWithChildren={onUpsertWithChildren} onDelete={onDelete} flash={flash} onPractise={onPractise} onAddStarter={onAddStarter}
        onAIExamples={apiKey ? (w) => addAIExamples([w]) : undefined} aiBusy={!!aiRun} />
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
