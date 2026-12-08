import React from 'react';
import PageHeader from '../components/PageHeader';

export default function Placeholder({ title, emoji, desc }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="ks-placeholder">
        <img src="/illus-coming-soon.png" alt="" aria-hidden="true" style={{ width: 220, height: 170, objectFit: 'contain', marginBottom: 8 }} />
        <h3>Coming soon</h3>
        <p style={{ maxWidth: 540, margin: '0 auto' }}>{desc}</p>
      </div>
    </>
  );
}
