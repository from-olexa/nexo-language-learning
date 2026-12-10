import React, { useState, useEffect } from 'react';
import { isSpeechAvailable, speak } from '../lib/audio';

const SpeakerIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M11 5 6 9H3v6h3l5 4V5z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);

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
        <SpeakerIcon />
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
      style={{ flexShrink: 0 }}
    >
      <SpeakerIcon size={15} />
    </button>
  );
}
