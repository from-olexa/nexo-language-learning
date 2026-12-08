import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Typewriter from '../components/Typewriter';

export default function AuthPage() {
  const { signIn, signUp, syncing } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (!email.trim() || password.length < 6) {
      setError('Email and password (min 6 characters) are required.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) setError(error.message);
      } else {
        const result = await signUp(email.trim(), password);
        if (result.error) { setError(result.error.message); return; }
        if (result.needsConfirmation) {
          setInfo('Check your email for a confirmation link, then come back and log in.');
          setMode('login');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  if (syncing) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 14 }}>
          <div style={{ marginBottom: 8 }}>Syncing your data…</div>
          <div style={{ fontSize: 12 }}>This only takes a moment.</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', width: '100%', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 400, width: '100%' }}>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.35, letterSpacing: '-0.02em', marginBottom: 20, minHeight: 76 }}>
            <Typewriter
              prefix="You don't have to be"
              texts={['fluent. Just consistent.', 'fast. Just here.', 'perfect. Just present.', 'ready. Just back.', 'sure. Just curious.']}
              speed={70}
              deleteSpeed={35}
              waitTime={2200}
            />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-3)' }}>
            {mode === 'login' ? 'Sign in to access your data on any device.' : 'Your data will sync across all your devices.'}
          </div>
        </div>

        <div className="ks-card" style={{ padding: 28 }}>
          <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-3)', marginBottom: 6 }}>Email</div>
              <input
                className="ks-input"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={loading}
              />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-3)', marginBottom: 6 }}>Password</div>
              <input
                className="ks-input"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="min 6 characters"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                disabled={loading}
              />
            </div>

            {error && (
              <div style={{ fontSize: 13, color: 'var(--red)', padding: '10px 14px', background: 'var(--red-soft)', borderRadius: 8 }}>
                {error}
              </div>
            )}
            {info && (
              <div style={{ fontSize: 13, color: 'var(--green)', padding: '10px 14px', background: 'var(--green-soft)', borderRadius: 8 }}>
                {info}
              </div>
            )}

            <button className="ks-btn" type="submit" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', textAlign: 'center', fontSize: 13, color: 'var(--text-3)' }}>
            {mode === 'login' ? (
              <>No account yet?{' '}
                <button className="ks-btn-ghost" style={{ fontSize: 13, padding: '2px 6px' }} onClick={() => { setMode('signup'); setError(''); setInfo(''); }}>
                  Sign up
                </button>
              </>
            ) : (
              <>Already have an account?{' '}
                <button className="ks-btn-ghost" style={{ fontSize: 13, padding: '2px 6px' }} onClick={() => { setMode('login'); setError(''); setInfo(''); }}>
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
