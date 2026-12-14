// Background library: every place is drawn in code, flat cartoon style, for 1080x1920.
import { W, H, rng, shade, mix, rr, fillRR, circle, ellipse, poly, rect, vgrad, line } from './gfx.js';

export const FLOOR_Y = 1180;

// ---------- shared pieces ----------
function sky(ctx, o, h = H) {
  const st = o.night ? ['#10102e', '#2a1f5c', '#4b2f6e'] : o.evening ? ['#3b2a6b', '#c0567a', '#f6a25e'] : ['#5fb7f2', '#9fd8f7', '#d9f1fb'];
  ctx.fillStyle = vgrad(ctx, 0, h, st); ctx.fillRect(0, 0, W, h);
  if (o.night) {
    const r = rng(7);
    for (let i = 0; i < 70; i++) circle(ctx, r() * W, r() * h * 0.7, r() * 2.6 + 0.8, `rgba(255,255,255,${0.35 + r() * 0.5})`);
  }
}
function moonOrSun(ctx, o, x, y, s = 1) {
  if (o.night) {
    circle(ctx, x, y, 110 * s, 'rgba(255,250,220,0.12)');
    circle(ctx, x, y, 70 * s, '#f6f1d3');
    circle(ctx, x + 26 * s, y - 14 * s, 60 * s, o.skyTop || '#1d1846');
  } else if (o.evening) {
    circle(ctx, x, y + 60, 120 * s, 'rgba(255,190,110,0.35)'); circle(ctx, x, y + 60, 80 * s, '#ffc46b');
  } else {
    circle(ctx, x, y, 130 * s, 'rgba(255,236,150,0.35)'); circle(ctx, x, y, 85 * s, '#ffd84d');
  }
}
function cloud(ctx, x, y, s, c = '#ffffff') {
  ellipse(ctx, x, y, 90 * s, 42 * s, c); ellipse(ctx, x - 70 * s, y + 12 * s, 60 * s, 32 * s, c); ellipse(ctx, x + 72 * s, y + 10 * s, 64 * s, 34 * s, c); ellipse(ctx, x + 10 * s, y - 30 * s, 60 * s, 40 * s, c);
}
function ground(ctx, y, c1, c2) { ctx.fillStyle = vgrad(ctx, y, H, [c1, c2]); ctx.fillRect(0, y, W, H - y); }
function tree(ctx, x, y, s, leaf = '#3f9a4a', trunk = '#7a4b2a') {
  rect(ctx, x - 16 * s, y - 160 * s, 32 * s, 160 * s, trunk);
  circle(ctx, x, y - 230 * s, 110 * s, leaf); circle(ctx, x - 80 * s, y - 180 * s, 75 * s, shade(leaf, -0.1)); circle(ctx, x + 80 * s, y - 185 * s, 80 * s, shade(leaf, 0.08));
}
function pine(ctx, x, y, s, c = '#2f7a4a') {
  rect(ctx, x - 12 * s, y - 50 * s, 24 * s, 50 * s, '#6b4226');
  for (let i = 0; i < 3; i++) poly(ctx, [x, y - (300 - i * 70) * s, x - (110 + i * 25) * s, y - (100 - i * 15) * s - i * 10, x + (110 + i * 25) * s, y - (100 - i * 15) * s - i * 10], shade(c, i * 0.06));
}
function bush(ctx, x, y, s, c = '#3c8f47') { circle(ctx, x - 50 * s, y, 60 * s, c); circle(ctx, x + 40 * s, y - 10 * s, 70 * s, shade(c, 0.08)); circle(ctx, x + 110 * s, y + 5 * s, 50 * s, shade(c, -0.06)); }

