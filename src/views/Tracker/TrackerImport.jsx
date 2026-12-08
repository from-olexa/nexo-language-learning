import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { parseTrackerText } from '../../lib/trackerParser';

const buildPrompt = (language) =>
`My current level: [FILL IN — e.g. complete beginner / intermediate / passed A2]
My goal: [FILL IN — e.g. conversational fluency / pass TOPIK 3 / travel comfortably]

─────────────────────────────────────────────────────────────────────
I am learning ${language}. Create a structured learning roadmap based on my level and goal above.

CRITICAL — READ BEFORE RESPONDING:
Wrap your ENTIRE response in a single markdown code block (one line with just three backticks to open, all your content, then one line with just three backticks to close). Write nothing outside the code block — no intro sentence, no explanation, no closing remarks. Nothing.

INSIDE the code block, use ONLY these three line types:

  ## Level heading
  ### Category heading
  - Checklist item

Rules for the format inside the code block:
- ## lines are level headings (e.g. ## Beginner — A1, ## TOPIK 1, ## Upper Intermediate)
- ### lines are category headings under each level (e.g. ### Vocabulary, ### Grammar, ### Speaking, ### Reading, ### Writing, ### Listening)
- - lines are checklist items — one hyphen, one space, then the item text
- Do NOT use bold (**text**), italics (*text*), numbered lists (1. 2. 3.), or any other formatting
- Do NOT add any line that does not start with ##, ###, or -
- Do NOT skip the code block — if you respond with regular text the output will be unusable

STRUCTURE:
- 3 to 5 levels total (## headings), ordered beginner to advanced
- 3 to 5 categories per level (### headings)
- 5 to 8 items per category (- lines), specific and actionable — not "practice speaking" but "learn 30 words for ordering food at a restaurant"

EXAMPLE of exactly correct output (your response must look like this):
\`\`\`
## Beginner — A1
### Vocabulary
- Learn the 100 most common words
- Numbers 1 to 100 and basic counting
- Days of the week and months
### Grammar
- Basic sentence structure (subject + object + verb)
- Present tense verb conjugation
## Elementary — A2
### Vocabulary
- Expand to 500 words covering daily life topics
- Food, transport, shopping, and family vocabulary
### Grammar
- Past tense and future tense forms
- Question formation
\`\`\``;

export default function TrackerImport({ items, onImport, onClear }) {
  const { language } = useLanguage();
  const [promptOpen, setPromptOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const prompt = buildPrompt(language || 'Korean');

  const copy = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const parse = () => {
    const parsed = parseTrackerText(pasteText, items);
    if (!parsed.length) return;
    onImport(parsed);
    setPasteText('');
    setImportOpen(false);
  };

  const togglePrompt = () => { setPromptOpen(o => !o); setImportOpen(false); };
  const toggleImport = () => { setImportOpen(o => !o); setPromptOpen(false); };

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: promptOpen || importOpen ? 12 : 0 }}>
        <button className="ks-btn-ghost" style={{ fontSize: 12 }} onClick={togglePrompt}>
          {promptOpen ? '▾' : '▸'} Get roadmap prompt
        </button>
        <button className="ks-btn-ghost" style={{ fontSize: 12 }} onClick={toggleImport}>
          {importOpen ? '▾' : '▸'} Import
        </button>
        {items.length > 0 && (
          <div style={{ marginLeft: 'auto' }}>
            {confirmClear ? (
              <span style={{ display: 'flex', gap: 8 }}>
                <button className="ks-btn-ghost" style={{ fontSize: 12, color: 'var(--red)', borderColor: 'var(--red)' }}
                  onClick={() => { onClear(); setConfirmClear(false); }}>Confirm clear</button>
                <button className="ks-btn-ghost" style={{ fontSize: 12 }} onClick={() => setConfirmClear(false)}>Cancel</button>
              </span>
            ) : (
              <button className="ks-btn-ghost" style={{ fontSize: 12, color: 'var(--text-3)' }}
                onClick={() => setConfirmClear(true)}>Clear all</button>
            )}
          </div>
        )}
      </div>

      {promptOpen && (
        <div className="ks-card" style={{ padding: 20, marginBottom: 8 }}>
          <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 14, lineHeight: 1.7 }}>
            <strong>Before copying:</strong> fill in the first 2 lines — your current level and your goal.
            The language is already set to <strong>{language}</strong> from your app settings.
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 14, lineHeight: 1.7, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 8, borderLeft: '3px solid var(--accent)' }}>
            <strong>Important — how to copy the AI response:</strong> the AI will reply with a code block.
            Use the <strong>"Copy code"</strong> button on that block (not regular text selection).
            This preserves the <code>##</code> and <code>###</code> markers the tracker needs to parse correctly.
          </div>
          <textarea className="ks-textarea" readOnly value={prompt}
            style={{ minHeight: 260, fontSize: 12, fontFamily: 'monospace', color: 'var(--text-2)', resize: 'vertical' }} />
          <button className="ks-btn" style={{ marginTop: 12 }} onClick={copy}>
            {copied ? '✓ Copied!' : 'Copy prompt'}
          </button>
        </div>
      )}

      {importOpen && (
        <div className="ks-card" style={{ padding: 20, marginBottom: 8 }}>
          <p style={{ fontSize: 13, color: 'var(--text-2)', margin: '0 0 12px', lineHeight: 1.7 }}>
            Paste the AI output here — use the <strong>"Copy code"</strong> button on the AI response, not regular text selection.
            <code style={{ margin: '0 3px' }}>##</code> becomes a level,
            <code style={{ margin: '0 3px' }}>###</code> a category,
            <code style={{ margin: '0 3px' }}>-</code> a checklist item.
            {items.length > 0 && ' Already-checked items stay checked if the text matches.'}
          </p>
          <textarea className="ks-textarea" value={pasteText} onChange={e => setPasteText(e.target.value)}
            style={{ minHeight: 160 }}
            placeholder={`## TOPIK 1 — Beginner\n### Vocabulary\n- 800 core words\n- Numbers 1–100\n### Grammar\n- Basic sentence structure`} />
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button className="ks-btn" onClick={parse} disabled={!pasteText.trim()}>Parse & import</button>
            <button className="ks-btn-ghost" onClick={() => { setPasteText(''); setImportOpen(false); }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
