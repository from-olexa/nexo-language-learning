import React, { useState } from 'react';
import { NAV_MAIN } from '../constants';
import { useAuth } from '../contexts/AuthContext';

export default function Sidebar({ view, onNavigate, counts, open, language, darkMode, onToggleDark }) {
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState('');
  const handleLogout = async () => {
    const { error } = await logout();
    setLogoutError(error ?? '');
  };
  return (
    <aside className={`ks-sidebar ${open ? 'open' : ''}`}>
      <div className="ks-sidebar-header">
        <div className="ks-sidebar-brand">
          <span className="ks-sidebar-brand-name">Nexo</span>
        </div>
        {language && (
          <div className="ks-sidebar-lang">{language}</div>
        )}
      </div>
      {NAV_MAIN.map((group, gi) => (
        <div key={group.section}>
          {gi > 0 && <div className="ks-sidebar-divider" />}
          {group.items.map(item => (
            <button key={item.id} className={`ks-nav-item ${view === item.id ? 'active' : ''}`} onClick={() => onNavigate(item.id)}>
              <span>{item.label}</span>
              {counts[item.id] && item.id !== 'practice' ? <span className="ks-nav-count">{counts[item.id]}</span> : null}
            </button>
          ))}
        </div>
      ))}
      <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', padding: '10px 10px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          onClick={onToggleDark}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="ks-sidebar-utility-btn"
        >
          {darkMode ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          )}
          {darkMode ? 'Light mode' : 'Dark mode'}
        </button>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingBottom: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{user.email}</span>
            <button onClick={handleLogout} className="ks-sidebar-utility-btn" style={{ flexShrink: 0, whiteSpace: 'nowrap', width: 'auto', fontSize: 11, padding: '2px 4px' }}>
              Sign out
            </button>
          </div>
        )}
        {logoutError && <div style={{ fontSize: 11, color: 'var(--red)', paddingBottom: 4 }}>{logoutError}</div>}
      </div>
    </aside>
  );
}
