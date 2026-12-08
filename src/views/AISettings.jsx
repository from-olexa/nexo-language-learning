import React, { useState } from 'react';
import { useAISettings } from '../hooks/useAISettings';
import { testConnection } from '../lib/ai';

const PROVIDERS = {
  gemini: {
    label: 'Google Gemini',
    note: 'Free tier — 15 req/min, no credit card needed.',
    link: 'https://aistudio.google.com/app/apikey',
    linkText: 'Get free key at aistudio.google.com',
    placeholder: 'AIzaSy…',
  },
  groq: {
    label: 'Groq',
    note: 'Free tier — very fast, no credit card needed.',
    link: 'https://console.groq.com/keys',
    linkText: 'Get free key at console.groq.com',
    placeholder: 'gsk_…',
  },
  anthropic: {
    label: 'Anthropic (Claude)',
    note: 'Paid — ~$0.01 per session at Haiku pricing.',
    link: 'https://console.anthropic.com/settings/keys',
    linkText: 'Get key at console.anthropic.com',
    placeholder: 'sk-ant-api03-…',
  },
};

export default function AISettings() {
  const { apiKey, provider, saveSettings } = useAISettings();
  const [editing, setEditing] = useState(false);
  const [draftProvider, setDraftProvider] = useState('gemini');
  const [draftKey, setDraftKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const startEdit = () => {
    setDraftProvider(provider);
    setDraftKey(apiKey);
    setStatus(null);
    setEditing(true);
  };

  const cancel = () => { setEditing(false); setStatus(null); };

  const save = async () => {
    await saveSettings(draftProvider, draftKey);
    setEditing(false);
    setStatus(null);
  };

  const test = async () => {
    setTesting(true); setStatus(null);
    try {
      await testConnection(draftProvider, draftKey || apiKey);
      setStatus('ok');
    } catch (e) {
      setStatus('error');
      setStatusMsg(e.message);
    } finally {
      setTesting(false);
    }
  };

  const prov = PROVIDERS[draftProvider] || PROVIDERS.gemini;
  const currentLabel = PROVIDERS[provider]?.label ?? 'Gemini';
  const masked = apiKey ? `••••••••${apiKey.slice(-4)}` : '';

  return (
    <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: editing ? 16 : 0 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>AI Settings</div>
          {!editing && (
            <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>
              {apiKey
                ? `${currentLabel} · key configured (${masked})`
                : 'No API key — AI features are hidden until you add one'}
            </div>
          )}
        </div>
        {!editing && (
          <button className="ks-btn-ghost" style={{ fontSize: 13 }} onClick={startEdit}>
            {apiKey ? 'Edit' : 'Set up'}
          </button>
        )}
      </div>

      {editing && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Provider toggle */}
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8 }}>AI provider</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {Object.entries(PROVIDERS).map(([key, p]) => (
                <button key={key}
                  onClick={() => { setDraftProvider(key); setDraftKey(''); setStatus(null); }}
                  style={{
                    padding: '7px 16px', borderRadius: 8, fontSize: 13, cursor: 'pointer',
                    fontWeight: draftProvider === key ? 700 : 400,
                    border: `1.5px solid ${draftProvider === key ? 'var(--accent)' : 'var(--border)'}`,
                    background: draftProvider === key ? 'var(--accent-soft)' : 'var(--surface)',
                    color: draftProvider === key ? 'var(--accent)' : 'var(--text-2)',
                  }}>
                  {p.label}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>{prov.note}</div>
          </div>

          {/* Key input */}
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>
              API key —{' '}
              <a href={prov.link} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
                {prov.linkText}
              </a>
            </div>
            <input className="ks-input" type="password" value={draftKey}
              onChange={e => { setDraftKey(e.target.value); setStatus(null); }}
              placeholder={prov.placeholder} autoComplete="off" />
          </div>

          {status === 'ok' && (
            <div style={{ fontSize: 13, color: 'var(--green)', padding: '8px 12px', background: 'var(--green-soft)', borderRadius: 8 }}>
              ✓ Connection works
            </div>
          )}
          {status === 'error' && (
            <div style={{ fontSize: 13, color: 'var(--red)', padding: '8px 12px', background: 'var(--red-soft)', borderRadius: 8 }}>
              {statusMsg}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="ks-btn" onClick={save} disabled={!draftKey.trim()}>Save</button>
            <button className="ks-btn-ghost" onClick={test} disabled={testing || !draftKey.trim()}>
              {testing ? 'Testing…' : 'Test connection'}
            </button>
            <button className="ks-btn-ghost" onClick={cancel}>Cancel</button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-3)', lineHeight: 1.6 }}>
            Stored locally in your browser only. Never synced to the cloud.
          </div>
        </div>
      )}
    </div>
  );
}
