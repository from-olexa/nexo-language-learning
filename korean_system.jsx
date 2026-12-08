import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';

// ============================================================
// CONFIG
// ============================================================
const STORAGE_KEY = 'korean_vocab_v2';
const META_KEY    = 'korean_vocab_meta_v1';
const LEGACY_KEY  = 'korean_vocab_v1';

// ============================================================
// STYLES
// ============================================================
const styles = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Noto+Sans+KR:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,300..600&display=swap');

.ks-root {
  --bg: #f6f6f8;
  --sidebar-bg: #ffffff;
  --surface: #ffffff;
  --surface-2: #fafafb;
  --border: #ececef;
  --border-strong: #d9d9de;
  --text: #1a1a22;
  --text-2: #5a5a66;
  --text-3: #9a9aa6;
  --accent: #6b5cf6;
  --accent-soft: #efecff;
  --accent-deep: #5848d8;
  --green: #16a34a;
  --green-soft: #ecfdf3;
  --amber: #c2820b;
  --amber-soft: #fef7e6;
  --blue: #2563eb;
  --blue-soft: #eef2ff;
  --red: #dc2626;
  --red-soft: #fef2f2;
  --pink: #ec4899;
  --pink-soft: #fdf2f8;
  --teal: #0d9488;
  --teal-soft: #ccfbf1;

  font-family: 'Plus Jakarta Sans', -apple-system, system-ui, sans-serif;
  color: var(--text);
  background: var(--bg);
  min-height: 100vh;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
  display: flex;
}
.ks-kr { font-family: 'Noto Sans KR', 'Plus Jakarta Sans', sans-serif; }
.ks-display { font-family: 'Fraunces', serif; font-weight: 400; letter-spacing: -0.02em; }

/* SIDEBAR */
.ks-sidebar {
  width: 248px; flex-shrink: 0;
  background: var(--sidebar-bg);
  border-right: 1px solid var(--border);
  height: 100vh; position: sticky; top: 0; overflow-y: auto;
  padding: 20px 14px;
}
.ks-sidebar-header {
  font-size: 17px; font-weight: 700; letter-spacing: -0.01em;
  padding: 6px 10px 14px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 14px;
}
.ks-sidebar-header .accent { color: var(--accent); }
.ks-section-label {
  font-size: 11px; font-weight: 600; letter-spacing: 0.08em;
  text-transform: uppercase; color: var(--text-3);
  padding: 14px 10px 6px;
  display: flex; align-items: center; justify-content: space-between;
}
.ks-section-toggle {
  background: none; border: none; cursor: pointer; padding: 2px 4px;
  color: var(--text-3); font-size: 12px; line-height: 1;
}
.ks-section-toggle:hover { color: var(--text); }
.ks-nav-item {
  display: flex; align-items: center; gap: 10px;
  width: 100%; padding: 8px 10px;
  background: none; border: none; cursor: pointer;
  border-radius: 8px; font-family: inherit;
  font-size: 14px; font-weight: 500; color: var(--text-2);
  text-align: left; transition: all 0.12s;
}
.ks-nav-item:hover { background: var(--surface-2); color: var(--text); }
.ks-nav-item.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
.ks-nav-emoji { font-size: 16px; line-height: 1; flex-shrink: 0; }
.ks-nav-count {
  margin-left: auto; font-size: 11px;
  color: var(--text-3); font-weight: 500;
  background: var(--bg); padding: 1px 7px; border-radius: 999px;
}
.ks-nav-item.active .ks-nav-count { background: white; color: var(--accent); }

.ks-sidebar-toggle {
  display: none; position: fixed; top: 16px; left: 16px;
  z-index: 60; width: 40px; height: 40px;
  background: var(--surface); border: 1px solid var(--border-strong);
  border-radius: 10px; align-items: center; justify-content: center;
  cursor: pointer; color: var(--text);
}

/* MAIN */
.ks-main { flex: 1; min-width: 0; padding: 28px 28px 80px; max-width: 100%; }
.ks-main-inner { max-width: 1080px; margin: 0 auto; }
.ks-page-header {
  display: flex; align-items: center; justify-content: space-between;
  gap: 14px; margin-bottom: 20px; flex-wrap: wrap;
}
.ks-page-title {
  margin: 0; font-size: 24px; font-weight: 700;
  letter-spacing: -0.01em;
  display: flex; align-items: baseline; gap: 10px;
}
.ks-page-title-kr { color: var(--accent); font-weight: 500; }
.ks-page-subtitle { color: var(--text-3); font-size: 13px; margin-top: 4px; }

/* CARDS */
.ks-card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; }
.ks-card-flat { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; }

/* MODE CARDS (practice landing) */
.ks-mode-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 16px; padding: 24px; cursor: pointer;
  transition: all 0.18s; text-align: left;
  font-family: inherit; width: 100%;
}
.ks-mode-card:hover {
  border-color: var(--accent); transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(107, 92, 246, 0.08);
}
.ks-mode-card .emoji { font-size: 28px; margin-bottom: 14px; display: block; }
.ks-mode-card .title { font-size: 17px; font-weight: 700; margin-bottom: 4px; color: var(--text); }
.ks-mode-card .desc { font-size: 13px; color: var(--text-2); line-height: 1.5; }
.ks-mode-card .meta { font-size: 11px; color: var(--text-3); margin-top: 12px; font-weight: 500; }

/* BUTTONS */
.ks-btn {
  font-family: inherit; font-weight: 600; font-size: 13px;
  padding: 10px 18px;
  background: var(--accent); color: white;
  border: 1px solid var(--accent); border-radius: 999px;
  cursor: pointer; transition: all 0.15s;
  display: inline-flex; align-items: center; gap: 6px;
  white-space: nowrap;
}
.ks-btn:hover { background: var(--accent-deep); border-color: var(--accent-deep); }
.ks-btn:disabled { opacity: 0.4; cursor: not-allowed; }

.ks-btn-ghost {
  font-family: inherit; font-weight: 500; font-size: 13px;
  padding: 9px 16px;
  background: var(--surface); color: var(--text);
  border: 1px solid var(--border-strong); border-radius: 999px;
  cursor: pointer; transition: all 0.15s;
  display: inline-flex; align-items: center; gap: 6px;
  white-space: nowrap;
}
.ks-btn-ghost:hover { border-color: var(--text-2); }

.ks-btn-danger {
  font-family: inherit; font-weight: 500; font-size: 13px;
  padding: 9px 16px;
  background: var(--surface); color: var(--red);
  border: 1px solid var(--red); border-radius: 999px;
  cursor: pointer; white-space: nowrap;
}
.ks-btn-danger:hover { background: var(--red); color: white; }

.ks-btn-icon {
  width: 36px; height: 36px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface); border: 1px solid var(--border-strong);
  border-radius: 10px; cursor: pointer; color: var(--text);
}
.ks-btn-icon:hover { border-color: var(--text-2); }
.ks-btn-mini {
  font-family: inherit; font-size: 12px; font-weight: 500;
  padding: 5px 12px; background: var(--surface);
  border: 1px solid var(--border-strong); border-radius: 999px;
  cursor: pointer; color: var(--text-2);
}
.ks-btn-mini:hover { color: var(--text); border-color: var(--text-2); }

/* INPUTS */
.ks-input, .ks-textarea, .ks-select {
  font-family: inherit; font-size: 14px; width: 100%;
  padding: 11px 14px;
  background: var(--surface); border: 1px solid var(--border);
  color: var(--text); border-radius: 10px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.ks-input:focus, .ks-textarea:focus, .ks-select:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}
.ks-input.ks-kr-input { font-family: 'Noto Sans KR', sans-serif; font-size: 17px; font-weight: 500; }
.ks-textarea { resize: vertical; min-height: 80px; font-size: 13px; }
.ks-search {
  padding: 9px 18px 9px 38px; border-radius: 999px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239a9aa6' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='8'/%3E%3Cpath d='m21 21-4.3-4.3'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: 14px center;
}
.ks-label {
  font-size: 11px; font-weight: 600; letter-spacing: 0.05em;
  text-transform: uppercase; color: var(--text-3);
  margin-bottom: 6px; display: block;
}

/* CHECKBOX (custom) */
.ks-check {
  display: inline-flex; align-items: center; gap: 8px;
  cursor: pointer; user-select: none;
  font-size: 14px; font-weight: 500; color: var(--text);
}
.ks-check input { display: none; }
.ks-check-box {
  width: 18px; height: 18px; border-radius: 5px;
  border: 1.5px solid var(--border-strong);
  background: var(--surface); transition: all 0.15s;
  display: inline-flex; align-items: center; justify-content: center;
}
.ks-check input:checked + .ks-check-box {
  background: var(--accent); border-color: var(--accent);
}
.ks-check input:checked + .ks-check-box::after {
  content: ''; width: 6px; height: 10px;
  border: solid white; border-width: 0 2px 2px 0;
  transform: rotate(45deg); margin-top: -2px;
}

/* TABS / PILLS */
.ks-tab {
  font-family: inherit; font-size: 13px; font-weight: 500;
  padding: 9px 16px;
  background: var(--surface); border: 1px solid var(--border-strong);
  color: var(--text-2); border-radius: 999px; cursor: pointer;
  transition: all 0.15s; display: inline-flex; align-items: center; gap: 6px;
}
.ks-tab:hover { color: var(--text); }
.ks-tab.active { background: var(--text); color: white; border-color: var(--text); }

.ks-pill {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 11px; font-weight: 600; padding: 3px 9px;
  border-radius: 999px; white-space: nowrap;
}
.ks-pill::before {
  content: ''; width: 6px; height: 6px;
  border-radius: 50%; background: currentColor;
}
.ks-pill-new      { background: var(--blue-soft);  color: var(--blue); }
.ks-pill-learning { background: var(--amber-soft); color: var(--amber); }
.ks-pill-reviewing{ background: var(--pink-soft);  color: var(--pink); }
.ks-pill-mastered { background: var(--green-soft); color: var(--green); }

.ks-type-pill {
  font-size: 10px; font-weight: 600;
  padding: 2px 7px; border-radius: 4px;
  text-transform: uppercase; letter-spacing: 0.04em;
}
.ks-type-pill.word     { background: var(--accent-soft); color: var(--accent); }
.ks-type-pill.phrase   { background: var(--pink-soft); color: var(--pink); }
.ks-type-pill.sentence { background: var(--teal-soft); color: var(--teal); }

.ks-meta-pill {
  font-size: 11px; font-weight: 500; padding: 4px 10px;
  background: var(--bg); color: var(--text-2);
  border-radius: 999px; border: 1px solid var(--border);
  white-space: nowrap;
}
.ks-tag {
  display: inline-flex; font-size: 11px; padding: 3px 9px;
  background: var(--bg); color: var(--text-2);
  border-radius: 999px; border: 1px solid var(--border);
}
.ks-formality {
  font-size: 11px; padding: 3px 9px;
  background: var(--accent-soft); color: var(--accent);
  border-radius: 999px; font-weight: 500;
}

/* ROW */
.ks-word-row {
  display: grid;
  grid-template-columns: 32px 4px 1fr auto auto;
  align-items: center; gap: 14px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
}
.ks-word-row:hover { background: var(--surface-2); }
.ks-word-row:last-child { border-bottom: none; }
.ks-num {
  font-size: 12px; font-weight: 500; color: var(--text-3);
  font-variant-numeric: tabular-nums;
}
.ks-accent-bar {
  width: 3px; height: 32px; border-radius: 2px;
  background: var(--border-strong);
}
.ks-accent-bar.new      { background: var(--blue); }
.ks-accent-bar.learning { background: var(--amber); }
.ks-accent-bar.reviewing{ background: var(--pink); }
.ks-accent-bar.mastered { background: var(--green); }
.ks-row-hangul {
  font-family: 'Noto Sans KR', sans-serif;
  font-size: 20px; font-weight: 600; color: var(--text);
}
.ks-row-hangul.child { font-size: 16px; font-weight: 500; }

