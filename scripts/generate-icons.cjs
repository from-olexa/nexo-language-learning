// Nexo brand icon generator
// Design: dark purple gradient rounded square, stylised N with connection nodes

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function drawIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const r = size * 0.22; // corner radius

  // ── Background: deep purple gradient ────────────────────────────────────
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0,   '#7c6ff7');
  grad.addColorStop(0.5, '#6b5cf6');
  grad.addColorStop(1,   '#4a38d4');

  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(size - r, 0);
  ctx.arcTo(size, 0, size, r, r);
  ctx.lineTo(size, size - r);
  ctx.arcTo(size, size, size - r, size, r);
  ctx.lineTo(r, size);
  ctx.arcTo(0, size, 0, size - r, r);
  ctx.lineTo(0, r);
  ctx.arcTo(0, 0, r, 0, r);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // ── Subtle inner glow ────────────────────────────────────────────────────
  const glow = ctx.createRadialGradient(size * 0.38, size * 0.35, 0, size * 0.5, size * 0.5, size * 0.6);
  glow.addColorStop(0,   'rgba(255,255,255,0.12)');
  glow.addColorStop(1,   'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.fillStyle = glow;
  ctx.fill();

  // ── Nexo N — geometric construction ─────────────────────────────────────
  // Four anchor points: top-left, top-right, bottom-left, bottom-right
  const pad   = size * 0.215;
  const thick = size * 0.115;     // stroke width

  const tl = { x: pad,          y: pad };
  const tr = { x: size - pad,   y: pad };
  const bl = { x: pad,          y: size - pad };
  const br = { x: size - pad,   y: size - pad };

  ctx.lineCap  = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = thick;

  // Left vertical stroke
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.stroke();

  // Right vertical stroke
  ctx.beginPath();
  ctx.moveTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.stroke();

  // Diagonal stroke (top-left → bottom-right)
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(br.x, br.y);
  ctx.stroke();

  // ── Connection nodes at the four corners of the N ───────────────────────
  const nodeR   = thick * 0.82;
  const nodes   = [tl, tr, bl, br];
  const nodeFill = ctx.createRadialGradient(0, 0, 0, 0, 0, nodeR);

  nodes.forEach(({ x, y }) => {
    // White filled circle
    ctx.beginPath();
    ctx.arc(x, y, nodeR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.98)';
    ctx.fill();

    // Subtle purple ring
    ctx.beginPath();
    ctx.arc(x, y, nodeR * 1.45, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = thick * 0.18;
    ctx.stroke();
  });

  return canvas;
}

const outDir = path.join(__dirname, '..', 'public');
fs.mkdirSync(outDir, { recursive: true });

[
  { size: 512, name: 'icon-512.png' },
  { size: 192, name: 'icon-192.png' },
  { size: 180, name: 'apple-touch-icon.png' },
  { size: 32,  name: 'favicon.png' },
].forEach(({ size, name }) => {
  const canvas = drawIcon(size);
  const buf    = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(outDir, name), buf);
  console.log(`✓  ${name}  (${size}×${size})`);
});

console.log('\nNexo icons generated.');
