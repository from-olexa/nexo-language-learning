import React, { useEffect, useMemo, useState } from 'react';
import { voicesForLanguage, speakSample, qualityRank } from '../lib/voices';

// Shown when the device has only basic voices: explains where better ones come from.
const MORE_VOICES_TIP = 'Robotic voices are hidden. For more natural voices on a Mac, open System Settings → Accessibility → Spoken Content → System voice → Manage Voices, and download an Enhanced or Premium voice for your language. Then reopen this page.';

const qualityLabel = (v) => {
  if (qualityRank(v) === 0) return 'natural';
  if (qualityRank(v) === 1) return 'online';
  return v.localService ? 'on device' : 'online';
};

// Lists the device's voices for one language, with a sample button per voice.
// langCode is e.g. 'ko-KR'. Without a langCode (custom language) all voices are shown.
export default function VoicePicker({ language, langCode, value, onChange }) {
  const [allVoices, setAllVoices] = useState([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const load = () => setAllVoices(window.speechSynthesis?.getVoices() || []);
    load();
    window.speechSynthesis?.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', load);
  }, []);

  const matching = useMemo(() => voicesForLanguage(allVoices, langCode), [allVoices, langCode]);
  const shown = showAll || !langCode ? voicesForLanguage(allVoices, '') : matching;

  if (allVoices.length === 0) {
    return (
      <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>
        This browser has no speech voices. You can continue without audio and add a voice later in Tools.
      </div>
    );
  }

  return (
    <div>
      {matching.length === 0 && (
        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 10, lineHeight: 1.6 }}>
          This device has no {language || 'target-language'} voice. Showing all voices instead; pick one that is closest, or continue without audio.
        </div>
      )}
      {langCode && !shown.some(v => qualityRank(v) === 0) && (
        <div style={{ fontSize: 12, color: 'var(--text-2)', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 12px', marginBottom: 12, lineHeight: 1.6 }}>
          {MORE_VOICES_TIP}
        </div>
      )}

      <div style={{ display: 'grid', gap: 8 }}>
        {shown.map(v => {
          const selected = value === v.name;
          return (
            <div key={v.name} className="ks-card-flat" style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
              borderColor: selected ? 'var(--accent-deep)' : 'var(--border)',
              boxShadow: selected ? '0 0 0 3px var(--accent-soft)' : 'none',
            }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, cursor: 'pointer' }}>
                <input type="radio" name="voice" checked={selected} onChange={() => onChange(v.name)} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                    {v.lang} · {qualityLabel(v)}
                  </span>
                </span>
              </label>
              <button className="ks-btn-ghost" onClick={() => speakSample(v)} style={{ flexShrink: 0 }}>
                ▶ Listen
              </button>
            </div>
          );
        })}
      </div>

      {langCode && matching.length !== allVoices.length && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 13, color: 'var(--text-2)', cursor: 'pointer' }}>
          <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} />
          Show voices for other languages too
        </label>
      )}
    </div>
  );
}
