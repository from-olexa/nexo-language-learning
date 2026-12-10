export const FORMALITY_OPTIONS = [
  { v: '',          label: '—' },
  { v: 'casual',    label: 'casual' },
  { v: 'polite',    label: 'polite' },
  { v: 'formal',    label: 'formal' },
  { v: 'honorific', label: 'honorific' },
  { v: 'mixed',     label: 'mixed / context-dependent' },
];
export const FORMALITY_LABEL = Object.fromEntries(FORMALITY_OPTIONS.map(o => [o.v, o.label]));
export const FORMALITY_SHORT = (v) => FORMALITY_LABEL[v]?.split(' / ')[0] || v;

export const POS_OPTIONS = ['noun', 'verb', 'adjective', 'adverb', 'question', 'particle', 'interjection', 'pronoun', 'determiner', 'numeral', 'conjunction', 'expression', 'idiom'];

export const POPULAR_LANGUAGES = [
  { label: 'Korean',     lang_code: 'ko-KR' },
  { label: 'Japanese',   lang_code: 'ja-JP' },
  { label: 'Mandarin',   lang_code: 'zh-CN' },
  { label: 'Spanish',    lang_code: 'es-ES' },
  { label: 'French',     lang_code: 'fr-FR' },
  { label: 'German',     lang_code: 'de-DE' },
  { label: 'Italian',    lang_code: 'it-IT' },
  { label: 'Hebrew',     lang_code: 'he-IL' },
  { label: 'Arabic',     lang_code: 'ar-SA' },
  { label: 'Portuguese', lang_code: 'pt-BR' },
];

export const GRAMMAR_TYPE_OPTIONS = ['connector', 'sentence pattern', 'tense', 'aspect', 'particle', 'expression', 'other'];
export const GRAMMAR_LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'];

export const NAV_MAIN = [
  { section: 'DASHBOARD', items: [
    { id: 'today',   label: 'Today',          icon: 'today' },
    { id: 'tracker', label: 'Tracker',        icon: 'tracker' },
  ]},
  { section: 'LEARN', items: [
    { id: 'vocab',   label: 'Vocabulary',     icon: 'vocab' },
    { id: 'grammar', label: 'Grammar',        icon: 'grammar' },
  ]},
  { section: 'PRACTICE', items: [
    { id: 'practice', label: 'Practice',      icon: 'practice' },
  ]},
  { section: 'RESOURCES', items: [
    { id: 'library', label: 'Library',        icon: 'library' },
    { id: 'songs',   label: 'Songs',          icon: 'songs' },
    { id: 'writing', label: 'Writing log',    icon: 'writing' },
  ]},
  { section: 'SYSTEM', items: [
    { id: 'tools',   label: 'Settings', icon: 'tools' },
  ]},
];

