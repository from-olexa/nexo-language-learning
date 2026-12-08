import React, { useState, useEffect } from 'react';
import { POPULAR_LANGUAGES } from '../constants';

export default function Setup({ onComplete }) {
  const [language, setLanguage] = useState('');
  const [allVoices, setAllVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState('');

  useEffect(() => {
    const load = () => setAllVoices(window.speechSynthesis?.getVoices() || []);
    load();
    window.speechSynthesis?.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', load);
  }, []);

  const handleQuickPick = (name) => {
    setLanguage(name);
    const entry = POPULAR_LANGUAGES.find(p => p.label === name);
    const code = entry?.lang_code;
    if (code) {
      const match = allVoices.find(v => v.lang === code && v.localService)
        || allVoices.find(v => v.lang === code)
        || allVoices.find(v => v.lang.startsWith(code.slice(0, 2)));
      if (match) setSelectedVoice(match.name);
    }
  };

  const handleStart = () => {
    if (!language.trim()) return;
    const entry = POPULAR_LANGUAGES.find(p => p.label.toLowerCase() === language.trim().toLowerCase());
    onComplete({ language: language.trim(), tts_voice: selectedVoice, lang_code: entry?.lang_code || '' });
  };

  return (
    <div style={{
      minHeight: '100vh', width: '100%',
      background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '40px 20px', boxSizing: 'border-box',
    }}>
      <div style={{ maxWidth: 460, width: '100%' }}>

        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true" style={{ marginBottom: 12 }}>
            <circle cx="24" cy="24" r="20" stroke="#1a1a22" strokeWidth="2.5"/>
            <ellipse cx="24" cy="24" rx="9" ry="20" stroke="#1a1a22" strokeWidth="2.5"/>
            <line x1="4" y1="24" x2="44" y2="24" stroke="#1a1a22" strokeWidth="2.5"/>
            <line x1="7" y1="14" x2="41" y2="14" stroke="#1a1a22" strokeWidth="2"/>
            <line x1="7" y1="34" x2="41" y2="34" stroke="#1a1a22" strokeWidth="2"/>
          </svg>
          <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Welcome</div>
          <div style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.6 }}>
            What language are you learning?<br />You can change this any time in Tools.
          </div>
        </div>

        {/* Quick picks */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Quick select</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {POPULAR_LANGUAGES.map(p => (
              <button key={p.label} onClick={() => handleQuickPick(p.label)} style={{
                padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer',
                border: `1.5px solid ${language === p.label ? 'var(--accent)' : 'var(--border)'}`,
                background: language === p.label ? 'var(--accent-soft)' : 'var(--surface)',
                color: language === p.label ? 'var(--accent)' : 'var(--text-2)',
                fontWeight: language === p.label ? 700 : 400,
                transition: 'all 0.15s',
              }}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom name */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Or type it</div>
          <input className="ks-input" style={{ fontSize: 15 }}
            value={language} onChange={e => setLanguage(e.target.value)}
            placeholder="e.g. Hindi, Turkish, Dutch…" />
        </div>

        {/* Voice picker */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Pronunciation voice</div>
          {allVoices.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-3)', fontStyle: 'italic' }}>
              No voices found — you can add one later in Tools.
            </div>
          ) : (
            <select className="ks-select" value={selectedVoice} onChange={e => setSelectedVoice(e.target.value)}>
              <option value="">No voice / skip pronunciation</option>
              {allVoices.map(v => (
                <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
              ))}
            </select>
          )}
        </div>

        <button className="ks-btn" disabled={!language.trim()} onClick={handleStart}
          style={{ width: '100%', fontSize: 15, padding: '12px 24px', boxSizing: 'border-box' }}>
          Get started →
        </button>
      </div>
    </div>
  );
}
