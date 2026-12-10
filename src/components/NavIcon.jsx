import React from 'react';

const ICONS = {
  today: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="16" height="15" rx="2"/>
      <path d="M14 2v2M6 2v2M2 8h16"/>
    </svg>
  ),
  stats: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17V10M8 17V6M13 17V10M17 17V3"/>
    </svg>
  ),
  tracker: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2a5 5 0 0 1 5 5c0 4-5 10-5 10S5 11 5 7a5 5 0 0 1 5-5z"/>
      <circle cx="10" cy="7" r="2"/>
    </svg>
  ),
  vocab: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H2V3z"/>
      <path d="M18 3h-6a3 3 0 0 0-3 3v11a2 2 0 0 1 2-2h7V3z"/>
    </svg>
  ),
  grammar: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h2"/>
      <path d="M14 3h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2"/>
      <path d="M7 8h6M7 12h4"/>
    </svg>
  ),
  practice: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="16" height="11" rx="2"/>
      <path d="M6 2h8M8 18h4"/>
    </svg>
  ),
  library: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="3.5" height="14" rx="1"/>
      <rect x="8" y="3" width="3.5" height="14" rx="1"/>
      <path d="m13.2 4.2 3.3-.9 2.6 13.1-3.3.9z"/>
    </svg>
  ),
  songs: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5.5" cy="15.5" r="2"/>
      <circle cx="14.5" cy="13.5" r="2"/>
      <path d="M7.5 15.5V5l9-2v10.5"/>
    </svg>
  ),
  writing: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 2.5a2 2 0 0 1 2.83 2.83L6 15.5l-3.5.7.7-3.5L13.5 2.5z"/>
    </svg>
  ),
  tools: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="2.5"/>
      <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.22 4.22l1.42 1.42M14.36 14.36l1.42 1.42M4.22 15.78l1.42-1.42M14.36 5.64l1.42-1.42"/>
    </svg>
  ),
};

export default function NavIcon({ name, size = 18 }) {
  const icon = ICONS[name];
  if (!icon) return null;
  return (
    <span style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {React.cloneElement(icon, { width: size, height: size })}
    </span>
  );
}