function wallpaper(ctx, base, accent, top = 0, bottom = FLOOR_Y) {
  rect(ctx, 0, top, W, bottom - top, base);
  ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = accent;
  for (let x = 30; x < W; x += 90) for (let y = top + 40; y < bottom - 300; y += 110) poly(ctx, [x, y - 26, x + 18, y, x, y + 26, x - 18, y]);
  ctx.restore();
}
function wainscot(ctx, base, y0 = FLOOR_Y - 300, y1 = FLOOR_Y) {
  rect(ctx, 0, y0, W, y1 - y0, base); rect(ctx, 0, y0, W, 16, shade(base, 0.15));
  for (let x = 40; x < W; x += 260) { ctx.strokeStyle = shade(base, -0.25); ctx.lineWidth = 6; rr(ctx, x, y0 + 50, 200, y1 - y0 - 90, 8); ctx.stroke(); }
  rect(ctx, 0, y1 - 24, W, 24, shade(base, -0.3));
}
function checkerFloor(ctx, c1, c2, y0 = FLOOR_Y) {
  rect(ctx, 0, y0, W, H - y0, c1);
  const rows = 9; const vx = W / 2, vy = y0 - 900;
  for (let r = 0; r < rows; r++) {
    const ya = y0 + (H - y0) * Math.pow(r / rows, 1.6), yb = y0 + (H - y0) * Math.pow((r + 1) / rows, 1.6);
    for (let c = -8; c < 9; c++) {
      if ((r + c) % 2 === 0) continue;
      const xs = [c, c + 1].map(k => k * 150 + W / 2 - 75);
      const proj = (x, y) => vx + (x - vx) * (y - vy) / (H - vy);
      poly(ctx, [proj(xs[0], ya), ya, proj(xs[1], ya), ya, proj(xs[1], yb), yb, proj(xs[0], yb), yb], c2);
    }
  }
}
function woodFloor(ctx, c, y0 = FLOOR_Y) {
  rect(ctx, 0, y0, W, H - y0, c);
  for (let y = y0 + 30, i = 0; y < H; y += 40 + i * 6, i++) line(ctx, 0, y, W, y, shade(c, -0.18), 4);
}
function picture(ctx, x, y, w, h, kind = 0) {
  fillRR(ctx, x - 12, y - 12, w + 24, h + 24, 6, '#c79a3a'); rect(ctx, x, y, w, h, '#1f2a44');
  if (kind % 2 === 0) circle(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.28, '#e8b56a');
  else poly(ctx, [x + w / 2, y + h * 0.22, x + w * 0.18, y + h * 0.82, x + w * 0.82, y + h * 0.82], '#3f7a52');
}
function windowBox(ctx, x, y, w, h, o, frame = '#4a3550') {
  fillRR(ctx, x - 14, y - 14, w + 28, h + 28, 10, frame);
  ctx.save(); rr(ctx, x, y, w, h, 6); ctx.clip();
  ctx.fillStyle = vgrad(ctx, y, y + h, o.night ? ['#141436', '#2d2760'] : o.evening ? ['#6f3d78', '#f2a067'] : ['#79c6f5', '#cdeefc']); ctx.fillRect(x, y, w, h);
  if (o.night) { circle(ctx, x + w * 0.65, y + h * 0.32, Math.min(w, h) * 0.16, '#f4efd0'); } else cloud(ctx, x + w * 0.5, y + h * 0.4, 0.5);
  ctx.restore();
  rect(ctx, x + w / 2 - 5, y, 10, h, frame); rect(ctx, x, y + h / 2 - 5, w, 10, frame);
}
function candle(ctx, x, y, s = 1, o = {}) {
  rect(ctx, x - 8 * s, y - 50 * s, 16 * s, 50 * s, '#f3ead2');
  const f = 1 + Math.sin((o.t || 0) * 12 + x) * 0.12;
  circle(ctx, x, y - 66 * s, 34 * s, 'rgba(255,200,90,0.25)');
  ellipse(ctx, x, y - 64 * s, 8 * s, 15 * s * f, '#ffc44d');
}
function lampPost(ctx, x, y, o) {
  rect(ctx, x - 8, y - 430, 16, 430, '#2b2b3a'); rr(ctx, x - 34, y - 470, 68, 60, 10); ctx.fillStyle = '#2b2b3a'; ctx.fill();
  circle(ctx, x, y - 440, 22, o.night ? '#ffe08a' : '#f5f1dc');
}
function building(ctx, x, y, w, h, c, o, r) {
  rect(ctx, x, y - h, w, h, c);
  for (let wy = y - h + 40; wy < y - 60; wy += 80) for (let wx = x + 25; wx < x + w - 45; wx += 70) {
    const lit = o.night ? r() > 0.45 : false;
    rect(ctx, wx, wy, 38, 50, lit ? '#ffd86b' : (o.night ? shade(c, -0.35) : '#bfe3f5'));
  }
}

