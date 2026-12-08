import React, { useState, useEffect } from 'react';
import { isSpeechAvailable, speak } from '../lib/audio';

export default function SpeakButton({ text, size = 'sm' }) {
  const [available, setAvailable] = useState(isSpeechAvailable());

  useEffect(() => {
    if (available || !('speechSynthesis' in window)) return;
    const onLoad = () => setAvailable(isSpeechAvailable());
    speechSynthesis.addEventListener('voiceschanged', onLoad);
    return () => speechSynthesis.removeEventListener('voiceschanged', onLoad);
  }, [available]);

  if (!available) return null;

  const handleClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    speak(text);
  };

  if (size === 'lg') {
    return (
      <button
        className="ks-btn-ghost"
        onClick={handleClick}
        title="Listen to pronunciation"
        aria-label="Listen to pronunciation"
        style={{ padding: '8px 14px', gap: 6 }}
      >
        <span style={{ fontSize: 16 }}>🔊</span>
        <span style={{ fontSize: 12 }}>Listen</span>
      </button>
    );
  }

  return (
    <button
      className="ks-btn-icon"
      onClick={handleClick}
      title="Listen to pronunciation"
      aria-label="Listen to pronunciation"
      style={{ fontSize: 15, flexShrink: 0 }}
    >
      🔊
    </button>
  );
}
