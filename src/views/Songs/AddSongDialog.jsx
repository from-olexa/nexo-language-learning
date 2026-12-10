import React, { useState } from 'react';
import { apiFetch } from '../../lib/api';
import { uuid } from '../../lib/utils';
import { createSong } from '../../hooks/useSongs';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateLyrics } from '../../lib/ai';
import { extractYouTubeId } from './YouTubePlayer';
import { useDialogFocus } from '../../hooks/useDialogFocus';

// "Add song" in one step: paste a YouTube link (or type a name), pick the found lyrics, done.
// Title, artist, lyrics and line times come from the lookup; translations from AI when a key is set.
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export default function AddSongDialog({ onCreated, onManual, onClose }) {
  const ref = useDialogFocus();
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const [input, setInput] = useState('');
  const [state, setState] = useState({ step: 'ask' }); // ask | searching | results | creating
  const [error, setError] = useState('');

  const isLink = !!extractYouTubeId(input.trim());

  const find = async (e) => {
    e?.preventDefault();
    const q = input.trim();
    if (!q) return;
    setError(''); setState({ step: 'searching' });
    try {
      const res = await apiFetch(`/songs/lookup?${isLink ? 'url' : 'q'}=${encodeURIComponent(q)}`);
      setState({ step: 'results', ...res });
    } catch (err) {
      setState({ step: 'ask' });
      setError(err.status === 422 ? 'This YouTube link could not be opened. Check it, or type the song name instead.' : 'The search did not work. Check your connection and try again.');
    }
  };

  const create = async (c) => {
    setState(s => ({ ...s, step: 'creating', picked: c.id }));
    let english = c.lines.map(() => '');
    if (apiKey) {
      try { english = await translateLyrics(provider, apiKey, language, c.lines.map(l => l.text), { title: c.track, artist: c.artist }); }
      catch { /* the song is still useful without translations; they can be added later */ }
    }
    const song = createSong({
      title: c.track, artist: c.artist,
      youtube_url: isLink ? input.trim() : '',
      lines: c.lines.map((l, i) => ({ id: uuid(), korean: l.text, english: english[i] || '', isSection: false, ...(Number.isFinite(l.time) ? { time: l.time } : {}) })),
      source: { lrclib: c.id },
    });
    onCreated(song, { translated: !!apiKey });
  };

  const manual = () => onManual({
    title: state.guess?.track || (isLink ? '' : input.trim()),
    artist: state.guess?.artist || '',
    youtube_url: isLink ? input.trim() : '',
  });

  const busy = state.step === 'searching' || state.step === 'creating';

  return (
    <div className="ks-modal-bg ks-wf-backdrop" onClick={e => { if (e.target === e.currentTarget && !busy) onClose(); }} onKeyDown={e => { if (e.key === 'Escape' && !busy && !e.nativeEvent.isComposing) onClose(); }}>
      <div ref={ref} tabIndex={-1} className="ks-wf-modal ks-as" role="dialog" aria-modal="true" aria-labelledby="ks-as-title">
        <div className="ks-as-head">
          <h2 id="ks-as-title">Add a song</h2>
          <button className="ks-btn-icon" onClick={onClose} disabled={busy} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>

        <form className="ks-as-form" onSubmit={find}>
          <label htmlFor="ks-as-input" className="ks-td-lbl">YouTube link or song name</label>
          <div className="ks-as-row">
            <input id="ks-as-input" className="ks-input" autoFocus value={input} onChange={e => setInput(e.target.value)}
              placeholder="https://youtu.be/…  or  아이유 팔레트" disabled={busy} />
            <button className="ks-btn" type="submit" disabled={!input.trim() || busy}>{state.step === 'searching' ? 'Searching…' : 'Find'}</button>
          </div>
          <p className="ks-as-note">Nexo finds the title, the lyrics and when each line is sung.{apiKey ? ' Lines are translated with your AI key.' : ' Add an AI key in Settings to get translations too.'}</p>
        </form>

        {error && <div className="ks-as-error" role="alert">{error}</div>}

        {(state.step === 'results' || state.step === 'creating') && (
          <div className="ks-as-results">
            {state.video && (
              <div className="ks-as-video">
                {state.video.thumbnail && <img src={state.video.thumbnail} alt="" />}
                <div><div className="ks-as-vt">{state.video.title}</div><div className="ks-td-lbl">{state.video.channel}</div></div>
              </div>
            )}
            {state.candidates.length === 0 ? (
              <div className="ks-as-empty">
                <p>No lyrics found for this song.</p>
                <button className="ks-btn" onClick={manual}>Add the lyrics myself</button>
              </div>
            ) : (
              <>
                <div className="ks-td-lbl">Pick the lyrics</div>
                <ul className="ks-as-list">
                  {state.candidates.map((c, idx) => (
                    <li key={c.id}>
                      <button className="ks-as-cand" onClick={() => create(c)} disabled={busy}>
                        <span className="ks-as-ct"><b className="ks-kr">{c.track}</b><span className="ks-kr">{c.artist}</span></span>
                        <span className="ks-as-meta">
                          {idx === 0 && <span className="ks-td-tag ks-as-best">Best match</span>}
                          <span className={`ks-td-tag${c.synced ? ' new' : ''}`}>{c.synced ? 'Follows the song' : 'Text only'}</span>
                          {c.duration > 0 && <span>{fmt(c.duration)}</span>}
                          <span>{c.lines.length} lines</span>
                        </span>
                        <span className="ks-as-prev ks-kr">{c.lines.slice(0, 2).map(l => l.text).join(' / ')}</span>
                        {state.step === 'creating' && state.picked === c.id && <span className="ks-as-busy">{apiKey ? 'Translating the lines…' : 'Adding…'}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                <button className="ks-btn-ghost ks-as-manual" onClick={manual} disabled={busy}>None of these · add the lyrics myself</button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
