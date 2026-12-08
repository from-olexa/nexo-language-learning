export default function LoadingScreen({ message = 'Loading' }) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)',
    }}>
      <div style={{ fontSize: 14, color: 'var(--text-3)' }}>{message}…</div>
    </div>
  );
}
