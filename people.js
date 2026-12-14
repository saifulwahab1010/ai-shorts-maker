// Built-in cartoon people. Look is picked from the role (chef, maid, detective...) and the name,
// so the same name always looks the same. Uploaded PNG characters are drawn by drawImageCharacter.
import { rng, hash, shade, rr, fillRR, circle, ellipse, poly, rect, line, withShadow } from './gfx.js';

const SKINS = ['#f2c6a0', '#e0ac82', '#c98e62', '#a8714a', '#f5d2b5', '#d9a074'];
const HAIRS = ['#2b1d16', '#3b2a20', '#1a1a1a', '#5a3a22', '#7a4a2a', '#c48a3a'];
const OUTFITS = ['#3f6fb0', '#e8574b', '#3fae6a', '#a66bd8', '#f29a3a', '#2fa6a6', '#d85a8a', '#5a6a8a'];

const ROLE_LOOK = {
  chef:      { outfit: '#f5f5f5', pants: '#2b2d38', hat: 'chef', extra: 'scarf', hair: 'short' },
  maid:      { outfit: '#4a5aa8', pants: '#2b2d38', extra: 'apron', hair: 'bun', dress: true, headband: true },
  gardener:  { outfit: '#4f8f42', pants: '#3a5a8a', hat: 'straw', extra: 'overalls', hair: 'short' },
  detective: { outfit: '#a8743a', pants: '#4a3a2a', hat: 'fedora', extra: 'coat', hair: 'short', mustache: true },
  police:    { outfit: '#2f4f8a', pants: '#1f2f5a', hat: 'police', extra: 'badge', hair: 'short' },
  doctor:    { outfit: '#f5f5f5', pants: '#3a5a8a', extra: 'stetho', hair: 'short', glasses: true },
  teacher:   { outfit: '#8a5a8a', pants: '#2b2d38', hair: 'short', glasses: true },
  student:   { outfit: '#3f8fd8', pants: '#2b3a5a', hair: 'spiky', young: true },
  girl:      { outfit: '#e86a9a', pants: '#2b2d38', hair: 'long', dress: true, young: true },
  oldman:    { outfit: '#8a7a6a', pants: '#4a4a4a', hair: 'bald', beard: true, hairColor: '#d8d8d8', glasses: true },
  oldwoman:  { outfit: '#7a6aa8', pants: '#4a4a4a', hair: 'bun', hairColor: '#d8d8d8', dress: true, glasses: true },
  business:  { outfit: '#2b2d38', pants: '#2b2d38', extra: 'tie', hair: 'side' },
  thief:     { outfit: '#2b2d38', pants: '#1a1a1a', extra: 'mask', hair: 'beanie', stripes: true },
  guard:     { outfit: '#4a4a5a', pants: '#2b2d38', hat: 'cap', extra: 'badge', hair: 'short' },
  driver:    { outfit: '#3a3a4a', pants: '#2b2d38', hat: 'cap', hair: 'short' },
  farmer:    { outfit: '#c9a062', pants: '#6a5a3a', hat: 'straw', hair: 'short', mustache: true },
  shopkeeper:{ outfit: '#3fae6a', pants: '#2b2d38', extra: 'apron', hair: 'side', mustache: true },
  mother:    { outfit: '#d85a8a', pants: '#2b2d38', hair: 'long', dress: true, dupatta: true },
  father:    { outfit: '#5a7aa8', pants: '#3a3a4a', hair: 'side', mustache: true },
  king:      { outfit: '#a83a5a', pants: '#3a2a4a', hat: 'crown', extra: 'cape', hair: 'short', beard: true },
};

