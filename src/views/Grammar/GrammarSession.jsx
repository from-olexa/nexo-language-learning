import React from 'react';
import GrammarFillSession from './GrammarFillSession';

// Grammar practice is fill-in-the-blank only (the conversation mode was removed).
export default function GrammarSession({ patterns, onExit }) {
  return <GrammarFillSession patterns={patterns} onExit={onExit} />;
}
