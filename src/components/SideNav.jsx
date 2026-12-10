import React, { useState } from 'react';
import Logo from './Logo';
import NavIcon from './NavIcon';
import { useAuth } from '../contexts/AuthContext';

// New design navigation: a left menu that collapses to an icon rail (remembered per browser).
const GROUPS = [
  { label: null, items: ['today', 'tracker', 'practice'] },
  { label: 'Learn', items: ['vocab', 'grammar', 'library', 'songs', 'writing'] },
];
const LABELS = {
  today: 'Today', practice: 'Practice', vocab: 'Words', grammar: 'Grammar', library: 'Library',
  songs: 'Songs', writing: 'Writing', tracker: 'Tracker', tools: 'Settings',
};

const PanelIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></svg>
);

export default function SideNav({ view, onNavigate, counts, open, collapsed, onToggleCollapsed, goal, displayName }) {
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState('');
  const handleLogout = async () => {
    const { error } = await logout();
    setLogoutError(error ?? '');
  };
  const shownName = displayName || (user?.name || '').split(' ')[0] || user?.email || '';
  const initial = (shownName || '?').trim()[0].toUpperCase();

  const item = (id) => {
    const count = id === 'today' ? counts.today : id === 'vocab' ? counts.vocab : null;
    return (
      <button key={id} className={`ks-ds-nv${view === id ? ' on' : ''}`} onClick={() => onNavigate(id)}
        title={collapsed ? LABELS[id] : undefined} aria-current={view === id ? 'page' : undefined}>
        <NavIcon name={id} size={19} />
        <span className="ks-ds-nv-label">{LABELS[id]}</span>
        {count ? <span className={`ks-ds-nv-n${id === 'today' ? ' strong' : ''}`}>{count}</span> : null}
        {collapsed && id === 'today' && counts.today ? <i className="ks-ds-dot" aria-label={`${counts.today} due`} /> : null}
      </button>
    );
  };

  return (
    <aside className={`ks-ds-side${collapsed ? ' rail' : ''}${open ? ' open' : ''}`} aria-label="Main menu">
      <div className="ks-ds-logo">
        <Logo wordmark={!collapsed} />
        <button className="ks-ds-tog" onClick={onToggleCollapsed} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} title={collapsed ? 'Expand menu' : 'Collapse menu'}>
          <PanelIcon />
        </button>
      </div>
      <nav className="ks-ds-nav">
        {GROUPS.map(g => (
          <div key={g.label || 'main'} className="ks-ds-group">
            {g.label && <div className="ks-ds-nl">{g.label}</div>}
            {g.items.map(item)}
          </div>
        ))}
      </nav>
      {!collapsed && goal && (
        <div className="ks-ds-goal">
          <div className="ks-ds-goal-row"><span>Today</span><b>{goal.done} / {goal.total}</b></div>
          <div className="ks-ds-goal-bar"><i style={{ width: `${goal.total ? Math.min(100, Math.round(goal.done / goal.total * 100)) : 0}%` }} /></div>
        </div>
      )}
      <div className="ks-ds-foot">
        {item('tools')}
        {user && (
          <div className="ks-ds-user">
            <span className="ks-ds-av" aria-hidden="true">{initial}</span>
            <span className="ks-ds-nv-label ks-ds-email" title={user.email}>{shownName}</span>
            {!collapsed && <button className="ks-ds-signout" onClick={handleLogout}>Sign out</button>}
          </div>
        )}
        {logoutError && <div className="ks-ds-error">{logoutError}</div>}
      </div>
    </aside>
  );
}
