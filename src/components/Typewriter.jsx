import { useEffect, useState } from 'react';

export default function Typewriter({ prefix, texts, speed = 65, deleteSpeed = 30, waitTime = 1800 }) {
  const [displayText, setDisplayText] = useState('');
  const [textIndex, setTextIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = texts[textIndex];
    let timeout;
    if (isDeleting) {
      if (displayText === '') {
        setIsDeleting(false);
        setTextIndex(i => (i + 1) % texts.length);
        setCharIndex(0);
      } else {
        timeout = setTimeout(() => setDisplayText(t => t.slice(0, -1)), deleteSpeed);
      }
    } else {
      if (charIndex < current.length) {
        timeout = setTimeout(() => {
          setDisplayText(t => t + current[charIndex]);
          setCharIndex(i => i + 1);
        }, speed);
      } else {
        timeout = setTimeout(() => setIsDeleting(true), waitTime);
      }
    }
    return () => clearTimeout(timeout);
  }, [displayText, charIndex, isDeleting, textIndex, texts, speed, deleteSpeed, waitTime]);

  return (
    <span>
      {prefix && (
        <span style={{ color: 'var(--text-3)' }}>{prefix}<br /></span>
      )}
      <span style={{ color: 'var(--text-1)' }}>{displayText}</span>
      <span className="ks-cursor" style={{ color: 'var(--accent-deep, var(--accent))' }}>|</span>
    </span>
  );
}
