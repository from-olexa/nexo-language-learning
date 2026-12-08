import React from 'react';

export default function Stat({ num, label, accent }) {
  return (
    <div className="ks-stat">
      <div className="ks-stat-num" style={accent ? { color: 'var(--accent)' } : {}}>{num}</div>
      <div className="ks-stat-label">{label}</div>
    </div>
  );
}
