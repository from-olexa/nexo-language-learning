import React from 'react';

export default function PageHeader({ title, subtitle, right }) {
  return (
    <div className="ks-page-header">
      <div>
        <h1 className="ks-page-title">{title}</h1>
        {subtitle && <div className="ks-page-subtitle">{subtitle}</div>}
      </div>
      {right && <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>{right}</div>}
    </div>
  );
}
