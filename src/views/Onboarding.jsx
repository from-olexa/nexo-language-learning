import React, { useEffect, useState } from 'react';
import { POPULAR_LANGUAGES } from '../constants';
import VoicePicker from '../components/VoicePicker';
import { pickDefaultVoice } from '../lib/voices';
import { buildStarterData } from '../lib/starter-data';

const STEPS = ['Language', 'Voice', 'Daily goal', 'Start'];
const GOAL_OPTIONS = [
  { value: 5, label: 'Light', hint: 'A few new words a day' },
  { value: 10, label: 'Steady', hint: 'Good for a daily habit' },
  { value: 15, label: 'Regular', hint: 'Recommended to start' },
  { value: 20, label: 'Intensive', hint: 'More new words, more reviews later' },
  { value: 30, label: 'Heavy', hint: 'Only if you have time every day' },
];

const sectionLabel = { fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 };

// Mandatory first-run onboarding for a new account. There is no skip: the choices
// define how the app works (language, voice, pace), so they are saved together at the end.
export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [language, setLanguage] = useState('');
  const [langCode, setLangCode] = useState('');
  const [voice, setVoice] = useState('');
  const [voiceCount, setVoiceCount] = useState(0);
  const [newPerDay, setNewPerDay] = useState(15);
  const [starter, setStarter] = useState(true);

  useEffect(() => {
    const count = () => setVoiceCount(window.speechSynthesis?.getVoices().length || 0);
    count();
    window.speechSynthesis?.addEventListener('voiceschanged', count);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', count);
  }, []);

  // Default voice for the chosen language, set when the voice step opens.
  useEffect(() => {
    if (step === 1 && !voice) {
      setVoice(pickDefaultVoice(window.speechSynthesis?.getVoices() || [], langCode));
    }
  }, [step]);

  const pickQuick = (entry) => {
    setLanguage(entry.label);
    setLangCode(entry.lang_code);
    setVoice('');
  };

  const typeCustom = (text) => {
    setLanguage(text);
    const known = POPULAR_LANGUAGES.find(p => p.label.toLowerCase() === text.trim().toLowerCase());
    setLangCode(known?.lang_code ?? '');
    setVoice('');
  };

  const isKorean = language.trim().toLowerCase() === 'korean';
  const starterWords = isKorean ? buildStarterData().filter(e => e.type === 'word').length : 0;

  const canContinue = [
    language.trim().length > 0,
    voiceCount === 0 || voice !== '',
    true,
    true,
  ][step];

  const finish = () => {
    onComplete({
      language: language.trim(),
      lang_code: langCode,
      tts_voice: voice,
      newPerDay,
      starter: isKorean && starter,
    });
  };

  return (
    <div style={{ minHeight: '100vh', width: '100%', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', boxSizing: 'border-box' }}>
      <div className="ks-card" style={{ maxWidth: 480, width: '100%', padding: 28, boxSizing: 'border-box' }}>

        {/* Progress */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= step ? 'var(--accent-deep)' : 'var(--border)' }} />
          ))}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 22 }}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</div>

        {step === 0 && (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>What are you learning?</div>
            <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 22, lineHeight: 1.6 }}>
              Pick a language from the list, or type your own. You can change this later in Settings.
            </div>
            <div style={sectionLabel}>Quick select</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {POPULAR_LANGUAGES.map(p => {
                const active = language === p.label;
                return (
                  <button key={p.label} onClick={() => pickQuick(p)} style={{
                    padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer',
                    border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    background: active ? 'var(--accent-soft)' : 'var(--surface)',
                    color: active ? 'var(--accent)' : 'var(--text-2)', fontWeight: active ? 700 : 400,
                  }}>{p.label}</button>
                );
              })}
            </div>
            <div style={sectionLabel}>Or type it</div>
            <input className="ks-input" value={language} onChange={e => typeCustom(e.target.value)} placeholder="e.g. Hindi, Turkish, Dutch…" />
          </>
        )}

        {step === 1 && (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Choose a voice</div>
            <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 18, lineHeight: 1.6 }}>
              Press <strong>Listen</strong> to hear a sample. The voice reads the words and sentences in your practice sessions.
            </div>
            <VoicePicker language={language} langCode={langCode} value={voice} onChange={setVoice} />
          </>
        )}

        {step === 2 && (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>How many new words a day?</div>
            <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 18, lineHeight: 1.6 }}>
              Words you have already learned come back for review first. New words fill the rest of the day's limit.
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {GOAL_OPTIONS.map(o => {
                const active = newPerDay === o.value;
                return (
                  <button key={o.value} onClick={() => setNewPerDay(o.value)} className="ks-card-flat" style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', cursor: 'pointer', textAlign: 'left',
                    borderColor: active ? 'var(--accent-deep)' : 'var(--border)',
                    boxShadow: active ? '0 0 0 3px var(--accent-soft)' : 'none',
                  }}>
                    <span>
                      <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{o.value} new words · {o.label}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{o.hint}</span>
                    </span>
                    {o.value === 15 && <span className="ks-pill">Default</span>}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Your first words</div>
            {isKorean ? (
              <>
                <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 18, lineHeight: 1.6 }}>
                  Start with a set of everyday Korean words with example sentences, or begin with an empty vocabulary.
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {[
                    { v: true, title: `Load ${starterWords} starter words`, hint: 'Recommended. Greetings and everyday phrases with examples.' },
                    { v: false, title: 'Start empty', hint: 'I will add my own words in Vocabulary.' },
                  ].map(o => {
                    const active = starter === o.v;
                    return (
                      <button key={String(o.v)} onClick={() => setStarter(o.v)} className="ks-card-flat" style={{
                        padding: '12px 14px', cursor: 'pointer', textAlign: 'left',
                        borderColor: active ? 'var(--accent-deep)' : 'var(--border)',
                        boxShadow: active ? '0 0 0 3px var(--accent-soft)' : 'none',
                      }}>
                        <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{o.title}</span>
                        <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{o.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.6 }}>
                Add your first {language} words in <strong>Vocabulary</strong>. Each word can have example phrases and sentences attached.
              </div>
            )}
          </>
        )}

        {/* Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 26 }}>
          {step > 0 ? (
            <button className="ks-btn-ghost" onClick={() => setStep(s => s - 1)}>← Back</button>
          ) : <span />}
          {step < STEPS.length - 1 ? (
            <button className="ks-btn" disabled={!canContinue} onClick={() => setStep(s => s + 1)}>Next →</button>
          ) : (
            <button className="ks-btn" onClick={finish}>Start learning →</button>
          )}
        </div>
      </div>
    </div>
  );
}