export function lookFor(c) {
  const r = rng(hash((c.name || c.key || 'x').toLowerCase()));
  const base = ROLE_LOOK[c.role] || {};
  const female = c.gender === 'f';
  return {
    skin: SKINS[Math.floor(r() * SKINS.length)],
    hairColor: base.hairColor || HAIRS[Math.floor(r() * HAIRS.length)],
    outfit: base.outfit || OUTFITS[Math.floor(r() * OUTFITS.length)],
    pants: base.pants || ['#2b2d38', '#3a4a6a', '#4a3a2a'][Math.floor(r() * 3)],
    hair: base.hair ? (female && ['short', 'side', 'spiky'].includes(base.hair) ? 'long' : base.hair) : (female ? (r() > 0.5 ? 'long' : 'bun') : (r() > 0.5 ? 'short' : 'side')),
    hat: base.hat || null,
    extra: base.extra || null,
    dress: base.dress ?? female,
    dupatta: base.dupatta || false,
    headband: base.headband || false,
    glasses: base.glasses || false,
    mustache: !female && (base.mustache ?? r() > 0.75),
    beard: !female && (base.beard || false),
    stripes: base.stripes || false,
    young: base.young || false,
    female,
    height: base.young ? 0.86 : 1,
  };
}

// opts: { mood, talk (0..1), t, blink (bool), gesture (0..1), shake }
export function drawPerson(ctx, L, x, y, scale, opts = {}) {
  const { mood = 'normal', talk = 0, t = 0 } = opts;
  const s = scale * L.height;
  ctx.save();
  ctx.translate(x, y);
  // breathing + talking bob
  const bob = Math.sin(t * 2.2) * 4 + talk * 6;
  const shake = mood === 'scared' ? Math.sin(t * 40) * 3 : 0;
  ctx.translate(shake, 0);
  ctx.scale(s, s);
  // shadow on the floor
  ellipse(ctx, 0, 6, 190, 30, 'rgba(0,0,0,0.25)');
  ctx.translate(0, -bob);
  const sk = L.skin, out = L.outfit;
  const gest = (opts.gesture ?? talk) * 0.5 + Math.sin(t * 3) * 0.05;

  // legs + shoes
  if (!L.dress) { fillRR(ctx, -62, -270, 54, 270, 14, L.pants); fillRR(ctx, 8, -270, 54, 270, 14, L.pants); }
  else { fillRR(ctx, -50, -150, 40, 150, 12, sk); fillRR(ctx, 10, -150, 40, 150, 12, sk); }
  ellipse(ctx, -40, -4, 46, 20, '#2b1d16'); ellipse(ctx, 40, -4, 46, 20, '#2b1d16');

  // back arm (left)
  arm(ctx, -138, -540, 0.18 - gest * 0.2, out, sk);
  // cape / coat back
  if (L.extra === 'cape') poly(ctx, [-150, -560, 150, -560, 190, -120, -190, -120], '#7a1a2a');
  if (L.dupatta) poly(ctx, [-150, -560, -70, -600, -40, -200, -170, -150], shade(out, 0.3));

  // torso
  if (L.dress) {
    poly(ctx, [-125, -570, 125, -570, 175, -140, -175, -140], out);
    rr(ctx, -125, -590, 250, 120, 40); ctx.fillStyle = out; ctx.fill();
  } else {
    fillRR(ctx, -135, -590, 270, 340, 50, out);
  }
  if (L.stripes) { ctx.save(); rr(ctx, -135, -590, 270, 340, 50); ctx.clip(); for (let yy = -570; yy < -250; yy += 50) rect(ctx, -140, yy, 280, 22, '#f5f5f5'); ctx.restore(); }
  if (L.extra === 'coat') { poly(ctx, [-135, -560, -20, -560, -10, -240, -140, -240], shade(out, -0.12)); poly(ctx, [135, -560, 20, -560, 10, -240, 140, -240], shade(out, -0.12)); for (const yy of [-470, -400, -330]) circle(ctx, -40, yy, 9, '#4a2c1c'); rect(ctx, -135, -330, 270, 26, '#4a2c1c'); }
  if (L.extra === 'apron') { fillRR(ctx, -95, -500, 190, L.dress ? 360 : 260, 24, '#f5f5f5'); line(ctx, -95, -500, -60, -585, '#f5f5f5', 14); line(ctx, 95, -500, 60, -585, '#f5f5f5', 14); }
  if (L.extra === 'overalls') { fillRR(ctx, -100, -460, 200, 210, 20, '#3a5a8a'); line(ctx, -80, -460, -80, -585, '#3a5a8a', 20); line(ctx, 80, -460, 80, -585, '#3a5a8a', 20); circle(ctx, -80, -460, 10, '#f2c14e'); circle(ctx, 80, -460, 10, '#f2c14e'); }
  if (L.extra === 'tie') { poly(ctx, [-50, -590, 0, -540, 50, -590], '#f5f5f5'); poly(ctx, [-14, -550, 14, -550, 22, -380, 0, -350, -22, -380], '#d93a3a'); }
  if (L.extra === 'scarf') { poly(ctx, [-60, -590, 60, -590, 30, -540, -30, -540], '#e8574b'); poly(ctx, [-10, -545, 20, -545, 30, -480, -20, -490], '#e8574b'); for (const yy of [-480, -420, -360]) { circle(ctx, -40, yy, 9, '#2b2d38'); circle(ctx, 40, yy, 9, '#2b2d38'); } }
  if (L.extra === 'badge') { poly(ctx, [70, -500, 80, -472, 108, -470, 86, -452, 94, -424, 70, -440, 46, -424, 54, -452, 32, -470, 60, -472], '#f2c14e'); }
  if (L.extra === 'stetho') { ctx.strokeStyle = '#3a3a4a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-50, -590); ctx.quadraticCurveTo(-70, -470, 0, -440); ctx.quadraticCurveTo(70, -470, 50, -590); ctx.stroke(); circle(ctx, 0, -430, 18, '#9aa0ad'); }

  // front arm (right): this one gestures when talking
  arm(ctx, 138, -540, -0.18 - gest * 0.9, out, sk, L.extra === 'apron' && L.female);

  // neck + head
  rect(ctx, -30, -640, 60, 60, shade(sk, -0.1));
  const hy = -720;
  // hair behind head
  if (L.hair === 'long') { fillRR(ctx, -130, hy - 90, 260, 280, 80, L.hairColor); }
  if (L.dupatta) { circle(ctx, 0, hy - 10, 140, shade(out, 0.3)); }
  // ears
  circle(ctx, -112, hy + 5, 24, sk); circle(ctx, 112, hy + 5, 24, sk);
  circle(ctx, 0, hy, 115, sk);
  if (mood === 'angry') circle(ctx, 0, hy, 115, 'rgba(230,60,60,0.18)');
  // cheeks
  ellipse(ctx, -62, hy + 38, 22, 13, 'rgba(240,110,110,0.35)'); ellipse(ctx, 62, hy + 38, 22, 13, 'rgba(240,110,110,0.35)');
  hair(ctx, L, hy);
  face(ctx, L, hy, mood, talk, opts.blink, t);
  if (L.beard) { ctx.beginPath(); ctx.moveTo(-100, hy + 20); ctx.quadraticCurveTo(-90, hy + 150, 0, hy + 165); ctx.quadraticCurveTo(90, hy + 150, 100, hy + 20); ctx.quadraticCurveTo(60, hy + 70, 0, hy + 72); ctx.quadraticCurveTo(-60, hy + 70, -100, hy + 20); ctx.fillStyle = L.hairColor; ctx.fill(); }
  if (L.extra === 'mask') { fillRR(ctx, -118, hy - 40, 236, 56, 24, '#1a1a1a'); ellipse(ctx, -42, hy - 12, 26, 18, sk); ellipse(ctx, 42, hy - 12, 26, 18, sk); eyesOnly(ctx, hy, mood, opts.blink); }
  hat(ctx, L, hy);
  ctx.restore();
}

function arm(ctx, x, y, rot, out, sk, hidden) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  fillRR(ctx, -30, -10, 60, 260, 28, shade(out, -0.08));
  circle(ctx, 0, 262, 32, sk);
  ctx.restore();
}

