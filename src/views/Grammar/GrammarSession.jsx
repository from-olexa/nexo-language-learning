import React from 'react';
import GrammarFillSession from './GrammarFillSession';
import GrammarConversationSession from './GrammarConversationSession';

export default function GrammarSession({ patterns, mode, onExit }) {
  if (mode === 'conversation') return <GrammarConversationSession patterns={patterns} onExit={onExit} />;
  return <GrammarFillSession patterns={patterns} onExit={onExit} />;
}
