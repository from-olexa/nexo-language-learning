import React from 'react';

// Line-art illustrations that follow the theme. Each drawing is stored as three masks in public/illus/
// (lines, accent fills, white areas); every layer is painted with a theme colour, so a drawing is green
// in Sage, sky blue in Butter, and so on. Names: ai, coming-soon, excited, gamepad, happy, highfive, idea,
// laptop, movie, reading, relaxed, running, speaking, stats, thumbscheck, tracker, welcome.
export default function Illustration({ name, size = 180, className = '', style }) {
  const layer = (part) => ({ WebkitMaskImage: `url(/illus/${name}-${part}.png)`, maskImage: `url(/illus/${name}-${part}.png)` });
  return (
    <span className={`ks-illus ${className}`} style={{ width: size, height: size, ...style }} aria-hidden="true">
      <span className="paper" style={layer('paper')} />
      <span className="accent" style={layer('accent')} />
      <span className="ink" style={layer('ink')} />
    </span>
  );
}
