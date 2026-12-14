// Small flat icons ("props") drawn in code. Each draws centred at (0,0) within about 200x200 at scale 1.
import { rr, fillRR, circle, ellipse, poly, rect, line, shade, withShadow, FONT_TITLE } from './gfx.js';

const D = {
  bulb(ctx) { circle(ctx, 0, -20, 70, '#ffe16b'); circle(ctx, -20, -40, 18, '#fff6c4'); rect(ctx, -32, 40, 64, 20, '#9aa0ad'); rect(ctx, -28, 60, 56, 16, '#7d8391'); rect(ctx, -20, 76, 40, 12, '#5d6270'); },
  tv(ctx) { fillRR(ctx, -100, -75, 200, 140, 16, '#2b2d38'); rect(ctx, -86, -62, 172, 114, '#6ec6ff'); line(ctx, -30, -110, 0, -78, '#2b2d38', 8); line(ctx, 30, -110, 0, -78, '#2b2d38', 8); rect(ctx, -50, 65, 100, 14, '#2b2d38'); },
  candle(ctx) { circle(ctx, 0, -70, 50, 'rgba(255,200,90,0.3)'); rect(ctx, -24, -40, 48, 120, '#f3ead2'); ellipse(ctx, 0, -70, 16, 30, '#ffb636'); ellipse(ctx, 0, -62, 7, 14, '#fff1b0'); ellipse(ctx, 0, 82, 50, 12, '#c9a14a'); },
  key(ctx) { ctx.lineWidth = 24; ctx.strokeStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(-45, 0, 40, 0, 7); ctx.stroke(); rect(ctx, -5, -12, 120, 24, '#f2c14e'); rect(ctx, 70, 12, 18, 30, '#f2c14e'); rect(ctx, 98, 12, 18, 22, '#f2c14e'); },
  diamond(ctx) { poly(ctx, [-80, -30, -45, -70, 45, -70, 80, -30, 0, 80], '#7fd6ff'); poly(ctx, [-80, -30, 80, -30, 0, 80], '#46b6f0'); poly(ctx, [-45, -70, -20, -30, 20, -30, 45, -70], '#c4efff'); line(ctx, -20, -30, 0, 80, '#9ae2ff', 4); line(ctx, 20, -30, 0, 80, '#9ae2ff', 4); },
  phone(ctx) { fillRR(ctx, -55, -95, 110, 190, 20, '#2b2d38'); rect(ctx, -44, -78, 88, 140, '#79d18f'); circle(ctx, 0, 78, 8, '#888'); },
  cake(ctx) { fillRR(ctx, -90, -10, 180, 90, 12, '#f2a2c0'); fillRR(ctx, -90, -10, 180, 26, 12, '#fff3f8'); for (let x = -70; x <= 70; x += 35) circle(ctx, x, 16, 9, '#e8574b'); rect(ctx, -6, -60, 12, 50, '#7fb6ff'); ellipse(ctx, 0, -72, 8, 14, '#ffb636'); },
  clock(ctx) { circle(ctx, 0, 0, 90, '#2b2d38'); circle(ctx, 0, 0, 76, '#ffffff'); line(ctx, 0, 0, 0, -50, '#2b2d38', 10); line(ctx, 0, 0, 36, 16, '#2b2d38', 10); circle(ctx, 0, 0, 10, '#e8574b'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; circle(ctx, Math.sin(a) * 62, -Math.cos(a) * 62, 5, '#2b2d38'); } },
  money(ctx) { ellipse(ctx, 0, 30, 85, 70, '#c9a14a'); poly(ctx, [-35, -40, 35, -40, 20, -60, -20, -60], '#a8812f'); ctx.fillStyle = '#fff6c4'; ctx.font = `90px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 38); },
  book(ctx) { fillRR(ctx, -85, -70, 170, 140, 10, '#3f6fb0'); rect(ctx, -70, -60, 140, 120, '#f5f1e6'); rect(ctx, -4, -60, 8, 120, '#3f6fb0'); for (let y = -40; y < 50; y += 22) { line(ctx, -58, y, -16, y, '#b9b2a2', 4); line(ctx, 16, y, 58, y, '#b9b2a2', 4); } },
  letter(ctx) { rect(ctx, -95, -62, 190, 124, '#f5f1e6'); poly(ctx, [-95, -62, 0, 15, 95, -62], '#e6dfcc'); line(ctx, -95, -62, 0, 15, '#c9bfa6', 5); line(ctx, 95, -62, 0, 15, '#c9bfa6', 5); circle(ctx, 0, 15, 18, '#d93a3a'); },
  footprint(ctx) { [[-35, 20, -0.2], [35, -30, 0.2]].forEach(([x, y, r]) => { ellipse(ctx, x, y, 26, 46, '#6b4a33', r); circle(ctx, x - 10 + r * 30, y - 60, 12, '#6b4a33'); circle(ctx, x + 10 + r * 30, y - 58, 10, '#6b4a33'); }); },
  cup(ctx) { ctx.lineWidth = 16; ctx.strokeStyle = '#f5f1e6'; ctx.beginPath(); ctx.arc(70, 0, 30, -1.4, 1.4); ctx.stroke(); poly(ctx, [-70, -50, 70, -50, 55, 70, -55, 70], '#f5f1e6'); ellipse(ctx, 0, -50, 70, 14, '#8a5a34'); for (const x of [-20, 20]) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, -70); ctx.quadraticCurveTo(x + 14, -90, x, -110); ctx.stroke(); } },
  umbrella(ctx) { ctx.beginPath(); ctx.moveTo(-100, 0); ctx.quadraticCurveTo(0, -130, 100, 0); ctx.closePath(); ctx.fillStyle = '#e8574b'; ctx.fill(); line(ctx, 0, -10, 0, 90, '#5a3a24', 8); ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(-15, 90, 15, 0, Math.PI); ctx.stroke(); },
  laptop(ctx) { fillRR(ctx, -85, -70, 170, 110, 10, '#2b2d38'); rect(ctx, -74, -60, 148, 90, '#8fd0ff'); poly(ctx, [-110, 45, 110, 45, 90, 70, -90, 70], '#9aa0ad'); },
  car(ctx) { fillRR(ctx, -110, -10, 220, 60, 20, '#e8574b'); poly(ctx, [-60, -10, -35, -60, 45, -60, 70, -10], '#e8574b'); poly(ctx, [-48, -14, -30, -50, 4, -50, 4, -14], '#bfe3f5'); poly(ctx, [12, -14, 12, -50, 40, -50, 58, -14], '#bfe3f5'); circle(ctx, -60, 52, 26, '#2b2d38'); circle(ctx, 60, 52, 26, '#2b2d38'); circle(ctx, -60, 52, 10, '#9aa0ad'); circle(ctx, 60, 52, 10, '#9aa0ad'); },
  painting(ctx) { fillRR(ctx, -100, -80, 200, 160, 6, '#c79a3a'); rect(ctx, -84, -64, 168, 128, '#79c6f5'); poly(ctx, [-84, 64, -30, -10, 20, 40, 50, 10, 84, 64], '#3f9a4a'); circle(ctx, 45, -30, 18, '#ffd84d'); },
  door(ctx) { fillRR(ctx, -70, -110, 140, 220, 10, '#8a5a34'); ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 6; rr(ctx, -50, -90, 100, 80, 6); ctx.stroke(); rr(ctx, -50, 10, 100, 80, 6); ctx.stroke(); circle(ctx, 45, 5, 10, '#f2c14e'); },
  trophy(ctx) { ctx.lineWidth = 16; ctx.strokeStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(-70, -40, 30, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(70, -40, 30, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-65, -80); ctx.lineTo(65, -80); ctx.quadraticCurveTo(60, 20, 0, 30); ctx.quadraticCurveTo(-60, 20, -65, -80); ctx.fillStyle = '#ffcf3f'; ctx.fill(); rect(ctx, -12, 28, 24, 36, '#e0a82a'); fillRR(ctx, -50, 62, 100, 26, 6, '#8a5a34'); ellipse(ctx, -25, -45, 10, 26, 'rgba(255,255,255,0.45)'); },
  question(ctx) { circle(ctx, 0, 0, 92, '#7a4ab0'); ctx.fillStyle = '#ffffff'; ctx.font = `140px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 4, 14); },
  pizza(ctx) { poly(ctx, [0, 90, -90, -70, 90, -70], '#f2c14e'); ellipse(ctx, 0, -70, 92, 22, '#c98a3a'); for (const [x, y] of [[-30, -30], [25, -40], [0, 20], [-10, -55]]) circle(ctx, x, y, 14, '#d93a3a'); },
  cat(ctx) { ellipse(ctx, 0, 40, 70, 55, '#f0a050'); circle(ctx, 0, -30, 55, '#f0a050'); poly(ctx, [-50, -55, -40, -105, -10, -75], '#f0a050'); poly(ctx, [50, -55, 40, -105, 10, -75], '#f0a050'); circle(ctx, -20, -35, 8, '#2b2d38'); circle(ctx, 20, -35, 8, '#2b2d38'); poly(ctx, [-8, -15, 8, -15, 0, -5], '#e8574b'); },
  dog(ctx) { ellipse(ctx, 0, 45, 70, 50, '#b0784a'); circle(ctx, 0, -30, 55, '#c8905a'); ellipse(ctx, -55, -20, 20, 45, '#7a4a2a', 0.3); ellipse(ctx, 55, -20, 20, 45, '#7a4a2a', -0.3); circle(ctx, -18, -38, 8, '#2b2d38'); circle(ctx, 18, -38, 8, '#2b2d38'); ellipse(ctx, 0, -10, 16, 11, '#2b2d38'); },
  camera(ctx) { fillRR(ctx, -95, -55, 190, 125, 18, '#2b2d38'); rect(ctx, -40, -80, 80, 30, '#2b2d38'); circle(ctx, 0, 8, 46, '#9aa0ad'); circle(ctx, 0, 8, 30, '#3b6fb0'); circle(ctx, 60, -30, 9, '#e8574b'); },
  gift(ctx) { rect(ctx, -80, -30, 160, 110, '#e8574b'); rect(ctx, -90, -55, 180, 35, '#ff7a6b'); rect(ctx, -12, -55, 24, 135, '#f2c14e'); ellipse(ctx, -28, -70, 28, 16, '#f2c14e', -0.4); ellipse(ctx, 28, -70, 28, 16, '#f2c14e', 0.4); },
};
export const PROP_NAMES = Object.keys(D);

export function drawProp(ctx, name, x, y, size = 1, rot = 0) {
  const f = D[name] || D.question;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size, size);
  withShadow(ctx, 'rgba(0,0,0,0.35)', 18, 8, () => f(ctx));
  ctx.restore();
}

// Red X drawn over something (centre x,y, half-size r)
export function drawCross(ctx, x, y, r, progress = 1) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = r * 0.22; ctx.strokeStyle = '#ff2d3d';
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 10;
  const p1 = Math.min(1, progress * 2), p2 = Math.max(0, progress * 2 - 1);
  ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x - r + 2 * r * p1, y - r + 2 * r * p1); ctx.stroke();
  if (p2 > 0) { ctx.beginPath(); ctx.moveTo(x + r, y - r); ctx.lineTo(x + r - 2 * r * p2, y - r + 2 * r * p2); ctx.stroke(); }
  ctx.restore();
}