// ---------- places ----------
export const PLACE_DRAW = {
  mansion(ctx, o) {
    sky(ctx, o, 1500); moonOrSun(ctx, o, 820, 300);
    poly(ctx, [0, 1250, 200, 1080, 420, 1200, 700, 1050, 1080, 1220, 1080, 1500, 0, 1500], o.night ? '#1d1838' : '#5aa35b');
    const bc = o.night ? '#2a2342' : '#c9a37a';
    rect(ctx, 130, 700, 820, 640, bc); poly(ctx, [100, 710, 540, 470, 980, 710], shade(bc, -0.25));
    rect(ctx, 80, 560, 110, 780, shade(bc, -0.1)); poly(ctx, [60, 570, 135, 450, 210, 570], shade(bc, -0.3));
    rect(ctx, 890, 560, 110, 780, shade(bc, -0.1)); poly(ctx, [870, 570, 945, 450, 1020, 570], shade(bc, -0.3));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      const x = 190 + c * 120, y = 790 + r * 150;
      rr(ctx, x, y, 70, 100, 30); ctx.fillStyle = o.night ? '#ffcf4d' : '#7cc3e8'; ctx.fill();
      rect(ctx, x + 33, y, 4, 100, shade(bc, -0.3)); rect(ctx, x, y + 50, 70, 4, shade(bc, -0.3));
    }
    rr(ctx, 490, 1190, 100, 150, 50); ctx.fillStyle = '#4a2c1c'; ctx.fill();
    ground(ctx, 1340, o.night ? '#211b3a' : '#4e8f4d', o.night ? '#140f28' : '#3c7340');
    pine(ctx, 40, 1360, 1.1, o.night ? '#1c2a3a' : '#2f7a4a'); pine(ctx, 1040, 1370, 1.2, o.night ? '#1c2a3a' : '#2f7a4a');
  },
  hall(ctx, o) {
    wallpaper(ctx, '#5b1f33', '#c9a14a'); wainscot(ctx, '#3e1424');
    picture(ctx, 120, 420, 220, 280, 0); picture(ctx, 740, 420, 220, 280, 1);
    // chandelier
    line(ctx, 540, 0, 540, 170, '#3a2a1a', 6); ellipse(ctx, 540, 200, 150, 30, '#6b4a2a');
    for (let i = -2; i <= 2; i++) candle(ctx, 540 + i * 60, 196, 0.7, o);
    candle(ctx, 70, 760, 1, o); candle(ctx, 1010, 760, 1, o);
    checkerFloor(ctx, '#3a2c3c', '#2a2030');
  },
  kitchen(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#8a5a3c');
    // tiles
    rect(ctx, 0, 560, W, FLOOR_Y - 560, '#efe6d6');
    for (let y = 560; y < FLOOR_Y; y += 70) line(ctx, 0, y, W, y, '#d4c8b2', 3);
    for (let x = 0; x < W; x += 70) line(ctx, x, 560, x, FLOOR_Y - 260, '#d4c8b2', 3);
    // shelf with pots
    rect(ctx, 60, 470, 960, 22, '#5b3a22');
    [[180, '#3b3b4a'], [360, '#4a4a5c'], [560, '#3b3b4a'], [760, '#53536a'], [920, '#3b3b4a']].forEach(([x, c], i) => { circle(ctx, x, 430 - (i % 2) * 10, 52 - (i % 2) * 10, c); line(ctx, x, 380, x, 310, '#2c2c36', 6); });
    // counter
    rect(ctx, 0, FLOOR_Y - 260, W, 260, '#6b4a33'); rect(ctx, 0, FLOOR_Y - 280, W, 30, '#d8cfc0');
    for (let x = 30; x < W; x += 210) { ctx.strokeStyle = '#4e3524'; ctx.lineWidth = 6; rr(ctx, x, FLOOR_Y - 230, 180, 190, 8); ctx.stroke(); circle(ctx, x + 150, FLOOR_Y - 140, 8, '#c9a14a'); }
    windowBox(ctx, 400, 120, 280, 260, o, '#5b3a22');
    candle(ctx, 120, FLOOR_Y - 280, 1, o); candle(ctx, 960, FLOOR_Y - 280, 1, o);
    checkerFloor(ctx, '#3d3a46', '#2b2833');
  },
  garden(ctx, o) {
    sky(ctx, o, 1300); moonOrSun(ctx, o, 860, 300, 1.1);
    tree(ctx, 120, 1160, 1.3, o.night ? '#1f3d36' : '#3f9a4a'); tree(ctx, 980, 1150, 1.2, o.night ? '#1f3d36' : '#3f9a4a');
    // pillars and gate
    const pc = o.night ? '#4b4b63' : '#b9b3a6';
    rect(ctx, 150, 640, 150, 640, pc); rect(ctx, 130, 610, 190, 50, shade(pc, 0.12));
    rect(ctx, 780, 640, 150, 640, pc); rect(ctx, 760, 610, 190, 50, shade(pc, 0.12));
    for (let x = 320; x < 780; x += 38) line(ctx, x, 760, x, 1270, '#1b1b26', 10);
    line(ctx, 300, 800, 780, 800, '#1b1b26', 12); line(ctx, 300, 1100, 780, 1100, '#1b1b26', 12);
    ctx.strokeStyle = '#1b1b26'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(540, 800, 230, Math.PI, 0); ctx.stroke();
    ground(ctx, 1270, o.night ? '#262640' : '#5e9e4f', o.night ? '#17172a' : '#447c3c');
    bush(ctx, 120, 1290, 1, o.night ? '#21403a' : '#3c8f47'); bush(ctx, 880, 1300, 1.1, o.night ? '#21403a' : '#3c8f47');
  },
  bedroom(ctx, o) {
    wallpaper(ctx, '#3a3566', '#8c86c9'); rect(ctx, 0, FLOOR_Y - 20, W, 20, '#2a2650');
    windowBox(ctx, 640, 260, 300, 340, o, '#2b2750');
    // bed
    rect(ctx, 720, FLOOR_Y - 190, 360, 190, '#5a4a7a'); fillRR(ctx, 700, FLOOR_Y - 230, 380, 70, 16, '#e9e4f5'); fillRR(ctx, 740, FLOOR_Y - 270, 150, 60, 20, '#ffffff');
    // tv cabinet + tv
    rect(ctx, 40, FLOOR_Y - 220, 300, 220, '#4a3424'); fillRR(ctx, 30, FLOOR_Y - 520, 320, 230, 12, '#16161e'); rect(ctx, 48, FLOOR_Y - 502, 284, 194, o.night ? '#0d0d14' : '#2a2a38'); rect(ctx, 170, FLOOR_Y - 290, 40, 70, '#16161e');
    woodFloor(ctx, '#3b2f45');
  },
  museum(ctx, o) {
    rect(ctx, 0, 0, W, H, '#1e1a2e');
    wallpaper(ctx, '#2a2440', '#4c4470'); checkerFloor(ctx, '#2a2438', '#1f1a2b');
    // spotlight
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y + 60); g.addColorStop(0, 'rgba(255,250,220,0.55)'); g.addColorStop(1, 'rgba(255,250,220,0.08)');
    poly(ctx, [470, 0, 610, 0, 800, FLOOR_Y + 60, 280, FLOOR_Y + 60], g);
    ellipse(ctx, 540, FLOOR_Y + 60, 270, 50, 'rgba(255,250,220,0.18)');
    // pedestal + glass case
    rect(ctx, 400, 1000, 280, 260, '#7a2b3a'); rect(ctx, 380, 990, 320, 30, '#e0b24a'); rect(ctx, 380, 1240, 320, 30, '#e0b24a');
    ctx.save(); ctx.globalAlpha = 0.5; fillRR(ctx, 420, 760, 240, 230, 24, '#bfe6ff'); ctx.restore();
    ctx.strokeStyle = '#e6f6ff'; ctx.lineWidth = 6; rr(ctx, 420, 760, 240, 230, 24); ctx.stroke();
    ellipse(ctx, 540, 975, 100, 16, '#d64560');
  },
  office(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#d9dde6'); rect(ctx, 0, FLOOR_Y - 30, W, 30, '#9aa3b5');
    windowBox(ctx, 120, 200, 360, 420, o, '#7d8699'); for (let y = 220; y < 600; y += 34) rect(ctx, 120, y, 360, 10, 'rgba(255,255,255,0.35)');
    picture(ctx, 640, 260, 300, 200, 1);
    rect(ctx, 560, FLOOR_Y - 270, 480, 30, '#7a5134'); rect(ctx, 590, FLOOR_Y - 240, 30, 240, '#5d3d27'); rect(ctx, 980, FLOOR_Y - 240, 30, 240, '#5d3d27');
    fillRR(ctx, 700, FLOOR_Y - 470, 240, 170, 10, '#22252e'); rect(ctx, 712, FLOOR_Y - 458, 216, 146, o.night ? '#59b3ff' : '#8fd0ff'); rect(ctx, 805, FLOOR_Y - 300, 30, 30, '#22252e');
    // plant
    rect(ctx, 60, FLOOR_Y - 160, 100, 160, '#c46a3c'); for (let i = 0; i < 6; i++) ellipse(ctx, 110 + Math.cos(i) * 50, FLOOR_Y - 220 - Math.sin(i * 1.3) * 60, 22, 70, '#3f9a4a', i - 2.5);
    woodFloor(ctx, '#8b6b52');
  },
  classroom(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#f0e2b6'); rect(ctx, 0, FLOOR_Y - 220, W, 220, '#d8c48e');
    fillRR(ctx, 90, 220, 900, 480, 10, '#6b4a2a'); rect(ctx, 110, 240, 860, 440, '#2f5d45');
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '700 70px Poppins, sans-serif'; ctx.fillText('2 + 2 = ?', 180, 360); ctx.fillText('A  B  C', 180, 500);
    rect(ctx, 110, 680, 860, 18, '#8a6a42');
    circle(ctx, 920, 140, 56, '#ffffff'); ctx.strokeStyle = '#333'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(920, 140, 56, 0, 7); ctx.stroke(); line(ctx, 920, 140, 920, 105, '#333', 5); line(ctx, 920, 140, 945, 150, '#333', 5);
    woodFloor(ctx, '#a57a52');
  },
  street(ctx, o) {
    sky(ctx, o, 1400); moonOrSun(ctx, o, 860, 260, 0.9);
    const r = rng(21);
    [['#6c5a8a', 0, 520, 260], ['#8a6a5a', 250, 720, 280], ['#5a6a8a', 520, 600, 250], ['#7a5a6a', 760, 820, 320]].forEach(([c, x, h, w]) => building(ctx, x, 1260, w, h, o.night ? shade(c, -0.35) : c, o, r));
    rect(ctx, 0, 1260, W, 60, '#9a9a9a'); rect(ctx, 0, 1320, W, H - 1320, '#3e3e48');
    for (let x = 40; x < W; x += 220) rect(ctx, x, 1560, 120, 18, '#f1e7a0');
    lampPost(ctx, 160, 1300, o); lampPost(ctx, 920, 1300, o);
  },
  park(ctx, o) {
    sky(ctx, o, 1250); moonOrSun(ctx, o, 820, 280); if (!o.night) { cloud(ctx, 260, 330, 1); cloud(ctx, 700, 520, 0.7); }
    ground(ctx, 1150, o.night ? '#22402f' : '#7cc464', o.night ? '#16291f' : '#5aa548');
    tree(ctx, 140, 1180, 1.4, o.night ? '#1f3d36' : '#46a24e'); tree(ctx, 960, 1160, 1.2, o.night ? '#1f3d36' : '#46a24e'); tree(ctx, 560, 1120, 0.8, o.night ? '#24473c' : '#55b05a');
    // bench
    rect(ctx, 650, 1230, 330, 26, '#8a5a34'); rect(ctx, 650, 1180, 330, 26, '#8a5a34'); rect(ctx, 670, 1256, 20, 70, '#333'); rect(ctx, 940, 1256, 20, 70, '#333');
    lampPost(ctx, 380, 1250, o);
  },
  forest(ctx, o) {
    sky(ctx, o, 1300); moonOrSun(ctx, o, 540, 260);
    for (let i = 0; i < 7; i++) pine(ctx, i * 180 - 30, 1120, 1.6, o.night ? '#1b3a35' : '#2f7a4a');
    ground(ctx, 1100, o.night ? '#1d2f26' : '#4f8f42', o.night ? '#121d18' : '#3a6e32');
    for (let i = 0; i < 4; i++) pine(ctx, i * 330 + 60, 1500, 1.9, o.night ? '#163029' : '#28693f');
  },
  beach(ctx, o) {
    sky(ctx, o, 1000); moonOrSun(ctx, o, 760, 520, 1.2); if (!o.night) cloud(ctx, 260, 300, 0.9);
    rect(ctx, 0, 900, W, 300, o.night ? '#1b3a6b' : '#2f9fd8');
    for (let y = 930; y < 1180; y += 50) for (let x = (y / 50 % 2) * 60; x < W; x += 140) line(ctx, x, y, x + 60, y, 'rgba(255,255,255,0.45)', 5);
    ground(ctx, 1180, o.night ? '#6b5c48' : '#f1d59a', o.night ? '#4d4234' : '#e0bd7a');
    // umbrella
    line(ctx, 840, 1500, 860, 1160, '#6b4226', 10); ctx.beginPath(); ctx.moveTo(660, 1200); ctx.quadraticCurveTo(860, 1000, 1060, 1200); ctx.closePath(); ctx.fillStyle = '#e8574b'; ctx.fill();
  },
  desert(ctx, o) {
    sky(ctx, o, 1200); moonOrSun(ctx, o, 780, 330, 1.2);
    poly(ctx, [0, 1150, 300, 980, 640, 1100, 1080, 960, 1080, H, 0, H], o.night ? '#6b4e3a' : '#e8b468');
    poly(ctx, [0, 1350, 420, 1180, 1080, 1320, 1080, H, 0, H], o.night ? '#5b412f' : '#d99d4f');
    // cactus
    const cc = '#3f8f4a'; fillRR(ctx, 160, 1000, 70, 330, 35, cc); fillRR(ctx, 90, 1080, 50, 140, 25, cc); fillRR(ctx, 250, 1050, 50, 120, 25, cc); rect(ctx, 120, 1180, 60, 40, cc); rect(ctx, 220, 1140, 50, 40, cc);
  },
  mountains(ctx, o) {
    sky(ctx, o, 1300); moonOrSun(ctx, o, 860, 260);
    poly(ctx, [-100, 1200, 300, 560, 700, 1200], o.night ? '#38365e' : '#7a86a8'); poly(ctx, [220, 700, 300, 560, 380, 700], '#ffffff');
    poly(ctx, [400, 1200, 800, 480, 1200, 1200], o.night ? '#2e2c52' : '#66739a'); poly(ctx, [720, 620, 800, 480, 880, 620], '#ffffff');
    ground(ctx, 1150, o.night ? '#22402f' : '#6fb35a', o.night ? '#16291f' : '#4f8f42');
    pine(ctx, 120, 1300, 1, o.night ? '#1b3a35' : '#2f7a4a'); pine(ctx, 950, 1320, 1.1, o.night ? '#1b3a35' : '#2f7a4a');
  },
  shop(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#f3e2c4');
    // awning stripes
    for (let x = 0; x < W; x += 120) { rect(ctx, x, 0, 60, 160, '#e8574b'); rect(ctx, x + 60, 0, 60, 160, '#ffffff'); }
    for (let x = 0; x < W; x += 60) circle(ctx, x + 30, 160, 30, x % 120 === 0 ? '#e8574b' : '#ffffff');
    for (let s = 0; s < 3; s++) {
      const y = 330 + s * 220; rect(ctx, 60, y + 150, 960, 20, '#8a5a34');
      const r = rng(s + 3);
      for (let x = 90; x < 1000; x += 80) { const c = ['#e8574b', '#3f8fd8', '#f2c14e', '#3fae6a', '#a66bd8'][Math.floor(r() * 5)]; fillRR(ctx, x, y + 150 - (70 + r() * 50), 60, 70 + r() * 50, 8, c); }
    }
    rect(ctx, 0, FLOOR_Y - 230, W, 230, '#8a5a34'); rect(ctx, 0, FLOOR_Y - 250, W, 30, '#b07a48');
    woodFloor(ctx, '#7a5a3e');
  },
  hospital(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#dff1f4'); rect(ctx, 0, FLOOR_Y - 300, W, 300, '#bfe3e8');
    rect(ctx, 460, 180, 160, 50, '#e8574b'); rect(ctx, 515, 125, 50, 160, '#e8574b');
    windowBox(ctx, 120, 300, 260, 300, o, '#9cc7ce');
    rect(ctx, 640, FLOOR_Y - 220, 420, 130, '#ffffff'); rect(ctx, 640, FLOOR_Y - 250, 420, 40, '#8fd0e0'); rect(ctx, 660, FLOOR_Y - 90, 16, 90, '#888'); rect(ctx, 1030, FLOOR_Y - 90, 16, 90, '#888');
    line(ctx, 600, FLOOR_Y, 600, FLOOR_Y - 520, '#999', 8); fillRR(ctx, 570, FLOOR_Y - 560, 60, 90, 14, 'rgba(180,220,255,0.9)');
    checkerFloor(ctx, '#cfe0e4', '#b9cfd4');
  },
  police(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#3c4a63'); rect(ctx, 0, FLOOR_Y - 280, W, 280, '#2f3a50');
    // evidence board
    fillRR(ctx, 90, 220, 900, 560, 12, '#9a6a3c'); rect(ctx, 110, 240, 860, 520, '#c99a5e');
    const r = rng(4); const pins = [];
    for (let i = 0; i < 6; i++) { const x = 160 + (i % 3) * 280 + r() * 40, y = 280 + Math.floor(i / 3) * 240 + r() * 30; rect(ctx, x, y, 180, 140, '#f5f1e6'); rect(ctx, x + 20, y + 20, 140, 70, '#9fb0c8'); pins.push([x + 90, y + 6]); }
    ctx.strokeStyle = '#d93a3a'; ctx.lineWidth = 4; ctx.beginPath(); pins.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); pins.forEach(([x, y]) => circle(ctx, x, y, 10, '#d93a3a'));
    // badge
    circle(ctx, 540, 120, 60, '#e0b24a'); poly(ctx, [540, 80, 552, 112, 586, 112, 558, 132, 570, 164, 540, 144, 510, 164, 522, 132, 494, 112, 528, 112], '#fff3c4');
    checkerFloor(ctx, '#2a3245', '#222838');
  },
  station(ctx, o) {
    sky(ctx, o, 900); moonOrSun(ctx, o, 860, 220, 0.8);
    rect(ctx, 0, 300, W, 40, '#5a5a6a'); for (let x = 40; x < W; x += 260) rect(ctx, x, 340, 26, 700, '#5a5a6a');
    // train
    fillRR(ctx, -40, 640, 1160, 400, 40, '#d84a3a'); rect(ctx, -40, 900, 1160, 40, '#f2c14e');
    for (let x = 30; x < W; x += 220) fillRR(ctx, x, 700, 160, 140, 14, o.night ? '#ffd86b' : '#bfe3f5');
    rect(ctx, 0, 1040, W, 140, '#3a3a44'); for (let x = 0; x < W; x += 80) rect(ctx, x, 1080, 50, 20, '#6b5a4a');
    rect(ctx, 0, 1180, W, H - 1180, '#9b9aa6'); rect(ctx, 0, 1180, W, 30, '#f2c14e');
  },
  village(ctx, o) {
    sky(ctx, o, 1250); moonOrSun(ctx, o, 840, 300); if (!o.night) cloud(ctx, 300, 340, 1);
    ground(ctx, 1080, o.night ? '#2c3d2a' : '#9ccc5a', o.night ? '#1b2618' : '#6fa63f');
    for (let y = 1250; y < H; y += 70) line(ctx, 0, y, W, y - 40, o.night ? '#22301f' : '#5d8f33', 8);
    const hut = (x, s) => { rect(ctx, x - 120 * s, 1120 - 200 * s, 240 * s, 200 * s, o.night ? '#7a5a3e' : '#c99a62'); poly(ctx, [x - 160 * s, 1120 - 190 * s, x, 1120 - 360 * s, x + 160 * s, 1120 - 190 * s], o.night ? '#5a3e24' : '#a8742f'); rect(ctx, x - 30 * s, 1120 - 110 * s, 60 * s, 110 * s, '#4a2c1c'); };
    hut(260, 1); hut(800, 0.8); tree(ctx, 560, 1100, 0.9, o.night ? '#1f3d36' : '#3f9a4a');
  },
  restaurant(ctx, o) {
    wallpaper(ctx, '#7a3b2b', '#f2c14e'); wainscot(ctx, '#4e2418', FLOOR_Y - 260);
    for (const x of [220, 540, 860]) { line(ctx, x, 0, x, 220, '#222', 4); poly(ctx, [x - 60, 290, x + 60, 290, x + 30, 220, x - 30, 220], '#f2c14e'); circle(ctx, x, 300, 30, 'rgba(255,220,120,0.4)'); }
    picture(ctx, 400, 430, 280, 200, 0);
    for (const x of [200, 880]) { ellipse(ctx, x, FLOOR_Y - 120, 150, 30, '#f5f1e6'); rect(ctx, x - 12, FLOOR_Y - 120, 24, 120, '#5a3a24'); }
    checkerFloor(ctx, '#3b2a2a', '#2a1d1d');
  },
  library(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#5a3a28');
    for (let s = 0; s < 5; s++) {
      const y = 140 + s * 200; rect(ctx, 30, y + 170, 1020, 22, '#3a2416');
      const r = rng(s + 11);
      for (let x = 50; x < 1030;) { const w = 26 + r() * 24, h = 110 + r() * 50; rect(ctx, x, y + 170 - h, w, h, ['#c84a3a', '#3f6fb0', '#e0b24a', '#3f9a5a', '#7a4ab0', '#d87a3a'][Math.floor(r() * 6)]); x += w + 4; }
    }
    woodFloor(ctx, '#4a3020');
  },
  warehouse(ctx, o) {
    rect(ctx, 0, 0, W, FLOOR_Y, '#4a4a56'); for (let x = 0; x < W; x += 90) line(ctx, x, 0, x, FLOOR_Y, '#3c3c48', 6);
    line(ctx, 540, 0, 540, 200, '#222', 4); poly(ctx, [470, 260, 610, 260, 580, 200, 500, 200], '#2a2a30'); circle(ctx, 540, 270, 22, '#ffe08a');
    const box = (x, y, s) => { rect(ctx, x, y, 220 * s, 180 * s, '#b07a48'); rect(ctx, x, y + 80 * s, 220 * s, 22 * s, '#8a5a34'); ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 6; ctx.strokeRect(x, y, 220 * s, 180 * s); };
    box(40, FLOOR_Y - 180, 1); box(260, FLOOR_Y - 180, 1); box(130, FLOOR_Y - 360, 1); box(780, FLOOR_Y - 230, 1.25);
    rect(ctx, 0, FLOOR_Y, W, H - FLOOR_Y, '#6a6a72'); for (let y = FLOOR_Y + 80; y < H; y += 160) line(ctx, 0, y, W, y, '#5a5a62', 4);
  },
  rooftop(ctx, o) {
    sky(ctx, o, 1300); moonOrSun(ctx, o, 820, 300);
    const r = rng(33);
    for (let i = 0; i < 9; i++) building(ctx, i * 125 - 20, 1150, 120, 300 + r() * 450, o.night ? '#2a2a4a' : '#7a8fb0', o, r);
    rect(ctx, 0, 1150, W, 90, '#8a8a96'); for (let x = 0; x < W; x += 60) rect(ctx, x, 1150, 30, 90, '#7a7a86');
    rect(ctx, 0, 1240, W, H - 1240, '#5a5a66');
  },
  space(ctx, o) {
    ctx.fillStyle = vgrad(ctx, 0, H, ['#05051a', '#1a1046', '#3a1a5e']); ctx.fillRect(0, 0, W, H);
    const r = rng(9); for (let i = 0; i < 200; i++) circle(ctx, r() * W, r() * H, r() * 3 + 0.6, `rgba(255,255,255,${0.3 + r() * 0.7})`);
    circle(ctx, 850, 380, 180, '#e2775a'); ellipse(ctx, 850, 380, 290, 50, null, -0.3); ctx.strokeStyle = '#f5c58a'; ctx.lineWidth = 14; ctx.stroke();
    circle(ctx, 160, 900, 70, '#7ac7e8');
    poly(ctx, [0, 1400, 300, 1300, 700, 1380, 1080, 1290, 1080, H, 0, H], '#5a4a7a'); circle(ctx, 300, 1500, 60, '#4a3a6a'); circle(ctx, 800, 1600, 80, '#4a3a6a');
  },
  mosque(ctx, o) {
    sky(ctx, o, 1400); moonOrSun(ctx, o, 860, 260, 0.9);
    const c = o.night ? '#e6e1f0' : '#f7f3ea', d = o.night ? '#4fb08a' : '#3fa37a';
    rect(ctx, 240, 820, 600, 460, c); circle(ctx, 540, 820, 200, d); rect(ctx, 530, 560, 20, 70, '#e0b24a');
    for (const x of [120, 920]) { rect(ctx, x, 560, 60, 720, c); circle(ctx, x + 30, 560, 40, d); rect(ctx, x - 10, 760, 80, 20, shade(c, -0.1)); }
    for (let i = 0; i < 4; i++) { rr(ctx, 300 + i * 130, 960, 80, 160, 40); ctx.fillStyle = o.night ? '#ffd86b' : '#5a8fb0'; ctx.fill(); }
    ground(ctx, 1280, o.night ? '#2a2640' : '#cfc1a3', o.night ? '#1b182c' : '#b8a585');
  },
  lake(ctx, o) {
    sky(ctx, o, 1000); moonOrSun(ctx, o, 780, 380);
    poly(ctx, [0, 1000, 250, 760, 520, 1000], o.night ? '#2e3a5a' : '#6a8a6a'); poly(ctx, [380, 1000, 700, 700, 1080, 1000], o.night ? '#28344f' : '#5a7a5a');
    rect(ctx, 0, 1000, W, 380, o.night ? '#1c2c58' : '#3f9fd0');
    for (let y = 1030; y < 1370; y += 46) for (let x = (y % 92) ? 0 : 70; x < W; x += 160) line(ctx, x, y, x + 70, y, 'rgba(255,255,255,0.35)', 5);
    // boat
    poly(ctx, [600, 1220, 900, 1220, 850, 1280, 650, 1280], '#8a4a2a'); line(ctx, 750, 1220, 750, 1080, '#5a3a24', 8);
    ground(ctx, 1380, o.night ? '#2a3a2a' : '#6fb35a', o.night ? '#1a261a' : '#4f8f42');
  },
  stage(ctx, o) {
    rect(ctx, 0, 0, W, H, '#1a0f24');
    for (let x = 0; x < W; x += 90) { ctx.fillStyle = vgrad(ctx, 0, FLOOR_Y, ['#7a1430', '#4a0a1e']); ctx.fillRect(x, 0, 70, FLOOR_Y); }
    rect(ctx, 0, 0, W, 140, '#5a0a1e'); for (let x = 0; x < W; x += 120) ellipse(ctx, x + 60, 140, 60, 40, '#5a0a1e');
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y); g.addColorStop(0, 'rgba(255,245,210,0.5)'); g.addColorStop(1, 'rgba(255,245,210,0.1)');
    poly(ctx, [480, 0, 600, 0, 820, FLOOR_Y + 80, 260, FLOOR_Y + 80], g);
    rect(ctx, 0, FLOOR_Y, W, H - FLOOR_Y, '#3a2416'); for (let y = FLOOR_Y + 40; y < H; y += 60) line(ctx, 0, y, W, y, '#2a1a10', 4);
    ellipse(ctx, 540, FLOOR_Y + 80, 300, 60, 'rgba(255,245,210,0.2)');
  },
  mystery(ctx, o) {
    ctx.fillStyle = vgrad(ctx, 0, H, ['#2a1250', '#4a1f78', '#2a1250']); ctx.fillRect(0, 0, W, H);
    const r = rng(5); ctx.save(); ctx.font = '120px "Luckiest Guy", Impact, sans-serif'; ctx.textAlign = 'center';
    for (let i = 0; i < 18; i++) { ctx.globalAlpha = 0.08 + r() * 0.12; ctx.fillStyle = '#c9a6ff'; ctx.save(); ctx.translate(r() * W, r() * H + Math.sin((o.t || 0) + i) * 8); ctx.rotate((r() - 0.5) * 0.8); ctx.fillText('?', 0, 0); ctx.restore(); }
    ctx.restore();
    const g = ctx.createRadialGradient(540, 960, 50, 540, 960, 800); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
};