/* NESTED CHILD ROWS */
.ks-child-row {
  display: grid;
  grid-template-columns: 32px 12px 4px 1fr auto auto;
  align-items: center; gap: 12px;
  padding: 10px 18px 10px 18px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  font-size: 13px;
}
.ks-child-row:hover { background: var(--bg); }
.ks-child-tree {
  color: var(--text-3); font-size: 14px; line-height: 1;
}

/* PROGRESS */
.ks-progress { height: 4px; background: var(--border); border-radius: 2px; overflow: hidden; }
.ks-progress-bar { height: 100%; background: var(--accent); border-radius: 2px; transition: width 0.3s; }

/* FLASH */
.ks-flash {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 24px; padding: 56px 32px;
  text-align: center; min-height: 340px;
  display: flex; flex-direction: column;
  justify-content: center; align-items: center;
  cursor: pointer; transition: all 0.2s; position: relative;
}
.ks-flash:hover { box-shadow: 0 4px 24px rgba(0,0,0,0.04); }
.ks-flash .hint {
  position: absolute; bottom: 18px; left: 0; right: 0;
  font-size: 11px; font-weight: 500;
  color: var(--text-3); letter-spacing: 0.05em;
}

/* MATCH GRID */
.ks-match-grid {
  display: grid; gap: 10px;
  grid-template-columns: repeat(3, 1fr);
}
@media (max-width: 640px) {
  .ks-match-grid { grid-template-columns: repeat(2, 1fr); }
}
.ks-match-tile {
  background: var(--surface); border: 1.5px solid var(--border);
  border-radius: 12px; padding: 20px 14px; min-height: 88px;
  cursor: pointer; transition: all 0.15s;
  display: flex; align-items: center; justify-content: center;
  text-align: center; font-family: inherit;
}
.ks-match-tile:hover { border-color: var(--text-2); }
.ks-match-tile.kr { font-family: 'Noto Sans KR', sans-serif; font-size: 18px; font-weight: 600; }
.ks-match-tile.en { font-size: 14px; font-weight: 500; color: var(--text); }
.ks-match-tile.selected { border-color: var(--accent); background: var(--accent-soft); }
.ks-match-tile.matched { opacity: 0.25; pointer-events: none; }
.ks-match-tile.wrong { border-color: var(--red); background: var(--red-soft); animation: shake 0.3s; }
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}

/* TEST */
.ks-test-q {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 16px; padding: 28px;
}
.ks-test-options { display: grid; gap: 10px; margin-top: 18px; }
.ks-test-option {
  background: var(--surface); border: 1.5px solid var(--border);
  border-radius: 10px; padding: 14px 16px;
  cursor: pointer; text-align: left;
  font-family: inherit; font-size: 14px;
  transition: all 0.12s; color: var(--text);
}
.ks-test-option:hover { border-color: var(--text-2); }
.ks-test-option.kr { font-family: 'Noto Sans KR', sans-serif; font-size: 16px; font-weight: 500; }
.ks-test-option.selected { border-color: var(--accent); background: var(--accent-soft); }
.ks-test-option.correct { border-color: var(--green); background: var(--green-soft); color: var(--green); }
.ks-test-option.wrong { border-color: var(--red); background: var(--red-soft); color: var(--red); }

/* STAT */
.ks-stat {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 16px; padding: 20px 22px;
}
.ks-stat-num {
  font-family: 'Fraunces', serif; font-size: 38px; line-height: 1;
  font-weight: 400; color: var(--text); letter-spacing: -0.03em;
}
.ks-stat-label { font-size: 12px; color: var(--text-3); margin-top: 10px; font-weight: 500; }

