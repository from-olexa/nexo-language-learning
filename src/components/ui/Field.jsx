import React from 'react';

export default function Field({ label, children }) {
  return <div><label className="ks-label">{label}</label>{children}</div>;
}