function hair(ctx, L, hy) {
  const c = L.hairColor;
  if (L.hair === 'bald') { ellipse(ctx, -100, hy - 20, 24, 50, c); ellipse(ctx, 100, hy - 20, 24, 50, c); return; }
  if (L.hair === 'beanie') { ctx.beginPath(); ctx.arc(0, hy - 30, 118, Math.PI, 0); ctx.fillStyle = '#d93a3a'; ctx.fill(); rect(ctx, -122, hy - 40, 244, 34, '#b02a2a'); return; }
  ctx.beginPath(); ctx.arc(0, hy - 10, 120, Math.PI * 1.02, Math.PI * 1.98); ctx.fillStyle = c; ctx.fill();
  if (L.hair === 'spiky') for (let i = -3; i <= 3; i++) poly(ctx, [i * 32 - 22, hy - 100, i * 32, hy - 160 + Math.abs(i) * 10, i * 32 + 22, hy - 100], c);
  if (L.hair === 'side') poly(ctx, [-120, hy - 20, -40, hy - 120, 110, hy - 70, 40, hy - 70], c);
  if (L.hair === 'short') { ellipse(ctx, -60, hy - 85, 70, 40, c, -0.3); ellipse(ctx, 50, hy - 90, 75, 38, c, 0.2); }
  if (L.hair === 'long') { ellipse(ctx, -95, hy - 10, 40, 90, c); ellipse(ctx, 95, hy - 10, 40, 90, c); ellipse(ctx, 0, hy - 95, 100, 40, c); }
  if (L.hair === 'bun') { circle(ctx, 0, hy - 140, 50, c); ellipse(ctx, 0, hy - 90, 110, 40, c); }
  if (L.headband) { ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(0, hy, 112, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); }
  if (L.dupatta) { ctx.beginPath(); ctx.arc(0, hy - 6, 128, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 34; ctx.strokeStyle = shade(L.outfit, 0.3); ctx.stroke(); }
}

function eyesOnly(ctx, hy, mood, blink) {
  const ey = hy - 12;
  for (const ex of [-42, 42]) {
    if (blink) { line(ctx, ex - 16, ey, ex + 16, ey, '#2b1d16', 6); continue; }
    const big = mood === 'surprised' || mood === 'scared';
    ellipse(ctx, ex, ey, big ? 20 : 17, big ? 24 : 20, '#ffffff');
    circle(ctx, ex + 2, ey + 2, big ? 8 : 10, '#2b1d16');
    circle(ctx, ex + 5, ey - 3, 3, '#ffffff');
  }
}

function face(ctx, L, hy, mood, talk, blink, t) {
  eyesOnly(ctx, hy, mood, blink);
  // eyebrows
  const by = hy - 52 - (mood === 'surprised' || mood === 'scared' ? 16 : mood === 'happy' ? 6 : 0);
  const tilt = mood === 'angry' ? 14 : mood === 'sad' || mood === 'scared' ? -12 : 0;
  line(ctx, -62, by - tilt * 0.3, -24, by + tilt, L.beard ? '#c8c8c8' : '#2b1d16', 9);
  line(ctx, 62, by - tilt * 0.3, 24, by + tilt, L.beard ? '#c8c8c8' : '#2b1d16', 9);
  if (L.glasses) { ctx.strokeStyle = '#2b2d38'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-42, hy - 12, 30, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(42, hy - 12, 30, 0, 7); ctx.stroke(); line(ctx, -12, hy - 12, 12, hy - 12, '#2b2d38', 6); }
  // nose
  ellipse(ctx, 0, hy + 18, 13, 10, shade(L.skin, -0.15));
  if (L.mustache) { ellipse(ctx, -24, hy + 40, 30, 11, L.hairColor, 0.2); ellipse(ctx, 24, hy + 40, 30, 11, L.hairColor, -0.2); }
  // mouth
  const my = hy + 62;
  const open = Math.max(0, Math.min(1, talk));
  if (mood === 'surprised' || mood === 'scared') {
    ellipse(ctx, 0, my, 18 + open * 6, 22 + open * 14, '#5a1a1a');
  } else if (open > 0.08) {
    ctx.beginPath(); ctx.moveTo(-34, my - 6);
    ctx.quadraticCurveTo(0, my - 6 + (mood === 'sad' ? -10 : 0), 34, my - 6);
    ctx.quadraticCurveTo(0, my + 10 + open * 44, -34, my - 6);
    ctx.fillStyle = '#5a1a1a'; ctx.fill();
    if (open > 0.4) ellipse(ctx, 0, my + 6 + open * 20, 16, 7, '#e86a6a');
  } else {
    const curve = mood === 'happy' ? 26 : mood === 'sad' ? -16 : mood === 'angry' ? -8 : 12;
    ctx.beginPath(); ctx.moveTo(-30, my); ctx.quadraticCurveTo(0, my + curve, 30, my);
    ctx.strokeStyle = '#5a1a1a'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (mood === 'scared') { ctx.fillStyle = 'rgba(120,190,255,0.9)'; ellipse(ctx, 100, hy - 60, 10, 16, 'rgba(140,200,255,0.9)'); }
}

function hat(ctx, L, hy) {
  if (L.hat === 'chef') { fillRR(ctx, -95, hy - 150, 190, 70, 10, '#ffffff'); circle(ctx, -55, hy - 170, 55, '#ffffff'); circle(ctx, 0, hy - 200, 65, '#ffffff'); circle(ctx, 55, hy - 170, 55, '#ffffff'); line(ctx, -90, hy - 100, 90, hy - 100, '#e6e6e6', 6); }
  if (L.hat === 'straw') { ellipse(ctx, 0, hy - 80, 190, 38, '#e2c06a'); ctx.beginPath(); ctx.arc(0, hy - 85, 100, Math.PI, 0); ctx.fillStyle = '#e8c870'; ctx.fill(); rect(ctx, -100, hy - 110, 200, 22, '#d93a3a'); }
  if (L.hat === 'fedora') { ellipse(ctx, 0, hy - 82, 175, 34, '#5a3a24'); fillRR(ctx, -105, hy - 190, 210, 115, 40, '#6b4a2a'); rect(ctx, -105, hy - 112, 210, 26, '#2b1d16'); }
  if (L.hat === 'police' || L.hat === 'cap') { ctx.beginPath(); ctx.arc(0, hy - 70, 118, Math.PI, 0); ctx.fillStyle = L.hat === 'police' ? '#1f2f5a' : '#3a3a4a'; ctx.fill(); ellipse(ctx, 40, hy - 68, 110, 20, '#1a1a1a'); if (L.hat === 'police') circle(ctx, 0, hy - 120, 20, '#f2c14e'); }
  if (L.hat === 'crown') poly(ctx, [-90, hy - 90, -90, hy - 180, -45, hy - 130, 0, hy - 200, 45, hy - 130, 90, hy - 180, 90, hy - 90], '#f2c14e');
}

// Uploaded picture: stands on (x,y), height ~ 760*scale, bounces and squashes while talking.
export function drawImageCharacter(ctx, img, x, y, scale, opts = {}) {
  const { talk = 0, t = 0, mood = 'normal' } = opts;
  const h = 780 * scale, w = img.width * (h / img.height);
  const squash = 1 + talk * 0.035, bob = Math.sin(t * 2.2) * 4 * scale + talk * 14 * scale;
  const shake = mood === 'scared' ? Math.sin(t * 40) * 3 : 0;
  ctx.save();
  ellipse(ctx, x, y + 6 * scale, w * 0.4, 28 * scale, 'rgba(0,0,0,0.25)');
  ctx.translate(x + shake, y - bob); ctx.scale(1 / squash, squash);
  withShadow(ctx, 'rgba(0,0,0,0.3)', 20, 8, () => ctx.drawImage(img, -w / 2, -h, w, h));
  ctx.restore();
}
