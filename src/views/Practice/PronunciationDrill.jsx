import React, { useState, useMemo, useEffect, useRef } from 'react';
import SessionTop from './SessionTop';
import SpeakButton from '../../components/SpeakButton';
import { speak } from '../../lib/audio';
import { isMicAvailable, createRecognition, soundsSame, RECOGNITION_ERRORS, checkMicPermission, requestMicPermission } from '../../lib/speech';
import { shuffle } from '../../lib/utils';

const LISTEN_TIMEOUT_MS = 10000;

export default function PronunciationDrill({ allEntries, onExit }) {
  const queue = useMemo(() => shuffle(allEntries.filter(e => e.type === 'word' && e.hangul)), [allEntries]);
  const [idx, setIdx] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [heard, setHeard] = useState(null);
  const [correct, setCorrect] = useState(null);
  const [score, setScore] = useState(0);
  const [micStatus, setMicStatus] = useState('checking'); // checking | prompt | granted | denied
  const [requesting, setRequesting] = useState(false);
  const [live, setLive] = useState(''); // what the recogniser hears right now
  const [recError, setRecError] = useState(null);
  const recRef = useRef(null);
  const timeoutRef = useRef(null);
  const bestRef = useRef({ transcript: '', matched: false, interim: '', error: null }); // accumulates across continuous results

  useEffect(() => {
    if (!isMicAvailable()) return;
    checkMicPermission().then(status => {
      setMicStatus(status === 'prompt' ? 'prompt' : status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'prompt');
    });
  }, []);

  useEffect(() => {
    if (micStatus === 'granted' && queue[idx]) speak(queue[idx].hangul, 0.85);
  }, [idx, micStatus]);

  useEffect(() => () => {
    recRef.current?.abort();
    clearTimeout(timeoutRef.current);
  }, []);

  const handleRequestPermission = async () => {
    setRequesting(true);
    const result = await requestMicPermission();
    setRequesting(false);
    setMicStatus(result);
  };

  if (!isMicAvailable()) {
    return (
      <>
        <SessionTop title="Pronunciation" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p style={{ marginBottom: 8 }}>Speech recognition not available in this browser.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0 }}>
            This drill requires <strong>Chrome</strong> or <strong>Edge</strong> on desktop or Android. Firefox and Safari do not support Korean speech recognition.
          </p>
        </div>
      </>
    );
  }

  if (micStatus === 'checking') return null;

  if (micStatus === 'denied') {
    return (
      <>
        <SessionTop title="Pronunciation" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p style={{ marginBottom: 8, fontWeight: 600 }}>Microphone access was denied.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: '0 0 16px' }}>
            To fix this: click the <strong>lock icon</strong> (or camera icon) in your browser's address bar → find <strong>Microphone</strong> → change to <strong>Allow</strong> → refresh the page.
          </p>
          <button className="ks-btn" onClick={handleRequestPermission} disabled={requesting}>
            {requesting ? 'Requesting…' : 'Try again'}
          </button>
        </div>
      </>
    );
  }

  if (micStatus === 'prompt') {
    return (
      <>
        <SessionTop title="Pronunciation" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <div style={{ marginBottom: 12, color: 'var(--text-2)', display: 'flex', justifyContent: 'center' }}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1"/><line x1="12" y1="18" x2="12" y2="22"/></svg></div>
          <p style={{ fontWeight: 600, marginBottom: 8 }}>Microphone access needed</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: '0 0 20px' }}>
            This drill listens to your Korean pronunciation and checks it against the correct reading. Click below to allow microphone access.
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-3)', margin: '0 0 20px' }}>Works best in Chrome or Edge.</p>
          <button className="ks-btn" onClick={handleRequestPermission} disabled={requesting}>
            {requesting ? 'Waiting for permission…' : 'Allow microphone'}
          </button>
        </div>
      </>
    );
  }

  if (queue.length === 0) {
    return (
      <>
        <SessionTop title="Pronunciation" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>No vocabulary to practice yet.</div>
      </>
    );
  }

  if (idx >= queue.length) {
    const pct = Math.round((score / queue.length) * 100);
    return (
      <>
        <SessionTop title="Pronunciation" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <div className="ks-display ks-kr" style={{ fontSize: 48, color: 'var(--t-tint1-ink)', marginBottom: 8, fontWeight: 300 }}>완료</div>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 6px' }}>Session complete</p>
          <p style={{ color: 'var(--text-2)', margin: '0 0 20px', fontSize: 14 }}>{score} / {queue.length} recognized — {pct}%</p>
          <button className="ks-btn" onClick={onExit}>Back to practice</button>
        </div>
      </>
    );
  }

  const current = queue[idx];

  const startListening = () => {
    const rec = createRecognition('ko-KR');
    if (!rec) return;
    rec.continuous = true; // keep listening after first fragment — don't cut off mid-word
    recRef.current = rec;
    bestRef.current = { transcript: '', matched: false, interim: '', error: null };

    timeoutRef.current = setTimeout(() => rec.stop(), LISTEN_TIMEOUT_MS);

    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcripts = Array.from(e.results[i]).map(r => r.transcript.trim());
        if (!e.results[i].isFinal) { bestRef.current.interim = transcripts[0] || ''; setLive(transcripts[0] || ''); continue; }
        bestRef.current.interim = '';
        setLive(transcripts[0] || '');
        const isMatch = transcripts.some(t => soundsSame(t, current.hangul));
        if (!bestRef.current.matched) bestRef.current.transcript = transcripts[0] || '';
        if (isMatch) {
          bestRef.current.matched = true;
          clearTimeout(timeoutRef.current);
          rec.stop(); // got a match — no need to keep going
        }
      }
    };
    rec.onerror = (e) => {
      clearTimeout(timeoutRef.current);
      if (e.error === 'not-allowed') setMicStatus('denied');
      // Kept for the result card: "nothing heard" alone doesn't say whether the mic, the browser or the network failed.
      else if (e.error !== 'aborted') bestRef.current.error = e.error;
    };
    rec.onend = () => {
      clearTimeout(timeoutRef.current);
      setIsListening(false);
      // Stop pressed before the recogniser settled: judge what it had heard so far.
      let { transcript, matched } = bestRef.current;
      const { interim, error } = bestRef.current;
      if (!transcript && interim) { transcript = interim; matched = soundsSame(interim, current.hangul); }
      setHeard(transcript);
      setCorrect(matched);
      setRecError(transcript ? null : error);
      setLive('');
      if (matched) setScore(s => s + 1);
    };

    setIsListening(true);
    setHeard(null);
    setCorrect(null);
    setRecError(null);
    setLive('');
    window.speechSynthesis?.cancel(); // the word read aloud would be heard by the mic too
    rec.start();
  };

  const stopListening = () => {
    clearTimeout(timeoutRef.current);
    recRef.current?.stop();
  };

  const tryAgain = () => {
    setHeard(null);
    setCorrect(null);
    speak(current.hangul, 0.85);
  };

  const next = () => { setHeard(null); setCorrect(null); setIdx(i => i + 1); };

  return (
    <>
      <SessionTop title="Pronunciation" onExit={onExit} done={idx} total={queue.length} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {queue.length}</span>
        <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>{score} recognized</span>
      </div>

      <div className="ks-flash" style={{ cursor: 'default' }}>
        <div className="ks-kr" style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-1px', marginBottom: 10 }}>{current.hangul}</div>
        <div style={{ fontSize: 17, color: 'var(--text-2)', marginBottom: 6 }}>{current.meaning}</div>
        {current.part_of_speech && <div style={{ fontSize: 12, color: 'var(--text-3)', fontStyle: 'italic' }}>{current.part_of_speech}</div>}

        <div style={{ marginTop: 24, display: 'flex', gap: 14, alignItems: 'center' }}>
          <SpeakButton text={current.hangul} />
          <span style={{ fontSize: 12, color: 'var(--text-3)' }}>Listen first, then speak</span>
        </div>

        {heard !== null && (
          <div style={{
            marginTop: 20, padding: '12px 18px', borderRadius: 10, width: '100%', maxWidth: 400,
            background: correct ? 'var(--green-soft)' : 'var(--red-soft)',
            border: `1.5px solid ${correct ? 'var(--green)' : 'var(--red)'}`,
          }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 4 }}>You said:</div>
            {heard ? (
              <div className="ks-kr" style={{ fontSize: 20, fontWeight: 700, color: correct ? 'var(--green)' : 'var(--red)' }}>{heard}</div>
            ) : (
              <div style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--text)' }}>
                <b>Nothing heard.</b> {RECOGNITION_ERRORS[recError] || 'Start speaking right after pressing the mic, a little slower and louder, then press stop.'}
              </div>
            )}
            {!correct && heard && (
              <div style={{ marginTop: 6, fontSize: 13, color: 'var(--text-2)' }}>
                Expected: <span className="ks-kr" style={{ fontWeight: 600 }}>{current.hangul}</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ marginTop: 18, display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
        {heard === null ? (
          <button onClick={isListening ? stopListening : startListening} style={{
            width: 64, height: 64, borderRadius: '50%', border: 'none', cursor: 'pointer',
            background: isListening ? 'var(--t-danger)' : 'var(--t-primary)',
            color: isListening ? '#FFFFFF' : 'var(--t-on-primary)', fontSize: 24,
            boxShadow: isListening ? '0 0 0 8px rgba(239,68,68,0.2)' : 'none',
            transition: 'all 0.2s',
          }} title={isListening ? 'Stop listening' : 'Start speaking'}>
            {isListening ? <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg> : <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1"/><line x1="12" y1="18" x2="12" y2="22"/></svg>}
          </button>
        ) : (
          <>
            {!correct && (
              <button className="ks-btn-ghost" onClick={tryAgain}>Try again</button>
            )}
            <button className="ks-btn" onClick={next}>
              {idx + 1 >= queue.length ? 'See results' : 'Next →'}
            </button>
          </>
        )}
      </div>
      {isListening && (
        <div style={{ textAlign: 'center', marginTop: 10, fontSize: 13, color: 'var(--red)', fontWeight: 600 }}>
          {live ? <>Hearing: <span className="ks-kr">{live}</span></> : 'Listening… press stop when done speaking'}
        </div>
      )}
    </>
  );
}
