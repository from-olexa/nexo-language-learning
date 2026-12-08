import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary] Uncaught error:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'var(--bg, #f5f5f7)', padding: 24,
        }}>
          <div style={{
            background: 'var(--card, #fff)', border: '1.5px solid var(--border, #e0e0e0)',
            borderRadius: 16, padding: '40px 32px', maxWidth: 420, textAlign: 'center',
          }}>
            <p style={{ fontWeight: 700, fontSize: 18, margin: '0 0 8px' }}>Something went wrong</p>
            <p style={{ color: 'var(--text-2, #666)', fontSize: 14, margin: '0 0 24px', lineHeight: 1.6 }}>
              An unexpected error occurred. Your data is safe — reload to continue.
            </p>
            <p style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-3, #999)', margin: '0 0 24px', wordBreak: 'break-word' }}>
              {this.state.error.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                background: '#1a1a22', color: '#fff', border: 'none', borderRadius: 8,
                padding: '10px 24px', fontWeight: 600, fontSize: 14, cursor: 'pointer',
              }}
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
