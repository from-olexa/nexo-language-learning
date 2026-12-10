import React from 'react';

// The Nexo logo: the "review orbit" mark (a ring with a dot going round it: words come back on a cycle)
// and the wordmark. The ring takes the text colour, the dot the theme's accent (--t-illus), so it follows the theme.
export function LogoMark({ size = 26 }) {
  return (
    <svg className="ks-logo-mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" strokeWidth="6.5" />
      <circle cx="35.5" cy="14" r="5.5" fill="var(--t-illus, #B5DB98)" />
    </svg>
  );
}

export default function Logo({ size = 28, wordmark = true, className = '' }) {
  return (
    <span className={`ks-logo ${className}`} role="img" aria-label="Nexo">
      <LogoMark size={size} />
      {wordmark && <span className="ks-logo-word" aria-hidden="true">nexo</span>}
    </span>
  );
}