export const PLACE_NAMES = Object.keys(PLACE_DRAW);
const INDOOR = new Set(['hall', 'kitchen', 'bedroom', 'museum', 'office', 'classroom', 'shop', 'hospital', 'police', 'restaurant', 'library', 'warehouse', 'stage', 'mystery', 'space']);

const TINTS = { red: 'rgba(200,40,60,0.28)', blue: 'rgba(40,90,220,0.25)', purple: 'rgba(120,50,200,0.28)', green: 'rgba(40,170,90,0.22)', orange: 'rgba(240,130,40,0.25)', pink: 'rgba(240,90,170,0.22)', gold: 'rgba(240,190,60,0.22)', yellow: 'rgba(240,210,60,0.2)', teal: 'rgba(30,170,170,0.22)', dark: 'rgba(0,0,0,0.35)' };

// Draws a full background for a scene. o = {place, time, weather, tint, t (seconds), bgImage (Image)}
export function drawBackground(ctx, scene, t, bgImage) {
  const place = PLACE_DRAW[scene.place] ? scene.place : 'hall';
  const o = { night: scene.time === 'night', evening: scene.time === 'evening', t, skyTop: '#1d1846' };
  ctx.save();
  // slow "camera" zoom so still scenes feel alive
  const z = 1.04 + 0.03 * Math.sin(t * 0.15);
  ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  if (bgImage) {
    const s = Math.max(W / bgImage.width, H / bgImage.height); const iw = bgImage.width * s, ih = bgImage.height * s;
    ctx.drawImage(bgImage, (W - iw) / 2, (H - ih) / 2, iw, ih);
  } else {
    PLACE_DRAW[place](ctx, o);
    if (o.night && INDOOR.has(place) && !['museum', 'stage', 'mystery', 'space'].includes(place)) {
      ctx.fillStyle = 'rgba(20,14,50,0.32)'; ctx.fillRect(0, 0, W, H);
    }
  }
  ctx.restore();
  if (scene.tint && TINTS[scene.tint]) { ctx.fillStyle = TINTS[scene.tint]; ctx.fillRect(0, 0, W, H); }
  // vignette
  const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const outside = bgImage || !INDOOR.has(place);
  if (scene.weather === 'rain' && outside) drawRain(ctx, t);
  if (scene.weather === 'snow' && outside) drawSnow(ctx, t);
}

function drawRain(ctx, t) {
  ctx.save(); ctx.strokeStyle = 'rgba(200,210,255,0.35)'; ctx.lineWidth = 3;
  const r = rng(99); ctx.beginPath();
  for (let i = 0; i < 160; i++) {
    const x0 = r() * (W + 300), sp = 1400 + r() * 600, y = ((r() * H + t * sp) % (H + 100)) - 50;
    const x = (x0 - t * sp * 0.18) % (W + 300); const xx = x < 0 ? x + W + 300 : x;
    ctx.moveTo(xx - 100, y); ctx.lineTo(xx - 100 - 9, y + 38);
  }
  ctx.stroke(); ctx.restore();
}
function drawSnow(ctx, t) {
  const r = rng(77);
  for (let i = 0; i < 120; i++) {
    const x = (r() * W + Math.sin(t + i) * 30), y = (r() * H + t * (60 + r() * 80)) % H;
    circle(ctx, x, y, 3 + r() * 5, 'rgba(255,255,255,0.8)');
  }
}