/* TOAST */
.ks-toast {
  position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
  background: var(--text); color: white;
  padding: 12px 22px; border-radius: 999px;
  font-size: 13px; font-weight: 500;
  z-index: 200; box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  animation: toastIn 0.25s;
}
.ks-toast.success { background: var(--green); }
.ks-toast.error { background: var(--red); }
@keyframes toastIn { from { transform: translate(-50%, 10px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }

/* MODAL */
.ks-modal-bg {
  position: fixed; inset: 0; background: rgba(20, 20, 26, 0.5);
  backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center;
  z-index: 100; padding: 20px;
}
.ks-modal {
  background: var(--surface); border-radius: 20px;
  max-width: 720px; width: 100%; padding: 32px;
  max-height: 90vh; overflow-y: auto;
}

/* CHILDREN EDITOR (inside add/edit word form) */
.ks-children-section {
  margin-top: 20px; padding-top: 20px;
  border-top: 1px solid var(--border);
}
.ks-children-header {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 12px;
}
.ks-children-header .title {
  font-size: 12px; font-weight: 600; letter-spacing: 0.05em;
  text-transform: uppercase; color: var(--text-3);
}
.ks-child-edit {
  background: var(--surface-2); border: 1px solid var(--border);
  border-radius: 10px; padding: 12px; margin-bottom: 8px;
  display: grid; gap: 8px; grid-template-columns: 1fr 1fr auto;
  align-items: start;
}
.ks-child-edit input { font-size: 13px; padding: 8px 10px; }
.ks-child-edit .kr-input { font-family: 'Noto Sans KR', sans-serif; font-weight: 500; }
.ks-child-edit .del {
  background: none; border: none; cursor: pointer;
  color: var(--text-3); padding: 6px;
  display: flex; align-items: center; justify-content: center;
}
.ks-child-edit .del:hover { color: var(--red); }

.ks-empty { text-align: center; padding: 64px 20px; color: var(--text-3); }
.ks-divider { height: 1px; background: var(--border); }
.ks-placeholder {
  background: var(--surface);
  border: 1px dashed var(--border-strong);
  border-radius: 16px; padding: 48px 32px; text-align: center;
}
.ks-placeholder h3 {
  font-family: 'Fraunces', serif; font-weight: 400;
  font-size: 22px; margin: 0 0 6px;
}
.ks-placeholder p { color: var(--text-3); margin: 0; font-size: 14px; line-height: 1.6; }

/* RESPONSIVE */
@media (max-width: 860px) {
  .ks-sidebar-toggle { display: inline-flex; }
  .ks-sidebar {
    position: fixed; left: 0; top: 0; z-index: 50;
    transform: translateX(-100%);
    transition: transform 0.2s;
    box-shadow: 0 8px 24px rgba(0,0,0,0.12);
  }
  .ks-sidebar.open { transform: translateX(0); }
  .ks-main { padding: 68px 18px 80px; }
  .ks-child-edit { grid-template-columns: 1fr auto; }
  .ks-child-edit > input:nth-child(2) { grid-column: 1 / -1; }
}
@media (max-width: 640px) {
  .ks-stat-num { font-size: 28px; }
  .ks-flash { padding: 40px 20px; min-height: 280px; }
}
`;

// ============================================================
// CONSTANTS
// ============================================================
const FORMALITY_OPTIONS = [
  { v: '',          label: '—' },
  { v: 'casual',    label: '반말 — casual' },
  { v: 'polite',    label: '해요체 — polite' },
  { v: 'formal',    label: '합니다체 — formal' },
  { v: 'honorific', label: '높임말 — honorific' },
  { v: 'mixed',     label: 'mixed / context-dependent' },
];
const FORMALITY_LABEL = Object.fromEntries(FORMALITY_OPTIONS.map(o => [o.v, o.label]));
const FORMALITY_SHORT = (v) => FORMALITY_LABEL[v]?.split(' — ')[0] || v;

const POS_OPTIONS = ['noun', 'verb', 'adjective', 'adverb', 'particle', 'interjection', 'pronoun', 'determiner', 'numeral', 'conjunction', 'expression', 'idiom'];

// ============================================================
// HELPERS
// ============================================================
const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const nowISO = () => new Date().toISOString();
const todayKey = () => new Date().toISOString().slice(0, 10);

function createEntry(partial = {}) {
  return {
    id: uuid(),
    type: 'word',          // 'word' | 'child'
    subtype: null,         // null for words; 'phrase' | 'sentence' for children
    parent_id: null,
    hangul: '',
    meaning: '',
    part_of_speech: '',
    formality: '',
    notes: '',
    date_added: nowISO(),
    last_reviewed: null,
    status: 'new',
    srs_interval_days: 0,
    srs_ease_factor: 2.5,
    srs_repetitions: 0,
    srs_next_due: nowISO(),
    tags: [],
    ...partial,
  };
}

function applySM2(item, quality) {
  let ef = item.srs_ease_factor ?? 2.5;
  let interval = item.srs_interval_days ?? 0;
  let reps = item.srs_repetitions ?? 0;
  if (quality >= 3) {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ef));
    reps += 1;
  } else { reps = 0; interval = 1; }
  ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const nextDue = new Date();
  nextDue.setDate(nextDue.getDate() + interval);
  let status = item.status;
  if (reps >= 5 && interval >= 21) status = 'mastered';
  else if (reps >= 3) status = 'reviewing';
  else if (reps >= 1) status = 'learning';
  return {
    ...item,
    srs_ease_factor: Number(ef.toFixed(3)),
    srs_interval_days: interval,
    srs_repetitions: reps,
    srs_next_due: nextDue.toISOString(),
    last_reviewed: nowISO(),
    status,
  };
}

const isDue = (e) => new Date(e.srs_next_due).getTime() <= Date.now();

function parseTags(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input.map(t => String(t).trim()).filter(Boolean);
  return String(input).split(',').map(t => t.trim()).filter(Boolean);
}

// Migrate legacy v1 entries: type='phrase' becomes type='child', subtype='phrase'
function migrateLegacy(entries) {
  return entries.map(e => {
    if (e.type === 'phrase') {
      return { ...e, type: 'child', subtype: 'phrase' };
    }
    if (e.type === 'word' || e.type === 'child') return e;
    // anything weird becomes a word
    return { ...e, type: 'word', subtype: null, parent_id: null };
  });
}

// ============================================================
// INDENTED BULK PARSER
// ============================================================
// Format:
//   word_hangul | meaning | pos | formality | notes | tags
//     p | phrase_hangul | meaning | formality | notes | tags
//     s | sentence_hangul | meaning
//
// Lines starting at column 0 = words. Indented lines starting with
// "p" or "s" followed by " |" are children of the most recent word.
function parseIndentedBulk(text) {
  const lines = text.split('\n');
  const results = []; // { ok: bool, error?: string, entry?: object, lineNum: int }
  let currentWordIdx = null; // index in `results` of most recent word

  lines.forEach((rawLine, i) => {
    const lineNum = i + 1;
    if (!rawLine.trim()) return; // skip blanks

    const indented = /^\s+/.test(rawLine);
    const line = rawLine.trim();

    // Detect child marker: "p |" or "s |" (case-insensitive)
    const childMatch = line.match(/^([ps])\s*\|\s*(.+)$/i);

    if (indented && childMatch) {
      // CHILD line
      if (currentWordIdx === null) {
        results.push({ ok: false, error: 'phrase/sentence has no parent word above', lineNum, raw: rawLine });
        return;
      }
      const subtype = childMatch[1].toLowerCase() === 'p' ? 'phrase' : 'sentence';
      const parts = childMatch[2].split('|').map(p => p.trim());
      const hangul = parts[0];
      if (!hangul) {
        results.push({ ok: false, error: 'missing hangul', lineNum, raw: rawLine });
        return;
      }
      results.push({
        ok: true, lineNum,
        entry: createEntry({
          type: 'child',
          subtype,
          // parent_id filled in after we resolve indices to ids
          _parentResultIdx: currentWordIdx,
          hangul,
          meaning: parts[1] || '',
          formality: parts[2] || '',
          notes: parts[3] || '',
          tags: parseTags(parts[4] || ''),
        }),
      });
    } else if (!indented && line.length > 0) {
      // WORD line — pipe format same as old version
      const parts = line.split('|').map(p => p.trim());
      const hangul = parts[0];
      if (!hangul) {
        results.push({ ok: false, error: 'missing hangul', lineNum, raw: rawLine });
        return;
      }
      const entry = createEntry({
        type: 'word',
        subtype: null,
        parent_id: null,
        hangul,
        meaning: parts[1] || '',
        part_of_speech: parts[2] || '',
        formality: parts[3] || '',
        notes: parts[4] || '',
        tags: parseTags(parts[5] || ''),
      });
      currentWordIdx = results.length;
      results.push({ ok: true, lineNum, entry });
    } else {
      // indented but not a valid child marker — flag it
      results.push({ ok: false, error: 'indented line but no "p |" or "s |" marker', lineNum, raw: rawLine });
    }
  });

  // Resolve parent_id from _parentResultIdx (now that all entries have ids)
  results.forEach(r => {
    if (r.ok && r.entry._parentResultIdx != null) {
      const parent = results[r.entry._parentResultIdx];
      r.entry.parent_id = parent.entry.id;
      delete r.entry._parentResultIdx;
    }
  });

  return results;
}

function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const parseLine = (line) => {
    const out = []; let cur = ''; let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (c === ',' && !inQ) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]).map(h => h.trim().toLowerCase());
  // Build entries preserving original ids if present (to maintain parent links)
  const tempEntries = lines.slice(1).map(line => {
    const cols = parseLine(line);
    const obj = {};
    headers.forEach((h, i) => obj[h] = (cols[i] || '').trim());
    if (!obj.hangul) return null;
    const isChild = obj.type === 'child' || obj.type === 'phrase';
    const subtype = isChild ? (obj.subtype || (obj.type === 'phrase' ? 'phrase' : 'phrase')) : null;
    return createEntry({
      id: obj.id || undefined,
      type: isChild ? 'child' : 'word',
      subtype,
      parent_id: obj.parent_id || null,
      hangul: obj.hangul,
      meaning: obj.meaning,
      part_of_speech: obj.part_of_speech,
      formality: obj.formality,
      notes: obj.notes,
      tags: parseTags(obj.tags),
    });
  }).filter(Boolean);
  return tempEntries;
}

function toCSV(entries) {
  const headers = ['id', 'type', 'subtype', 'parent_id', 'hangul', 'meaning', 'part_of_speech', 'formality', 'notes', 'tags', 'status', 'date_added', 'last_reviewed', 'srs_interval_days', 'srs_repetitions', 'srs_ease_factor'];
  const esc = (v) => {
    if (v == null) return '';
    const s = Array.isArray(v) ? v.join(',') : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...entries.map(e => headers.map(h => esc(e[h])).join(','))].join('\n');
}

function downloadFile(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function computeStreak(entries, meta) {
  const dates = new Set();
  entries.forEach(e => {
    if (e.last_reviewed) dates.add(e.last_reviewed.slice(0, 10));
    if (e.date_added) dates.add(e.date_added.slice(0, 10));
  });
  (meta?.activity_dates || []).forEach(d => dates.add(d));
  if (!dates.size) return 0;
  let streak = 0;
  const cur = new Date();
  for (;;) {
    const key = cur.toISOString().slice(0, 10);
    if (dates.has(key)) { streak++; cur.setDate(cur.getDate() - 1); }
    else if (streak === 0 && key === todayKey()) { cur.setDate(cur.getDate() - 1); continue; }
    else break;
    if (streak > 3650) break;
  }
  return streak;
}

const dateFormat = (iso) => iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';

// ============================================================
// STARTER DATA — seeds on first ever load
// ============================================================
function buildStarterData() {
  const data = [];
  const word = (hangul, meaning, pos, formality, notes, tags, children) => {
    const w = createEntry({ type: 'word', hangul, meaning, part_of_speech: pos, formality, notes, tags });
    data.push(w);
    (children || []).forEach(([sub, h, m, f]) => {
      data.push(createEntry({ type: 'child', subtype: sub, parent_id: w.id, hangul: h, meaning: m, formality: f || '' }));
    });
  };

  // — Greetings & basics —
  word('안녕하세요', 'hello', 'expression', 'polite', 'The standard polite greeting. Literally "are you at peace?"', ['greetings'], [
    ['phrase', '안녕', 'hi (casual)', 'casual'],
    ['phrase', '안녕히 가세요', 'goodbye (to person leaving)', 'polite'],
    ['phrase', '안녕히 계세요', 'goodbye (to person staying)', 'polite'],
    ['sentence', '안녕하세요, 저는 학생이에요', 'Hello, I am a student'],
  ]);
  word('감사합니다', 'thank you', 'expression', 'formal', 'Formal thanks. 감사 is a hanja-based word (感謝).', ['greetings'], [
    ['phrase', '고마워', 'thanks (casual)', 'casual'],
    ['phrase', '고맙습니다', 'thank you (formal, native Korean root)', 'formal'],
    ['sentence', '도와주셔서 감사합니다', 'Thank you for helping me'],
  ]);
  word('네', 'yes', 'interjection', '', 'Also used as a filler/acknowledgment sound, like "uh-huh."', ['basics'], [
    ['phrase', '네, 맞아요', 'yes, that\'s right', 'polite'],
    ['sentence', '네, 알겠습니다', 'Yes, I understand'],
  ]);
  word('아니요', 'no', 'interjection', 'polite', 'Polite "no." Casual form: 아니.', ['basics'], [
    ['phrase', '아니', 'no (casual)', 'casual'],
    ['sentence', '아니요, 괜찮아요', 'No, it\'s okay'],
  ]);

  // — Pronouns —
  word('저', 'I / me (humble)', 'pronoun', 'polite', 'Humble first person. Use in most situations. 나 is casual.', ['pronouns'], [
    ['phrase', '저는', 'as for me (topic)', 'polite'],
    ['phrase', '저도', 'me too', 'polite'],
    ['sentence', '저는 한국어를 공부해요', 'I study Korean'],
  ]);

  // — Core verbs —
  word('하다', 'to do', 'verb', '', 'The most important verb. Attaches to nouns to make verb compounds (공부하다, 운동하다).', ['verbs', 'basics'], [
    ['phrase', '뭐 해요?', 'what are you doing?', 'polite'],
    ['sentence', '지금 뭐 하고 있어요?', 'What are you doing right now?'],
    ['sentence', '숙제를 해야 해요', 'I have to do homework'],
  ]);
  word('가다', 'to go', 'verb', '', 'One of the first verbs to learn. Irregular in some forms.', ['verbs', 'basics'], [
    ['phrase', '같이 가요', 'let\'s go together', 'polite'],
    ['phrase', '가고 싶어요', 'I want to go', 'polite'],
    ['sentence', '학교에 가요', 'I go to school'],
    ['sentence', '내일 서울에 가요', 'I\'m going to Seoul tomorrow'],
  ]);
  word('오다', 'to come', 'verb', '', 'Opposite of 가다. Also used in weather: 비가 오다 (rain comes).', ['verbs', 'basics'], [
    ['phrase', '이리 와', 'come here (casual)', 'casual'],
    ['sentence', '친구가 우리 집에 와요', 'My friend comes to our house'],
  ]);
  word('먹다', 'to eat', 'verb', '', 'Basic verb. Honorific form: 드시다 (used for elders).', ['verbs', 'food'], [
    ['phrase', '밥 먹었어요?', 'have you eaten? (common greeting)', 'polite'],
    ['sentence', '아침을 안 먹었어요', 'I didn\'t eat breakfast'],
    ['sentence', '뭐 먹을까요?', 'What shall we eat?'],
  ]);
  word('마시다', 'to drink', 'verb', '', '', ['verbs', 'food'], [
    ['phrase', '물 마시다', 'to drink water', ''],
    ['sentence', '커피를 마시고 싶어요', 'I want to drink coffee'],
  ]);
  word('보다', 'to see / to watch', 'verb', '', 'Also: to look at, to read (newspaper), to take (a test).', ['verbs', 'basics'], [
    ['phrase', '영화를 보다', 'to watch a movie', ''],
    ['sentence', '어제 드라마를 봤어요', 'I watched a drama yesterday'],
  ]);
  word('공부하다', 'to study', 'verb', '', '공부 (study, noun) + 하다 (to do). A 하다-verb compound.', ['verbs', 'school'], [
    ['phrase', '열심히 공부하다', 'to study hard', ''],
    ['phrase', '공부 잘하다', 'to be good at studying', ''],
    ['sentence', '매일 한국어를 공부해요', 'I study Korean every day'],
  ]);

  // — Core nouns —
  word('사람', 'person / people', 'noun', '', 'Counter for people: 한 명, 두 명, etc.', ['nouns', 'basics'], [
    ['phrase', '좋은 사람', 'a good person', ''],
    ['sentence', '그 사람은 누구예요?', 'Who is that person?'],
  ]);
  word('물', 'water', 'noun', '', '', ['nouns', 'food'], [
    ['sentence', '물 주세요', 'Water, please'],
  ]);
  word('집', 'house / home', 'noun', '', '', ['nouns', 'places'], [
    ['phrase', '우리 집', 'our house / my house', ''],
    ['sentence', '집에 가고 싶어요', 'I want to go home'],
  ]);

  // — Adjectives —
  word('좋다', 'to be good / to like', 'adjective', '', 'Korean adjectives conjugate like verbs. 좋아요 is the polite present form.', ['adjectives', 'basics'], [
    ['phrase', '날씨가 좋다', 'the weather is good', ''],
    ['sentence', '이 노래가 좋아요', 'I like this song'],
  ]);
  word('크다', 'to be big / large', 'adjective', '', '', ['adjectives'], [
    ['sentence', '이 방은 너무 커요', 'This room is too big'],
  ]);

  // — Particles (the hard part!) —
  word('은/는', 'topic marker particle', 'particle', '', 'Marks the topic of the sentence. 은 after consonant, 는 after vowel. Compare with 이/가 (subject marker).', ['particles', 'grammar'], [
    ['sentence', '저는 학생이에요', 'As for me, I am a student'],
    ['sentence', '한국어는 재미있어요', 'Korean (as a topic) is fun'],
  ]);
  word('이/가', 'subject marker particle', 'particle', '', 'Marks the grammatical subject. 이 after consonant, 가 after vowel. Different nuance from 은/는.', ['particles', 'grammar'], [
    ['sentence', '비가 와요', 'It\'s raining (rain is coming)'],
    ['sentence', '누가 왔어요?', 'Who came?'],
  ]);
  word('을/를', 'object marker particle', 'particle', '', 'Marks the direct object. 을 after consonant, 를 after vowel. Often dropped in casual speech.', ['particles', 'grammar'], [
    ['sentence', '커피를 마셔요', 'I drink coffee'],
    ['sentence', '한국어를 배워요', 'I\'m learning Korean'],
  ]);

  return data;
}


// Fisher-Yates shuffle
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ============================================================
// NAV
// ============================================================
const NAV_MAIN = [
  { section: 'DASHBOARD', items: [
    { id: 'today', label: 'Today', emoji: '📅' },
  ]},
  { section: 'LEARN', items: [
    { id: 'vocab',   label: 'Vocabulary', emoji: '📖' },
    { id: 'grammar', label: 'Grammar',    emoji: '📐' },
  ]},
  { section: 'PRACTICE', items: [
    { id: 'practice', label: 'Practice', emoji: '🎴' },
  ]},
  { section: 'RESOURCES', items: [
    { id: 'songs',   label: 'Songs',       emoji: '🎵' },
    { id: 'dramas',  label: 'Dramas',      emoji: '📺' },
    { id: 'writing', label: 'Writing log', emoji: '✍️' },
  ]},
  { section: 'SYSTEM', items: [
    { id: 'tools', label: 'Tools & backup', emoji: '⚙️' },
  ]},
];
const NAV_MORE = [
  { id: 'hanja', label: 'Hanja', emoji: '🈳' },
];

// ============================================================
// MAIN
// ============================================================
export default function KoreanSystem() {
  const [entries, setEntries] = useState([]);
  const [meta, setMeta] = useState({ activity_dates: [], created_at: null });
  const [view, setView] = useState('today');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const saveTimer = useRef(null);
  const isInitialLoad = useRef(true);

  const flash = useCallback((msg, kind = 'default') => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 2400);
  }, []);

  // Load on mount — try v2, fall back to legacy v1 with migration
  useEffect(() => {
    (async () => {
      try {
        let stored = [];
        let loadedFromLegacy = false;
        try {
          const r = await window.storage.get(STORAGE_KEY);
          if (r?.value) stored = JSON.parse(r.value);
        } catch (e) {}
        // If v2 empty, check v1
        if (!stored.length) {
          try {
            const legacy = await window.storage.get(LEGACY_KEY);
            if (legacy?.value) {
              stored = JSON.parse(legacy.value);
              loadedFromLegacy = true;
            }
          } catch (e) {}
        }
        stored = (Array.isArray(stored) ? stored : []).map(e => ({
          type: 'word',
          subtype: null,
          parent_id: null,
          formality: '',
          notes: '',
          ...e,
        }));
        stored = migrateLegacy(stored);

        // Seed starter vocab if completely empty (no v2, no v1)
        if (!stored.length && !loadedFromLegacy) {
          stored = buildStarterData();
        }

        let storedMeta = { activity_dates: [], created_at: nowISO() };
        try {
          const m = await window.storage.get(META_KEY);
          if (m?.value) storedMeta = JSON.parse(m.value);
        } catch (e) {}
        setEntries(stored);
        setMeta(storedMeta);
        if (loadedFromLegacy) {
          flash(`Migrated ${stored.length} entries from v1`, 'success');
        }
      } catch (e) {
        console.error('Load error:', e);
        flash('Could not load data — starting fresh', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [flash]);

  // Debounced save
  useEffect(() => {
    if (loading) return;
    if (isInitialLoad.current) { isInitialLoad.current = false; return; }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try { await window.storage.set(STORAGE_KEY, JSON.stringify(entries)); }
      catch (e) {
        console.error('Save error:', e);
        flash('Save failed — please export your data', 'error');
      }
    }, 350);
    return () => saveTimer.current && clearTimeout(saveTimer.current);
  }, [entries, loading, flash]);

  useEffect(() => {
    if (loading) return;
    (async () => {
      try { await window.storage.set(META_KEY, JSON.stringify(meta)); }
      catch (e) { console.error('Meta save error:', e); }
    })();
  }, [meta, loading]);

  const markActivity = useCallback(() => {
    setMeta(m => {
      const today = todayKey();
      const dates = new Set([...(m.activity_dates || []), today]);
      return { ...m, activity_dates: Array.from(dates).slice(-365) };
    });
  }, []);

  const addEntry = useCallback((entry) => {
    setEntries(prev => [...prev, entry]);
    markActivity();
  }, [markActivity]);

  const addEntries = useCallback((items) => {
    setEntries(prev => [...prev, ...items]);
    markActivity();
  }, [markActivity]);

  const updateEntry = useCallback((id, patch) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, ...patch } : e));
    markActivity();
  }, [markActivity]);

  // Add or update a word along with its children in one operation
  const upsertWordWithChildren = useCallback((word, children) => {
    setEntries(prev => {
      const existing = prev.find(e => e.id === word.id);
      let next;
      if (existing) {
        // Update word, remove old children, add new
        next = prev.filter(e => e.id !== word.id && e.parent_id !== word.id);
        next.push(word);
        children.forEach(c => next.push({ ...c, parent_id: word.id }));
      } else {
        next = [...prev, word];
        children.forEach(c => next.push({ ...c, parent_id: word.id }));
      }
      return next;
    });
    markActivity();
  }, [markActivity]);

  const deleteEntry = useCallback((id) => {
    setEntries(prev => prev.filter(e => e.id !== id && e.parent_id !== id));
    markActivity();
  }, [markActivity]);

  const counts = useMemo(() => ({
    today: entries.filter(isDue).length || null,
    vocab: entries.filter(e => e.type === 'word').length,
    practice: entries.filter(isDue).length || null,
  }), [entries]);

  const navigate = (id) => { setView(id); setSidebarOpen(false); };

  if (loading) {
    return (
      <div className="ks-root" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <style>{styles}</style>
        <div style={{ color: 'var(--text-3)', fontSize: 14 }}>loading…</div>
      </div>
    );
  }

  return (
    <div className="ks-root">
      <style>{styles}</style>

      <button className="ks-sidebar-toggle" onClick={() => setSidebarOpen(o => !o)} aria-label="Menu">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </button>

      <Sidebar
        view={view} onNavigate={navigate} counts={counts}
        open={sidebarOpen}
        showMore={showMore} setShowMore={setShowMore}
      />

      <main className="ks-main">
        <div className="ks-main-inner">
          {view === 'today'    && <Today entries={entries} meta={meta} setView={navigate} />}
          {view === 'vocab'    && <Vocabulary entries={entries} onAdd={addEntry} onAddMany={addEntries} onUpdate={updateEntry} onDelete={deleteEntry} onUpsertWithChildren={upsertWordWithChildren} flash={flash} />}
          {view === 'grammar'  && <Placeholder title="Grammar" emoji="📐" desc="A log of grammar structures with examples, common mistakes, and your confidence level. Coming soon." />}
          {view === 'hanja'    && <Placeholder title="Hanja" emoji="🈳" desc="Chinese-character roots used in Korean. Grouping vocab by shared hanja becomes valuable at intermediate level — for now, focus on vocab and grammar." />}
          {view === 'practice' && <Practice entries={entries} onUpdate={updateEntry} />}
          {view === 'songs'    && <Placeholder title="Songs" emoji="🎵" desc="Lyrics, line-by-line breakdowns, and key vocabulary from K-pop songs you're studying." />}
          {view === 'dramas'   && <Placeholder title="Dramas" emoji="📺" desc="Scene notes — slang, casual register, sentence-ending nuances from K-dramas." />}
          {view === 'writing'  && <Placeholder title="Writing log" emoji="✍️" desc="Your written entries with Claude's corrections so you can see your progress over time." />}
          {view === 'tools'    && <Tools entries={entries} onAddMany={addEntries} flash={flash} setEntries={setEntries} />}
        </div>
      </main>

      {toast && <div className={`ks-toast ${toast.kind}`}>{toast.msg}</div>}
    </div>
  );
}

// ============================================================
// SIDEBAR
// ============================================================
function Sidebar({ view, onNavigate, counts, open, showMore, setShowMore }) {
  return (
    <aside className={`ks-sidebar ${open ? 'open' : ''}`}>
      <div className="ks-sidebar-header">
        <span className="ks-kr accent">한국어</span> system
      </div>
      {NAV_MAIN.map(group => (
        <div key={group.section}>
          <div className="ks-section-label">{group.section}</div>
          {group.items.map(item => (
            <button key={item.id} className={`ks-nav-item ${view === item.id ? 'active' : ''}`} onClick={() => onNavigate(item.id)}>
              <span className="ks-nav-emoji">{item.emoji}</span>
              <span>{item.label}</span>
              {counts[item.id] ? <span className="ks-nav-count">{counts[item.id]}</span> : null}
            </button>
          ))}
        </div>
      ))}
      <div>
        <div className="ks-section-label">
          MORE
          <button className="ks-section-toggle" onClick={() => setShowMore(s => !s)}>
            {showMore ? '▾' : '▸'}
          </button>
        </div>
        {showMore && NAV_MORE.map(item => (
          <button key={item.id} className={`ks-nav-item ${view === item.id ? 'active' : ''}`} onClick={() => onNavigate(item.id)}>
            <span className="ks-nav-emoji">{item.emoji}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

// ============================================================
// PAGE HEADER
// ============================================================
function PageHeader({ title, subtitle, right }) {
  return (
    <div className="ks-page-header">
      <div>
        <h1 className="ks-page-title">
          {title}
        </h1>
        {subtitle && <div className="ks-page-subtitle">{subtitle}</div>}
      </div>
      {right}
    </div>
  );
}

function Stat({ num, label, accent }) {
  return (
    <div className="ks-stat">
      <div className="ks-stat-num" style={accent ? { color: 'var(--accent)' } : {}}>{num}</div>
      <div className="ks-stat-label">{label}</div>
    </div>
  );
}

// ============================================================
// TODAY
// ============================================================
function Today({ entries, meta, setView }) {
  const stats = useMemo(() => {
    const byStatus = { new: 0, learning: 0, reviewing: 0, mastered: 0 };
    let due = 0, weekAdded = 0;
    const weekAgo = Date.now() - 7 * 86400000;
    entries.forEach(e => {
      byStatus[e.status] = (byStatus[e.status] || 0) + 1;
      if (isDue(e)) due++;
      if (new Date(e.date_added).getTime() > weekAgo) weekAdded++;
    });
    return { byStatus, due, weekAdded };
  }, [entries]);

  const streak = useMemo(() => computeStreak(entries, meta), [entries, meta]);
  const dueList = useMemo(() => entries.filter(isDue).slice(0, 6), [entries]);
  const total = entries.length || 1;
  const pctMastered = Math.round((stats.byStatus.mastered / total) * 100);
  const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });

  if (!entries.length) {
    return (
      <>
        <PageHeader title="Today" />
        <div className="ks-card ks-empty" style={{ padding: '80px 24px' }}>
          <div className="ks-display ks-kr" style={{ fontSize: 56, color: 'var(--accent)', marginBottom: 8, fontWeight: 300 }}>시작</div>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 4px' }}>Begin your journey</p>
          <p style={{ color: 'var(--text-3)', margin: '0 0 24px' }}>Add your first word to get started.</p>
          <button className="ks-btn" onClick={() => setView('vocab')}>Go to Vocabulary</button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Today" subtitle={todayStr} />

      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', marginBottom: 16 }}>
        <Stat num={entries.length} label="Total entries" />
        <Stat num={stats.due} label="Due for review" accent={stats.due > 0} />
        <Stat num={stats.weekAdded} label="Added this week" />
        <Stat num={streak} label="Day streak" />
      </div>

      <div className="ks-card" style={{ padding: 22, marginBottom: 16 }}>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Progress overview</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{pctMastered}% mastered · {stats.byStatus.mastered} of {entries.length}</div>
        </div>
        <div className="ks-progress" style={{ marginBottom: 18 }}>
          <div className="ks-progress-bar" style={{ width: `${pctMastered}%`, background: 'var(--green)' }} />
        </div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {['new', 'learning', 'reviewing', 'mastered'].map(s => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={`ks-pill ks-pill-${s}`}>{s}</span>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{stats.byStatus[s] || 0}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="ks-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
        <div style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Due for review</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{stats.due} {stats.due === 1 ? 'entry' : 'entries'}</div>
          </div>
          {stats.due > 0 && <button className="ks-btn" onClick={() => setView('practice')}>Start review</button>}
        </div>
        <div className="ks-divider" />
        {dueList.length === 0 ? (
          <div style={{ padding: '32px 22px', textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
            All caught up — nothing due right now.
          </div>
        ) : dueList.map((e, i) => (
          <div key={e.id} className="ks-word-row">
            <span className="ks-num">{String(i + 1).padStart(2, '0')}</span>
            <span className={`ks-accent-bar ${e.status}`} />
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', minWidth: 0 }}>
              <span className={`ks-row-hangul ${e.type === 'child' ? 'child' : ''}`}>{e.hangul}</span>
              <span style={{ fontSize: 14, color: 'var(--text-2)', flex: 1, minWidth: 0 }}>{e.meaning}</span>
            </div>
            <span className={`ks-type-pill ${e.type === 'child' ? e.subtype : 'word'}`}>{e.type === 'child' ? e.subtype : 'word'}</span>
            <span className={`ks-pill ks-pill-${e.status}`}>{e.status}</span>
          </div>
        ))}
      </div>
    </>
  );
}

// ============================================================
// VOCABULARY (parent component)
// ============================================================
function Vocabulary({ entries, onAdd, onAddMany, onUpdate, onDelete, onUpsertWithChildren, flash }) {
  const [tab, setTab] = useState('browse');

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
        <button className={`ks-tab ${tab === 'browse' ? 'active' : ''}`} onClick={() => setTab('browse')}>📚 Browse</button>
        <button className={`ks-tab ${tab === 'add' ? 'active' : ''}`} onClick={() => setTab('add')}>＋ Add word</button>
        <button className={`ks-tab ${tab === 'bulk' ? 'active' : ''}`} onClick={() => setTab('bulk')}>⚡ Bulk paste</button>
      </div>

      {tab === 'browse' && (
        <Browse
          topLevel={topLevel}
          childrenByParent={childrenByParent}
          onUpsertWithChildren={onUpsertWithChildren}
          onDelete={onDelete}
          flash={flash}
        />
      )}
      {tab === 'add' && (
        <WordForm
          onSave={(word, children) => {
            onUpsertWithChildren(word, children);
            flash(`Added "${word.hangul}"${children.length ? ` + ${children.length} children` : ''}`, 'success');
            setTab('browse');
          }}
        />
      )}
      {tab === 'bulk' && (
        <BulkPaste onImport={(items) => { onAddMany(items); flash(`Imported ${items.length}`, 'success'); setTab('browse'); }} />
      )}
    </>
  );
}

// ============================================================
// WORD FORM (add/edit a word + its phrases + its sentences)
// ============================================================
function WordForm({ existing, onSave, onCancel }) {
  const isEdit = !!existing?.word;
  const [hangul, setHangul] = useState(existing?.word?.hangul || '');
  const [meaning, setMeaning] = useState(existing?.word?.meaning || '');
  const [pos, setPos] = useState(existing?.word?.part_of_speech || '');
  const [formality, setFormality] = useState(existing?.word?.formality || '');
  const [notes, setNotes] = useState(existing?.word?.notes || '');
  const [tagsStr, setTagsStr] = useState((existing?.word?.tags || []).join(', '));

  // children: each = { id?, subtype, hangul, meaning, formality?, notes?, tags?, _existing? }
  const initChildren = (existing?.children || []).map(c => ({
    id: c.id, subtype: c.subtype, hangul: c.hangul, meaning: c.meaning,
    formality: c.formality || '', notes: c.notes || '',
    tags: (c.tags || []).join(', '), _existing: c,
  }));
  const [phrases, setPhrases] = useState(initChildren.filter(c => c.subtype === 'phrase'));
  const [sentences, setSentences] = useState(initChildren.filter(c => c.subtype === 'sentence'));

  const addPhrase = () => setPhrases(arr => [...arr, { subtype: 'phrase', hangul: '', meaning: '', formality: '', notes: '', tags: '' }]);
  const addSentence = () => setSentences(arr => [...arr, { subtype: 'sentence', hangul: '', meaning: '', formality: '', notes: '', tags: '' }]);
  const updPhrase = (i, patch) => setPhrases(arr => arr.map((c, j) => j === i ? { ...c, ...patch } : c));
  const updSentence = (i, patch) => setSentences(arr => arr.map((c, j) => j === i ? { ...c, ...patch } : c));
  const delPhrase = (i) => setPhrases(arr => arr.filter((_, j) => j !== i));
  const delSentence = (i) => setSentences(arr => arr.filter((_, j) => j !== i));

  const save = () => {
    if (!hangul.trim()) return;
    const word = isEdit
      ? { ...existing.word, hangul: hangul.trim(), meaning: meaning.trim(), part_of_speech: pos, formality, notes: notes.trim(), tags: parseTags(tagsStr) }
      : createEntry({ type: 'word', subtype: null, parent_id: null, hangul: hangul.trim(), meaning: meaning.trim(), part_of_speech: pos, formality, notes: notes.trim(), tags: parseTags(tagsStr) });

    const buildChild = (c) => {
      if (!c.hangul.trim()) return null;
      const base = c._existing
        ? { ...c._existing }
        : createEntry({ type: 'child', subtype: c.subtype, parent_id: word.id });
      return {
        ...base,
        type: 'child',
        subtype: c.subtype,
        parent_id: word.id,
        hangul: c.hangul.trim(),
        meaning: c.meaning.trim(),
        formality: c.formality || '',
        notes: c.notes?.trim() || '',
        tags: parseTags(c.tags),
      };
    };

    const children = [...phrases, ...sentences].map(buildChild).filter(Boolean);
    onSave(word, children);
  };

  return (
    <div className="ks-card" style={{ padding: 28 }}>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: '1fr 1fr' }}>
        <Field label="Hangul">
          <input className="ks-input ks-kr-input" value={hangul} onChange={e => setHangul(e.target.value)} placeholder="단어" lang="ko" />
        </Field>
        <Field label="Meaning (English)">
          <input className="ks-input" value={meaning} onChange={e => setMeaning(e.target.value)} placeholder="word" />
        </Field>
        <Field label="Part of speech">
          <select className="ks-select" value={pos} onChange={e => setPos(e.target.value)}>
            <option value="">—</option>
            {POS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Formality">
          <select className="ks-select" value={formality} onChange={e => setFormality(e.target.value)}>
            {FORMALITY_OPTIONS.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
          </select>
        </Field>
      </div>
      <div style={{ marginTop: 14 }}>
        <Field label="Notes (nuance, usage warnings, hanja, etc.)">
          <textarea className="ks-textarea" value={notes} onChange={e => setNotes(e.target.value)} />
        </Field>
      </div>
      <div style={{ marginTop: 14 }}>
        <Field label="Tags (comma-separated)">
          <input className="ks-input" value={tagsStr} onChange={e => setTagsStr(e.target.value)} placeholder="basics, verb, food" />
        </Field>
      </div>

      {/* PHRASES */}
      <div className="ks-children-section">
        <div className="ks-children-header">
          <div className="title">Attached phrases ({phrases.length})</div>
          <button className="ks-btn-mini" onClick={addPhrase}>+ Add phrase</button>
        </div>
        {phrases.length === 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-3)', fontStyle: 'italic' }}>
            Short idiomatic units that use this word. E.g. "공부 잘하다 — to be good at studying" for 공부하다.
          </div>
        )}
        {phrases.map((c, i) => (
          <div key={i} className="ks-child-edit">
            <input className="kr-input" placeholder="hangul" value={c.hangul} onChange={e => updPhrase(i, { hangul: e.target.value })} lang="ko" />
            <input placeholder="meaning" value={c.meaning} onChange={e => updPhrase(i, { meaning: e.target.value })} />
            <button className="del" onClick={() => delPhrase(i)} title="Remove">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        ))}
      </div>

      {/* SENTENCES */}
      <div className="ks-children-section">
        <div className="ks-children-header">
          <div className="title">Example sentences ({sentences.length})</div>
          <button className="ks-btn-mini" onClick={addSentence}>+ Add sentence</button>
        </div>
        {sentences.length === 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-3)', fontStyle: 'italic' }}>
            Full example sentences that demonstrate the word in context. These become their own flashcards.
          </div>
        )}
        {sentences.map((c, i) => (
          <div key={i} className="ks-child-edit">
            <input className="kr-input" placeholder="hangul (sentence)" value={c.hangul} onChange={e => updSentence(i, { hangul: e.target.value })} lang="ko" />
            <input placeholder="english translation" value={c.meaning} onChange={e => updSentence(i, { meaning: e.target.value })} />
            <button className="del" onClick={() => delSentence(i)} title="Remove">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
        <button className="ks-btn" onClick={save} disabled={!hangul.trim()}>{isEdit ? 'Save changes' : 'Save word'}</button>
        {onCancel && <button className="ks-btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return <div><label className="ks-label">{label}</label>{children}</div>;
}

// ============================================================
// BULK PASTE (indented format)
// ============================================================
function BulkPaste({ onImport }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);

  const refresh = (t) => {
    setText(t);
    setResults(t.trim() ? parseIndentedBulk(t) : []);
  };

  const example = `공부하다 | to study | verb | | | basics, verb
  p | 공부 잘하다 | to be good at studying
  p | 열심히 공부하다 | to study hard
  s | 저는 한국어를 공부해요 | I study Korean
  s | 매일 공부하는 것이 중요해요 | studying every day is important
오랜만 | long time | noun | | | greetings
  p | 오랜만이에요 | it's been a while | polite`;

  const validEntries = results.filter(r => r.ok).map(r => r.entry);
  const errors = results.filter(r => !r.ok);

  const doImport = () => {
    if (!validEntries.length) return;
    onImport(validEntries);
    setText(''); setResults([]);
  };

  return (
    <div className="ks-card" style={{ padding: 28 }}>
      <Field label="Paste — words at column 0, indent children with &quot;p |&quot; (phrase) or &quot;s |&quot; (sentence)">
        <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8, fontFamily: 'monospace', lineHeight: 1.6 }}>
          word: <code>hangul | meaning | pos | formality | notes | tags</code><br/>
          phrase: <code>&nbsp;&nbsp;p | hangul | meaning | formality | notes | tags</code><br/>
          sentence: <code>&nbsp;&nbsp;s | hangul | english</code>
        </div>
        <textarea
          className="ks-textarea"
          style={{ minHeight: 240, fontSize: 14, fontFamily: 'JetBrains Mono, ui-monospace, monospace' }}
          value={text}
          onChange={e => refresh(e.target.value)}
          placeholder={example}
          lang="ko"
          spellCheck={false}
        />
      </Field>

      {results.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div className="ks-label">
            Preview · {validEntries.length} valid {errors.length ? ` · ${errors.length} error${errors.length === 1 ? '' : 's'}` : ''}
          </div>
          <div className="ks-card-flat" style={{ maxHeight: 320, overflowY: 'auto', marginTop: 8 }}>
            {results.map((r, i) => {
              if (!r.ok) {
                return (
                  <div key={i} style={{ padding: '10px 14px', background: 'var(--red-soft)', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <span style={{ color: 'var(--red)', fontWeight: 600 }}>line {r.lineNum}:</span>{' '}
                    <span style={{ color: 'var(--text-2)' }}>{r.error}</span>{' '}
                    <code style={{ color: 'var(--text-3)' }}>{r.raw?.trim()}</code>
                  </div>
                );
              }
              const e = r.entry;
              const isChild = e.type === 'child';
              if (isChild) {
                return (
                  <div key={i} className="ks-child-row">
                    <span className="ks-num">L{r.lineNum}</span>
                    <span className="ks-child-tree">↳</span>
                    <span className="ks-accent-bar new" />
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
                      <span className="ks-row-hangul child">{e.hangul}</span>
                      <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{e.meaning}</span>
                    </div>
                    <span className={`ks-type-pill ${e.subtype}`}>{e.subtype}</span>
                    <span />
                  </div>
                );
              }
              return (
                <div key={i} className="ks-word-row">
                  <span className="ks-num">L{r.lineNum}</span>
                  <span className="ks-accent-bar new" />
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', minWidth: 0 }}>
                    <span className="ks-row-hangul">{e.hangul}</span>
                    <span style={{ fontSize: 14, color: 'var(--text-2)' }}>{e.meaning}</span>
                  </div>
                  <span className="ks-type-pill word">word</span>
                  {e.formality && <span className="ks-formality">{FORMALITY_SHORT(e.formality)}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
        <button className="ks-btn" onClick={doImport} disabled={!validEntries.length}>
          Import {validEntries.length || ''}
        </button>
        <button className="ks-btn-ghost" onClick={() => { setText(''); setResults([]); }}>Clear</button>
      </div>
    </div>
  );
}

// ============================================================
// BROWSE
// ============================================================
function Browse({ topLevel, childrenByParent, onUpsertWithChildren, onDelete, flash }) {
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [posFilter, setPosFilter] = useState('all');
  const [formalityFilter, setFormalityFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [expanded, setExpanded] = useState({}); // id -> bool

  const allTags = useMemo(() => {
    const set = new Set();
    topLevel.forEach(e => (e.tags || []).forEach(t => set.add(t)));
    return Array.from(set).sort();
  }, [topLevel]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    let out = topLevel.filter(e => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (posFilter !== 'all' && e.part_of_speech !== posFilter) return false;
      if (formalityFilter !== 'all' && e.formality !== formalityFilter) return false;
      if (tagFilter !== 'all' && !(e.tags || []).includes(tagFilter)) return false;
      if (!qq) return true;
      const children = childrenByParent[e.id] || [];
      const matchSelf = e.hangul.toLowerCase().includes(qq)
        || e.meaning.toLowerCase().includes(qq)
        || (e.tags || []).some(t => t.toLowerCase().includes(qq))
        || (e.notes || '').toLowerCase().includes(qq);
      const matchChild = children.some(c => c.hangul.toLowerCase().includes(qq) || c.meaning.toLowerCase().includes(qq));
      return matchSelf || matchChild;
    });
    if (sortBy === 'recent') out.sort((a, b) => new Date(b.date_added) - new Date(a.date_added));
    if (sortBy === 'oldest') out.sort((a, b) => new Date(a.date_added) - new Date(b.date_added));
    if (sortBy === 'hangul') out.sort((a, b) => a.hangul.localeCompare(b.hangul, 'ko'));
    if (sortBy === 'due') out.sort((a, b) => new Date(a.srs_next_due) - new Date(b.srs_next_due));
    return out;
  }, [topLevel, childrenByParent, q, statusFilter, posFilter, formalityFilter, tagFilter, sortBy]);

  const activeFilterCount = [statusFilter, posFilter, formalityFilter, tagFilter].filter(v => v !== 'all').length;
  const clearFilters = () => {
    setStatusFilter('all'); setPosFilter('all'); setFormalityFilter('all'); setTagFilter('all');
  };

  const toggleExpand = (id) => setExpanded(e => ({ ...e, [id]: !e[id] }));

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <input className="ks-input ks-search" style={{ flex: 1, minWidth: 240 }} placeholder="Search hangul, meaning, tags, notes…" value={q} onChange={e => setQ(e.target.value)} />
        <button className="ks-btn-ghost" onClick={() => setShowFilters(s => !s)} style={activeFilterCount > 0 ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : {}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          Filters {activeFilterCount > 0 && `· ${activeFilterCount}`}
        </button>
        <select className="ks-select" style={{ width: 'auto' }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="recent">Most recent</option>
          <option value="oldest">Oldest first</option>
          <option value="hangul">Hangul A–Z</option>
          <option value="due">Due soonest</option>
        </select>
      </div>

      {showFilters && (
        <div className="ks-card-flat" style={{ padding: 16, marginBottom: 12 }}>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
            <div>
              <label className="ks-label">Status</label>
              <select className="ks-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="all">All</option>
                <option value="new">New</option>
                <option value="learning">Learning</option>
                <option value="reviewing">Reviewing</option>
                <option value="mastered">Mastered</option>
              </select>
            </div>
            <div>
              <label className="ks-label">Part of speech</label>
              <select className="ks-select" value={posFilter} onChange={e => setPosFilter(e.target.value)}>
                <option value="all">All</option>
                {POS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="ks-label">Formality</label>
              <select className="ks-select" value={formalityFilter} onChange={e => setFormalityFilter(e.target.value)}>
                <option value="all">All</option>
                {FORMALITY_OPTIONS.filter(o => o.v).map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="ks-label">Tag</label>
              <select className="ks-select" value={tagFilter} onChange={e => setTagFilter(e.target.value)}>
                <option value="all">All</option>
                {allTags.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          {activeFilterCount > 0 && (
            <button className="ks-btn-mini" style={{ marginTop: 12 }} onClick={clearFilters}>Clear filters</button>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          {topLevel.length === 0 ? 'No words yet. Add your first one above.' : 'No words match your filters.'}
        </div>
      ) : (
        <div className="ks-card" style={{ overflow: 'hidden' }}>
          {filtered.map((e, i) => {
            const children = childrenByParent[e.id] || [];
            const isOpen = expanded[e.id];
            return (
              <React.Fragment key={e.id}>
                <div className="ks-word-row">
                  <span className="ks-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`ks-accent-bar ${e.status}`} />
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', minWidth: 0 }}>
                    <span className="ks-row-hangul">{e.hangul}</span>
                    <span style={{ fontSize: 14, color: 'var(--text-2)', flex: 1, minWidth: 0 }}>{e.meaning}</span>
                    {e.part_of_speech && <span style={{ fontSize: 11, color: 'var(--text-3)', fontStyle: 'italic' }}>{e.part_of_speech}</span>}
                    {e.formality && <span className="ks-formality">{FORMALITY_SHORT(e.formality)}</span>}
                    {(e.tags || []).slice(0, 3).map(t => <span key={t} className="ks-tag">{t}</span>)}
                  </div>
                  <span className={`ks-pill ks-pill-${e.status}`}>{e.status}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {children.length > 0 && (
                      <button className="ks-btn-icon" onClick={() => toggleExpand(e.id)} title={isOpen ? 'Collapse' : 'Expand'}>
                        <span style={{ fontSize: 11 }}>{isOpen ? '▾' : '▸'}</span>
                        <span style={{ fontSize: 11, marginLeft: 2 }}>{children.length}</span>
                      </button>
                    )}
                    <button className="ks-btn-icon" onClick={() => setEditing({ word: e, children })} title="Edit">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </button>
                    <button className="ks-btn-icon" onClick={() => setConfirmDel(e)} title="Delete" style={{ color: 'var(--red)' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>
                    </button>
                  </div>
                </div>
                {isOpen && children.map(c => (
                  <div key={c.id} className="ks-child-row">
                    <span className="ks-num"></span>
                    <span className="ks-child-tree">↳</span>
                    <span className={`ks-accent-bar ${c.status}`} />
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
                      <span className="ks-row-hangul child">{c.hangul}</span>
                      <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{c.meaning}</span>
                      {c.formality && <span className="ks-formality">{FORMALITY_SHORT(c.formality)}</span>}
                    </div>
                    <span className={`ks-type-pill ${c.subtype}`}>{c.subtype}</span>
                    <span className={`ks-pill ks-pill-${c.status}`}>{c.status}</span>
                  </div>
                ))}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="ks-modal-bg" onClick={(e) => e.target.classList.contains('ks-modal-bg') && setEditing(null)}>
          <div className="ks-modal">
            <h2 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 700 }}>Edit word</h2>
            <WordForm
              existing={editing}
              onSave={(word, children) => {
                onUpsertWithChildren(word, children);
                flash('Saved', 'success');
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}

      {confirmDel && (
        <div className="ks-modal-bg" onClick={(e) => e.target.classList.contains('ks-modal-bg') && setConfirmDel(null)}>
          <div className="ks-modal" style={{ maxWidth: 420, textAlign: 'center', padding: 28 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Delete this word?</div>
            <div className="ks-kr" style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>{confirmDel.hangul}</div>
            <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 4 }}>{confirmDel.meaning}</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 20 }}>
              {(childrenByParent[confirmDel.id] || []).length} attached phrases/sentences will also be deleted.
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="ks-btn-danger" onClick={() => { onDelete(confirmDel.id); flash('Deleted', 'success'); setConfirmDel(null); }}>Yes, delete</button>
              <button className="ks-btn-ghost" onClick={() => setConfirmDel(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// PRACTICE — landing page + 4 modes
// ============================================================
function Practice({ entries, onUpdate }) {
  const [mode, setMode] = useState(null); // null | 'srs' | 'review' | 'match' | 'test'
  const [sessionItems, setSessionItems] = useState(null);

  const dueCount = useMemo(() => entries.filter(isDue).length, [entries]);

  if (!entries.length) {
    return (
      <>
        <PageHeader title="Practice" />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          No entries to practice yet. Add some vocabulary first.
        </div>
      </>
    );
  }

  // Active session
  if (sessionItems && mode) {
    const back = () => { setMode(null); setSessionItems(null); };
    if (mode === 'srs' || mode === 'review') {
      return <FlashcardsSession items={sessionItems} mode={mode} onUpdate={onUpdate} onExit={back} />;
    }
    if (mode === 'match') {
      return <MatchSession items={sessionItems} onExit={back} />;
    }
    if (mode === 'test') {
      return <TestSession items={sessionItems} allItems={entries} onExit={back} />;
    }
  }

  // Setup screen for a chosen mode
  if (mode) {
    return (
      <SessionSetup
        mode={mode}
        entries={entries}
        onStart={(items) => setSessionItems(items)}
        onBack={() => setMode(null)}
      />
    );
  }

  // Landing — choose mode
  return (
    <>
      <PageHeader title="Practice" subtitle="Choose how you want to study" />
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <button className="ks-mode-card" onClick={() => setMode('srs')}>
          <span className="emoji">🎯</span>
          <div className="title">SRS Flashcards</div>
          <div className="desc">Spaced repetition. Only items due today. Smart scheduling.</div>
          <div className="meta">{dueCount} due now</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('review')}>
          <span className="emoji">🎴</span>
          <div className="title">Free flashcards</div>
          <div className="desc">Drill any items you choose. No SRS state changes.</div>
          <div className="meta">your filter</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('match')}>
          <span className="emoji">🧩</span>
          <div className="title">Match</div>
          <div className="desc">Pair Korean with English. Timed recognition drill.</div>
          <div className="meta">6 pairs per round</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('test')}>
          <span className="emoji">📝</span>
          <div className="title">Test</div>
          <div className="desc">Mixed question types: multiple choice, type-the-answer, true/false.</div>
          <div className="meta">graded at the end</div>
        </button>
      </div>
    </>
  );
}

// ============================================================
// SESSION SETUP (per-session config screen)
// ============================================================
function SessionSetup({ mode, entries, onStart, onBack }) {
  const [incWords, setIncWords] = useState(true);
  const [incPhrases, setIncPhrases] = useState(true);
  const [incSentences, setIncSentences] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [count, setCount] = useState(20);

  const allTags = useMemo(() => {
    const set = new Set();
    entries.forEach(e => (e.tags || []).forEach(t => set.add(t)));
    return Array.from(set).sort();
  }, [entries]);

  const pool = useMemo(() => {
    return entries.filter(e => {
      // Include/exclude by type
      if (e.type === 'word' && !incWords) return false;
      if (e.type === 'child' && e.subtype === 'phrase' && !incPhrases) return false;
      if (e.type === 'child' && e.subtype === 'sentence' && !incSentences) return false;
      // SRS mode: only due
      if (mode === 'srs' && !isDue(e)) return false;
      // Filters
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (tagFilter !== 'all' && !(e.tags || []).includes(tagFilter)) return false;
      // Needs meaning to be useful
      if (!e.meaning?.trim()) return false;
      return true;
    });
  }, [entries, mode, incWords, incPhrases, incSentences, statusFilter, tagFilter]);

  const modeTitle = { srs: 'SRS Flashcards', review: 'Free flashcards', match: 'Match', test: 'Test' }[mode];
  const minNeeded = mode === 'match' ? 6 : mode === 'test' ? 4 : 1;
  const canStart = pool.length >= minNeeded;

  const start = () => {
    let items = shuffle(pool);
    if (mode === 'srs') {
      // For SRS, don't shuffle aggressively — keep due-order. Take all due (no limit).
      items = pool;
    } else {
      items = items.slice(0, count);
    }
    onStart(items);
  };

  return (
    <>
      <PageHeader
        title={modeTitle}
        subtitle="Configure your session"
        right={<button className="ks-btn-ghost" onClick={onBack}>← Back</button>}
      />

      <div className="ks-card" style={{ padding: 28 }}>
        <div style={{ marginBottom: 22 }}>
          <div className="ks-label">Include</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label className="ks-check">
              <input type="checkbox" checked={incWords} onChange={e => setIncWords(e.target.checked)} />
              <span className="ks-check-box" />
              Words <span style={{ color: 'var(--text-3)', fontWeight: 400, marginLeft: 4 }}>· {entries.filter(e => e.type === 'word').length}</span>
            </label>
            <label className="ks-check">
              <input type="checkbox" checked={incPhrases} onChange={e => setIncPhrases(e.target.checked)} />
              <span className="ks-check-box" />
              Phrases <span style={{ color: 'var(--text-3)', fontWeight: 400, marginLeft: 4 }}>· {entries.filter(e => e.subtype === 'phrase').length}</span>
            </label>
            <label className="ks-check">
              <input type="checkbox" checked={incSentences} onChange={e => setIncSentences(e.target.checked)} />
              <span className="ks-check-box" />
              Sentences <span style={{ color: 'var(--text-3)', fontWeight: 400, marginLeft: 4 }}>· {entries.filter(e => e.subtype === 'sentence').length}</span>
            </label>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', marginBottom: 22 }}>
          <Field label="Status">
            <select className="ks-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All</option>
              <option value="new">New</option>
              <option value="learning">Learning</option>
              <option value="reviewing">Reviewing</option>
              <option value="mastered">Mastered</option>
            </select>
          </Field>
          <Field label="Tag">
            <select className="ks-select" value={tagFilter} onChange={e => setTagFilter(e.target.value)}>
              <option value="all">All</option>
              {allTags.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          {mode !== 'srs' && (
            <Field label="Count">
              <select className="ks-select" value={count} onChange={e => setCount(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
                <option value={9999}>All</option>
              </select>
            </Field>
          )}
        </div>

        <div style={{ padding: '14px 16px', background: 'var(--surface-2)', borderRadius: 10, marginBottom: 18 }}>
          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
            <strong>{pool.length}</strong> item{pool.length === 1 ? '' : 's'} match your filter
            {!canStart && pool.length > 0 && <span style={{ color: 'var(--red)' }}> · need at least {minNeeded} for this mode</span>}
          </div>
        </div>

        <button className="ks-btn" onClick={start} disabled={!canStart}>Start session</button>
      </div>
    </>
  );
}

// ============================================================
// FLASHCARDS SESSION (handles both 'srs' and 'review' modes)
// ============================================================
function FlashcardsSession({ items, mode, onUpdate, onExit }) {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [direction, setDirection] = useState('kr_to_en');
  const [initialSize] = useState(items.length);
  const [queue, setQueue] = useState(items);

  if (idx >= queue.length) {
    return (
      <>
        <PageHeader title={mode === 'srs' ? 'SRS Flashcards' : 'Free flashcards'} right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <div className="ks-display ks-kr" style={{ fontSize: 48, color: 'var(--accent)', marginBottom: 8, fontWeight: 300 }}>완료</div>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 4px' }}>Session complete</p>
          <p style={{ color: 'var(--text-3)', margin: '0 0 24px' }}>You reviewed {initialSize} {initialSize === 1 ? 'item' : 'items'}.</p>
          <button className="ks-btn" onClick={onExit}>Back to practice</button>
        </div>
      </>
    );
  }

  const current = queue[idx];

  const grade = (q) => {
    if (mode === 'srs') {
      const updated = applySM2(current, q);
      onUpdate(current.id, updated);
    }
    // For 'review' mode, missed items get re-queued at the end
    if (mode === 'review' && q < 3) {
      setQueue(qu => [...qu, current]);
    }
    setRevealed(false);
    setIdx(i => i + 1);
  };

  const subtypeLabel = current.type === 'child' ? current.subtype : 'word';

  return (
    <>
      <PageHeader title={mode === 'srs' ? 'SRS Flashcards' : 'Free flashcards'} right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {initialSize}</span>
          <span className={`ks-type-pill ${subtypeLabel}`}>{subtypeLabel}</span>
        </div>
        <select className="ks-select" style={{ width: 'auto', fontSize: 12, padding: '6px 12px' }} value={direction} onChange={e => setDirection(e.target.value)}>
          <option value="kr_to_en">한국어 → English</option>
          <option value="en_to_kr">English → 한국어</option>
        </select>
      </div>
      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${Math.round((idx / initialSize) * 100)}%` }} />
      </div>

      <div className="ks-flash" onClick={() => setRevealed(true)}>
        {direction === 'kr_to_en' ? (
          <>
            <div className="ks-kr" style={{ fontSize: current.type === 'child' ? 32 : 56, fontWeight: 600, lineHeight: 1.3, letterSpacing: '-0.01em', maxWidth: 720 }}>{current.hangul}</div>
            {revealed && (
              <>
                <div style={{ height: 1, background: 'var(--border)', width: 60, margin: '24px 0 18px' }} />
                <div style={{ fontSize: 20, fontWeight: 500 }}>{current.meaning}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {current.part_of_speech && <span style={{ fontSize: 11, color: 'var(--text-3)', fontStyle: 'italic' }}>{current.part_of_speech}</span>}
                  {current.formality && <span className="ks-formality">{FORMALITY_SHORT(current.formality)}</span>}
                </div>
                {current.notes && <div style={{ marginTop: 14, color: 'var(--text-3)', fontSize: 13, fontStyle: 'italic', maxWidth: 480, whiteSpace: 'pre-wrap' }}>{current.notes}</div>}
              </>
            )}
          </>
        ) : (
          <>
            <div className="ks-display" style={{ fontSize: 30, fontWeight: 500 }}>{current.meaning}</div>
            {current.part_of_speech && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 8, fontStyle: 'italic' }}>{current.part_of_speech}</div>}
            {revealed && (
              <>
                <div style={{ height: 1, background: 'var(--border)', width: 60, margin: '24px 0 18px' }} />
                <div className="ks-kr" style={{ fontSize: current.type === 'child' ? 28 : 48, fontWeight: 600, color: 'var(--accent)', maxWidth: 720 }}>{current.hangul}</div>
                {current.formality && <div className="ks-formality" style={{ marginTop: 12 }}>{FORMALITY_SHORT(current.formality)}</div>}
                {current.notes && <div style={{ marginTop: 14, color: 'var(--text-3)', fontSize: 13, fontStyle: 'italic', maxWidth: 480, whiteSpace: 'pre-wrap' }}>{current.notes}</div>}
              </>
            )}
          </>
        )}
        {!revealed && <div className="hint">tap to reveal</div>}
      </div>

      {revealed ? (
        <div style={{ marginTop: 18, display: 'grid', gap: 10, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button className="ks-btn-ghost" style={{ padding: '14px 12px', borderColor: 'var(--red)', color: 'var(--red)', flexDirection: 'column', height: 'auto' }} onClick={() => grade(1)}>
            <span style={{ fontWeight: 600 }}>✗ Missed</span>
            <span style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2, fontWeight: 400 }}>
              {mode === 'srs' ? 'reset interval' : 'show again'}
            </span>
          </button>
          <button className="ks-btn-ghost" style={{ padding: '14px 12px', borderColor: 'var(--amber)', color: 'var(--amber)', flexDirection: 'column', height: 'auto' }} onClick={() => grade(3)}>
            <span style={{ fontWeight: 600 }}>~ Hard</span>
            <span style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2, fontWeight: 400 }}>
              {mode === 'srs' ? 'small interval' : 'next'}
            </span>
          </button>
          <button className="ks-btn" style={{ padding: '14px 12px', background: 'var(--green)', borderColor: 'var(--green)', flexDirection: 'column', height: 'auto' }} onClick={() => grade(5)}>
            <span style={{ fontWeight: 600 }}>✓ Knew it</span>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2, fontWeight: 400 }}>
              {mode === 'srs' ? 'full interval' : 'next'}
            </span>
          </button>
        </div>
      ) : (
        <div style={{ marginTop: 18, textAlign: 'center' }}>
          <button className="ks-btn" onClick={() => setRevealed(true)}>Reveal answer</button>
        </div>
      )}

      {mode === 'srs' && (
        <div style={{ marginTop: 28, fontSize: 11, color: 'var(--text-3)', textAlign: 'center', fontWeight: 500 }}>
          reps {current.srs_repetitions} · interval {current.srs_interval_days}d · ease {current.srs_ease_factor?.toFixed?.(2) ?? '2.50'}
        </div>
      )}
    </>
  );
}

// ============================================================
// MATCH SESSION
// ============================================================
function MatchSession({ items, onExit }) {
  const PAIRS_PER_ROUND = 6;
  const [round, setRound] = useState(0);
  const [pool] = useState(items);
  const [matched, setMatched] = useState(new Set()); // ids of matched items
  const [selected, setSelected] = useState(null); // { side: 'kr'|'en', id }
  const [wrong, setWrong] = useState(null); // { krId, enId }
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 200);
    return () => clearInterval(t);
  }, [startTime]);

  const currentRoundItems = useMemo(() => {
    const start = round * PAIRS_PER_ROUND;
    return pool.slice(start, start + PAIRS_PER_ROUND);
  }, [pool, round]);

  // Shuffled tile lists for the round
  const [krTiles, setKrTiles] = useState([]);
  const [enTiles, setEnTiles] = useState([]);
  useEffect(() => {
    setKrTiles(shuffle(currentRoundItems));
    setEnTiles(shuffle(currentRoundItems));
    setMatched(new Set());
    setSelected(null);
  }, [round, currentRoundItems]);

  const roundComplete = currentRoundItems.length > 0 && matched.size === currentRoundItems.length;
  const noMoreRounds = (round + 1) * PAIRS_PER_ROUND >= pool.length;

  const onTile = (side, id) => {
    if (matched.has(id)) return;
    if (wrong) return;
    if (!selected) {
      setSelected({ side, id });
      return;
    }
    // Second tap — same side: switch selection
    if (selected.side === side) {
      setSelected({ side, id });
      return;
    }
    // Opposite side — check match
    if (selected.id === id) {
      // Correct
      setMatched(m => new Set([...m, id]));
      setSelected(null);
    } else {
      // Wrong
      setMistakes(m => m + 1);
      const krId = side === 'kr' ? id : selected.id;
      const enId = side === 'en' ? id : selected.id;
      setWrong({ krId, enId });
      setTimeout(() => { setWrong(null); setSelected(null); }, 600);
    }
  };

  const nextRound = () => setRound(r => r + 1);

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (round * PAIRS_PER_ROUND >= pool.length) {
    return (
      <>
        <PageHeader title="Match" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <div className="ks-display ks-kr" style={{ fontSize: 48, color: 'var(--accent)', marginBottom: 8, fontWeight: 300 }}>완료</div>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 8px' }}>All matched</p>
          <p style={{ color: 'var(--text-2)', margin: '0 0 8px' }}>Time: {formatTime(elapsed)} · Mistakes: {mistakes}</p>
          <button className="ks-btn" style={{ marginTop: 12 }} onClick={onExit}>Back to practice</button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Match" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)' }}>Round {round + 1}</span>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>{matched.size} / {currentRoundItems.length} pairs</span>
        </div>
        <div style={{ display: 'flex', gap: 14, fontSize: 13, color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' }}>
          <span>⏱ {formatTime(elapsed)}</span>
          <span>✗ {mistakes}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 18, gridTemplateColumns: '1fr 1fr' }}>
        <div>
          <div className="ks-label">Korean</div>
          <div className="ks-match-grid" style={{ gridTemplateColumns: '1fr' }}>
            {krTiles.map(item => {
              const isMatched = matched.has(item.id);
              const isSelected = selected?.side === 'kr' && selected.id === item.id;
              const isWrong = wrong?.krId === item.id;
              return (
                <button
                  key={'kr_' + item.id}
                  className={`ks-match-tile kr ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => onTile('kr', item.id)}
                >
                  {item.hangul}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="ks-label">English</div>
          <div className="ks-match-grid" style={{ gridTemplateColumns: '1fr' }}>
            {enTiles.map(item => {
              const isMatched = matched.has(item.id);
              const isSelected = selected?.side === 'en' && selected.id === item.id;
              const isWrong = wrong?.enId === item.id;
              return (
                <button
                  key={'en_' + item.id}
                  className={`ks-match-tile en ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => onTile('en', item.id)}
                >
                  {item.meaning}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {roundComplete && (
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: 'var(--green)', marginBottom: 12, fontWeight: 600 }}>✓ Round complete</div>
          <button className="ks-btn" onClick={nextRound}>
            {noMoreRounds ? 'Finish' : 'Next round →'}
          </button>
        </div>
      )}
    </>
  );
}

// ============================================================
// TEST SESSION
// ============================================================
function TestSession({ items, allItems, onExit }) {
  const questions = useMemo(() => buildTest(items, allItems), [items, allItems]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // idx -> { selected, correct }
  const [typed, setTyped] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [finished, setFinished] = useState(false);

  if (finished) {
    const correctCount = Object.values(answers).filter(a => a.correct).length;
    const pct = Math.round((correctCount / questions.length) * 100);
    return (
      <>
        <PageHeader title="Test results" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card" style={{ padding: 32, textAlign: 'center' }}>
          <div className="ks-display" style={{ fontSize: 56, color: pct >= 70 ? 'var(--green)' : 'var(--amber)', fontWeight: 400 }}>{pct}%</div>
          <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 6 }}>{correctCount} / {questions.length} correct</div>
        </div>
        <div className="ks-card" style={{ marginTop: 16, overflow: 'hidden' }}>
          {questions.map((q, i) => {
            const a = answers[i];
            return (
              <div key={i} style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 16, color: a?.correct ? 'var(--green)' : 'var(--red)' }}>{a?.correct ? '✓' : '✗'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-2)' }}>Q{i + 1}: {q.prompt}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 2 }}>
                    Correct: <span className="ks-kr" style={{ fontWeight: 500, color: 'var(--text)' }}>{q.correctDisplay}</span>
                    {!a?.correct && a?.userDisplay && <> · Your answer: <span style={{ color: 'var(--red)' }}>{a.userDisplay}</span></>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <button className="ks-btn" onClick={onExit}>Back to practice</button>
        </div>
      </>
    );
  }

  const q = questions[idx];
  if (!q) {
    return (
      <>
        <PageHeader title="Test" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
        <div className="ks-card ks-empty" style={{ padding: '40px 20px' }}>No questions could be generated.</div>
      </>
    );
  }

  const submit = (userAnswer, userDisplay) => {
    const correct = q.check(userAnswer);
    setAnswers(a => ({ ...a, [idx]: { correct, userDisplay, userAnswer } }));
    setSubmitted(true);
  };

  const next = () => {
    setSubmitted(false);
    setTyped('');
    if (idx + 1 >= questions.length) setFinished(true);
    else setIdx(i => i + 1);
  };

  return (
    <>
      <PageHeader title="Test" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>Q{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.05, fontWeight: 600 }}>{q.kindLabel}</span>
      </div>
      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${Math.round((idx / questions.length) * 100)}%` }} />
      </div>

      <div className="ks-test-q">
        <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 8 }}>{q.prompt}</div>
        <div className={q.promptKr ? 'ks-kr' : ''} style={{ fontSize: q.promptKr ? 28 : 20, fontWeight: 600 }}>{q.promptDisplay}</div>

        {q.kind === 'mc' && (
          <div className="ks-test-options">
            {q.options.map((opt, i) => {
              const a = answers[idx];
              const isSelected = a?.userAnswer === opt.value;
              const isCorrect = submitted && opt.value === q.correctValue;
              const isWrong = submitted && isSelected && !isCorrect;
              return (
                <button
                  key={i}
                  className={`ks-test-option ${opt.isKr ? 'kr' : ''} ${isSelected && !submitted ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => !submitted && submit(opt.value, opt.display)}
                >
                  {opt.display}
                </button>
              );
            })}
          </div>
        )}

        {q.kind === 'type' && (
          <div style={{ marginTop: 18 }}>
            <input
              className="ks-input ks-kr-input"
              value={typed}
              onChange={e => setTyped(e.target.value)}
              placeholder="type the Korean…"
              lang="ko"
              disabled={submitted}
              onKeyDown={e => { if (e.key === 'Enter' && !submitted && typed.trim()) submit(typed.trim(), typed.trim()); }}
              autoFocus
            />
            {submitted && (
              <div style={{ marginTop: 10, fontSize: 13, color: answers[idx]?.correct ? 'var(--green)' : 'var(--red)' }}>
                {answers[idx]?.correct ? '✓ Correct' : `✗ Answer: ${q.correctDisplay}`}
              </div>
            )}
            {!submitted && (
              <button className="ks-btn" style={{ marginTop: 12 }} onClick={() => typed.trim() && submit(typed.trim(), typed.trim())} disabled={!typed.trim()}>Submit</button>
            )}
          </div>
        )}

        {q.kind === 'tf' && (
          <div className="ks-test-options">
            {['True', 'False'].map(label => {
              const value = label === 'True';
              const a = answers[idx];
              const isSelected = a?.userAnswer === value;
              const isCorrect = submitted && value === q.correctValue;
              const isWrong = submitted && isSelected && !isCorrect;
              return (
                <button
                  key={label}
                  className={`ks-test-option ${isSelected && !submitted ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => !submitted && submit(value, label)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {submitted && (
        <div style={{ marginTop: 18, textAlign: 'center' }}>
          <button className="ks-btn" onClick={next}>{idx + 1 >= questions.length ? 'See results' : 'Next →'}</button>
        </div>
      )}
    </>
  );
}

// Build a randomized test from the session items, drawing distractors from allItems
function buildTest(items, allItems) {
  const questions = [];
  const distractorPool = allItems.filter(e => e.meaning && e.hangul);

  items.forEach(item => {
    const r = Math.random();
    if (r < 0.4) {
      // Multiple choice KR -> EN
      const wrongs = shuffle(distractorPool.filter(x => x.id !== item.id && x.meaning !== item.meaning)).slice(0, 3);
      if (wrongs.length < 3) return;
      const options = shuffle([
        { value: item.meaning, display: item.meaning, isKr: false },
        ...wrongs.map(w => ({ value: w.meaning, display: w.meaning, isKr: false })),
      ]);
      questions.push({
        kind: 'mc', kindLabel: 'Multiple choice',
        prompt: 'What does this mean?',
        promptDisplay: item.hangul, promptKr: true,
        options, correctValue: item.meaning, correctDisplay: item.meaning,
        check: (v) => v === item.meaning,
      });
    } else if (r < 0.75) {
      // Multiple choice EN -> KR
      const wrongs = shuffle(distractorPool.filter(x => x.id !== item.id && x.hangul !== item.hangul)).slice(0, 3);
      if (wrongs.length < 3) return;
      const options = shuffle([
        { value: item.hangul, display: item.hangul, isKr: true },
        ...wrongs.map(w => ({ value: w.hangul, display: w.hangul, isKr: true })),
      ]);
      questions.push({
        kind: 'mc', kindLabel: 'Multiple choice',
        prompt: 'Which is the Korean?',
        promptDisplay: item.meaning, promptKr: false,
        options, correctValue: item.hangul, correctDisplay: item.hangul,
        check: (v) => v === item.hangul,
      });
    } else if (r < 0.9) {
      // Type the answer EN -> KR
      questions.push({
        kind: 'type', kindLabel: 'Type the Korean',
        prompt: 'Type the Korean for:',
        promptDisplay: item.meaning, promptKr: false,
        correctValue: item.hangul, correctDisplay: item.hangul,
        check: (v) => v.trim() === item.hangul.trim(),
      });
    } else {
      // True/False
      const flip = Math.random() < 0.5;
      const otherMeaning = shuffle(distractorPool.filter(x => x.meaning !== item.meaning))[0]?.meaning;
      if (!otherMeaning) return;
      const shown = flip ? otherMeaning : item.meaning;
      const isTrue = !flip;
      questions.push({
        kind: 'tf', kindLabel: 'True or False',
        prompt: `Does "${item.hangul}" mean "${shown}"?`,
        promptDisplay: item.hangul, promptKr: true,
        correctValue: isTrue, correctDisplay: isTrue ? 'True' : 'False',
        check: (v) => v === isTrue,
      });
    }
  });

  return questions;
}

// ============================================================
// PLACEHOLDER
// ============================================================
function Placeholder({ title, emoji, desc }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="ks-placeholder">
        <div style={{ fontSize: 40, marginBottom: 12 }}>{emoji}</div>
        <h3>Coming soon</h3>
        <p style={{ maxWidth: 540, margin: '0 auto' }}>{desc}</p>
      </div>
    </>
  );
}

// ============================================================
// TOOLS
// ============================================================
function Tools({ entries, onAddMany, flash, setEntries }) {
  const [csvText, setCsvText] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const fileRef = useRef(null);

  const exportCSV = () => {
    downloadFile(`korean_system_${new Date().toISOString().slice(0, 10)}.csv`, toCSV(entries));
    flash('Exported', 'success');
  };
  const onFile = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const r = new FileReader();
    r.onload = (ev) => setCsvText(ev.target.result || '');
    r.readAsText(file);
  };
  const importCSV = () => {
    try {
      const parsed = parseCSV(csvText);
      if (!parsed.length) { flash('No valid rows', 'error'); return; }
      onAddMany(parsed); setCsvText('');
      flash(`Imported ${parsed.length}`, 'success');
    } catch (e) { flash('Import failed', 'error'); }
  };
  const wipe = async () => {
    setEntries([]);
    try { await window.storage.delete(STORAGE_KEY); } catch {}
    setConfirmWipe(false); flash('All data cleared', 'success');
  };

  return (
    <>
      <PageHeader title="Tools & backup" />

      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Export — back up your data</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>
          Download all {entries.length} {entries.length === 1 ? 'entry' : 'entries'} as CSV. Do this weekly — storage is reliable but you own the backup.
        </p>
        <button className="ks-btn" onClick={exportCSV} disabled={!entries.length}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download CSV
        </button>
      </div>

      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Import CSV</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>
          Headers (first row): <code style={{ background: 'var(--bg)', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>id, type, subtype, parent_id, hangul, meaning, part_of_speech, formality, notes, tags</code>
        </p>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} style={{ marginBottom: 12, fontSize: 13 }} />
        <textarea className="ks-textarea" style={{ minHeight: 120 }} value={csvText} onChange={e => setCsvText(e.target.value)} placeholder="…or paste CSV here" />
        <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
          <button className="ks-btn" onClick={importCSV} disabled={!csvText.trim()}>Import</button>
          <button className="ks-btn-ghost" onClick={() => { setCsvText(''); if (fileRef.current) fileRef.current.value = ''; }}>Clear</button>
        </div>
      </div>

      <div className="ks-card" style={{ padding: 24, background: 'var(--red-soft)', borderColor: '#fecaca' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--red)' }}><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--red)' }}>Danger zone</div>
        </div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 14, marginTop: 0 }}>
          Permanently delete every entry. There is no undo. Export first.
        </p>
        {!confirmWipe ? (
          <button className="ks-btn-danger" onClick={() => setConfirmWipe(true)}>Erase all data</button>
        ) : (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="ks-btn" style={{ background: 'var(--red)', borderColor: 'var(--red)' }} onClick={wipe}>Yes, erase everything</button>
            <button className="ks-btn-ghost" onClick={() => setConfirmWipe(false)}>Cancel</button>
          </div>
        )}
      </div>

      <div style={{ marginTop: 28, fontSize: 11, color: 'var(--text-3)', textAlign: 'center', fontWeight: 500, lineHeight: 1.7 }}>
        storage keys · <code>{STORAGE_KEY}</code> (entries) · <code>{META_KEY}</code> (activity)
      </div>
    </>
  );
}
