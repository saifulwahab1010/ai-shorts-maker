// Everything drawn on top of the scene: top bar, captions, name tags, stamps, timer, cards, confetti.
import { W, H, rng, rr, fillRR, circle, poly, rect, line, ease, clamp, FONT_TITLE, FONT_TEXT, fitText, wrapWords, withShadow, shade } from './gfx.js';
import { drawProp, drawCross } from './props.js';

export const LETTER_COLORS = ['#ff5a5f', '#3fa9f5', '#45c66a', '#f7b733', '#a66bd8', '#2fc4c4'];

export function outlined(ctx, text, x, y, fill, strokeW = 12, stroke = '#111') {
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  if (strokeW) { ctx.lineWidth = strokeW; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); }
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

const pop = (t, d = 0.35) => ease.outBack(clamp(t / d));

// ---------- top bar ----------
export function drawTopBar(ctx, plan, t, duration) {
  const x = 50, y = 64, w = W - 100, h = 112;
  withShadow(ctx, 'rgba(0,0,0,0.45)', 24, 8, () => fillRR(ctx, x, y, w, h, 56, 'rgba(18,16,34,0.88)'));
  const badge = plan.caseNo ? `CASE #${plan.caseNo}` : (plan.part > 1 ? `PART ${plan.part}` : 'STORY');
  ctx.font = `48px ${FONT_TITLE}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const bw = ctx.measureText(badge).width + 56;
  fillRR(ctx, x + 14, y + 14, bw, h - 28, 42, '#ffd83d');
  ctx.fillStyle = '#1a1230'; ctx.fillText(badge, x + 42, y + h / 2 + 4);
  let tx = x + 14 + bw + 24;
  if (plan.caseNo && plan.part > 1) {
    ctx.font = `36px ${FONT_TITLE}`; const pw = ctx.measureText(`PART ${plan.part}`).width + 36;
    fillRR(ctx, tx, y + 30, pw, h - 60, 26, '#ff4757'); ctx.fillStyle = '#fff'; ctx.fillText(`PART ${plan.part}`, tx + 18, y + h / 2 + 3); tx += pw + 18;
  }
  const title = (plan.title || 'My Short').toUpperCase();
  fitText(ctx, title, x + w - tx - 30, 50, '', FONT_TITLE, 26);
  ctx.fillStyle = '#ffffff'; ctx.fillText(title, tx, y + h / 2 + 4);
  // progress line
  const p = clamp(t / duration);
  fillRR(ctx, x + 40, y + h + 18, w - 80, 12, 6, 'rgba(255,255,255,0.28)');
  fillRR(ctx, x + 40, y + h + 18, Math.max(12, (w - 80) * p), 12, 6, '#ffd83d');
}

// ---------- captions ----------
export function layoutCaptions(ctx, words) {
  if (!words.length) return [];
  const size = 88; ctx.font = `${size}px ${FONT_TITLE}`;
  const up = words.map(w => ({ ...w, text: w.text.toUpperCase() }));
  const lines = wrapWords(ctx, up, W - 140);
  const pages = []; for (let i = 0; i < lines.length; i += 2) pages.push(lines.slice(i, i + 2));
  return pages.map(p => ({ lines: p, start: p[0][0].start, end: p[p.length - 1][p[p.length - 1].length - 1].end, size }));
}

export function drawCaptions(ctx, pages, t, cy = 1560) {
  if (!pages || !pages.length) return;
  let page = pages[0];
  for (const p of pages) if (t >= p.start - 0.05) page = p;
  if (t > page.end + 0.6 && page === pages[pages.length - 1]) return;
  const appear = clamp((t - page.start + 0.05) / 0.18);
  ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = `${page.size}px ${FONT_TITLE}`;
  const lh = page.size * 1.14, top = cy - (page.lines.length - 1) * lh / 2;
  page.lines.forEach((ln, li) => {
    const space = Math.max(ctx.measureText(' ').width, page.size * 0.3);
    const widths = ln.map(w => ctx.measureText(w.text).width);
    const total = widths.reduce((a, b) => a + b, 0) + space * (ln.length - 1);
    let x = (W - total) / 2; const y = top + li * lh;
    ln.forEach((w, wi) => {
      const active = t >= w.start && t < w.end + 0.05;
      const said = t >= w.start;
      const fill = w.emph ? '#ff3b4a' : active ? '#ffd83d' : '#ffffff';
      const sc = active ? 1 + 0.12 * (1 - clamp((t - w.start) / 0.15)) : 1;
      ctx.save(); ctx.globalAlpha = appear * (said || !active ? 1 : 1);
      ctx.translate(x + widths[wi] / 2, y + (1 - appear) * 20); ctx.scale(sc, sc);
      if (w.emph) { ctx.save(); ctx.globalAlpha = 0.9 * appear; fillRR(ctx, -widths[wi] / 2 - 12, -page.size * 0.52, widths[wi] + 24, page.size * 1.04, 16, 'rgba(0,0,0,0.0)'); ctx.restore(); }
      outlined(ctx, w.text, -widths[wi] / 2, 4, fill, 16);
      ctx.restore();
      x += widths[wi] + space;
    });
  });
  ctx.restore();
}

// ---------- name tag + letter badges ----------
export function drawBadge(ctx, x, y, letter, r = 44, idx = 0) {
  withShadow(ctx, 'rgba(0,0,0,0.4)', 12, 5, () => circle(ctx, x, y, r + 7, '#ffffff'));
  circle(ctx, x, y, r, LETTER_COLORS[idx % LETTER_COLORS.length]);
  ctx.font = `${Math.round(r * 1.25)}px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff'; ctx.fillText(letter, x, y + r * 0.1);
}

export function drawNameTag(ctx, name, letter, idx, x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `54px ${FONT_TITLE}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const label = name.toUpperCase(); const tw = ctx.measureText(label).width;
  const bw = tw + (letter ? 130 : 64), bh = 86;
  withShadow(ctx, 'rgba(0,0,0,0.45)', 16, 6, () => fillRR(ctx, -bw / 2, -bh / 2, bw, bh, 43, 'rgba(18,16,34,0.9)'));
  if (letter) { drawBadge(ctx, -bw / 2 + 50, 0, letter, 32, idx); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `54px ${FONT_TITLE}`; ctx.fillStyle = '#fff'; ctx.fillText(label, -bw / 2 + 98, 4); }
  else { ctx.fillStyle = '#fff'; ctx.fillText(label, -tw / 2, 4); }
  ctx.restore();
}

// ---------- hook title ----------
export function drawHook(ctx, text, lt) {
  const k = pop(lt, 0.45);
  ctx.save(); ctx.translate(W / 2, 560); ctx.scale(k, k); ctx.rotate(-0.03);
  ctx.font = `120px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = text.toUpperCase().split(/\s+/);
  const lines = wrapWords(ctx, words, W - 160).map(l => l.join(' '));
  const lh = 132;
  lines.forEach((l, i) => outlined(ctx, l, 0, (i - (lines.length - 1) / 2) * lh, i === lines.length - 1 ? '#ffd83d' : '#ffffff', 20));
  ctx.restore();
}

// ---------- stamp ----------
export function drawStamp(ctx, text, lt, x = W / 2, y = 560, color = '#ff2d3d') {
  if (lt < 0) return;
  const k = lt < 0.25 ? 2.6 - 1.6 * ease.outCubic(lt / 0.25) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.14); ctx.scale(k, k); ctx.globalAlpha = clamp(lt / 0.12);
  ctx.font = `130px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = text.toUpperCase(); const tw = ctx.measureText(label).width;
  ctx.lineWidth = 16; ctx.strokeStyle = color; rr(ctx, -tw / 2 - 40, -95, tw + 80, 190, 22); ctx.stroke();
  ctx.lineWidth = 6; rr(ctx, -tw / 2 - 26, -81, tw + 52, 162, 14); ctx.stroke();
  ctx.fillStyle = color; ctx.fillText(label, 0, 10);
  ctx.restore();
}

// ---------- question banner ----------
export function drawQuestionBanner(ctx, text, lt, y = 420) {
  const k = pop(lt, 0.4);
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(k, k); ctx.rotate(Math.sin(lt * 2) * 0.015);
  ctx.font = `104px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = text.toUpperCase();
  let size = 104; while (ctx.measureText(label).width > W - 200 && size > 50) { size -= 4; ctx.font = `${size}px ${FONT_TITLE}`; }
  const tw = ctx.measureText(label).width;
  withShadow(ctx, 'rgba(0,0,0,0.5)', 26, 10, () => fillRR(ctx, -tw / 2 - 60, -size * 0.85, tw + 120, size * 1.7, 40, '#6a2bd9'));
  outlined(ctx, label, 0, 8, '#ffd83d', 12, '#2a0f5c');
  ctx.restore();
}

// ---------- countdown ring ----------
export function drawTimer(ctx, seconds, lt, title) {
  const cx = W / 2, cy = 700, r = 175;
  const k = pop(lt, 0.35);
  const left = Math.max(0, seconds - Math.max(0, lt - 0.2));
  const n = Math.ceil(left - 1e-6);
  const frac = left / seconds;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  withShadow(ctx, 'rgba(0,0,0,0.5)', 30, 10, () => circle(ctx, 0, 0, r + 40, 'rgba(18,16,34,0.92)'));
  ctx.lineCap = 'round'; ctx.lineWidth = 34;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  const col = frac > 0.5 ? '#ffd83d' : frac > 0.2 ? '#ff9f2d' : '#ff3b4a';
  ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
  // tick marks
  for (let i = 0; i < seconds; i++) { const a = -Math.PI / 2 + i / seconds * Math.PI * 2; circle(ctx, Math.cos(a) * (r + 30), Math.sin(a) * (r + 30), 7, i < n ? col : 'rgba(255,255,255,0.3)'); }
  const sub = (lt - 0.2) % 1; const beat = n > 0 ? 1 + 0.18 * (1 - ease.outCubic(clamp(sub / 0.3))) : 1;
  ctx.scale(beat, beat); ctx.font = `200px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  outlined(ctx, n > 0 ? String(n) : '0', 0, 18, '#ffffff', 14);
  ctx.restore();
  ctx.font = `600 40px ${FONT_TEXT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  outlined(ctx, 'Pause the video if you need more time!', W / 2, cy + r + 105, '#ffffff', 8);
}

// ---------- CTA card ----------
export function drawCTA(ctx, beat, lt, suspects) {
  const k = pop(lt, 0.4);
  ctx.save(); ctx.translate(W / 2, 640); ctx.scale(k, k);
  const w = 920, h = 600;
  withShadow(ctx, 'rgba(0,0,0,0.5)', 30, 12, () => fillRR(ctx, -w / 2, -h / 2, w, h, 48, '#ffffff'));
  // speech bubble icon
  fillRR(ctx, -60, -h / 2 + 40, 120, 90, 28, '#6a2bd9'); poly(ctx, [-20, -h / 2 + 126, 10, -h / 2 + 126, -26, -h / 2 + 160], '#6a2bd9');
  for (let i = -1; i <= 1; i++) circle(ctx, i * 30, -h / 2 + 85, 10, '#fff');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `62px ${FONT_TITLE}`; ctx.fillStyle = '#1a1230'; ctx.fillText('COMMENT YOUR ANSWER', 0, -h / 2 + 215);
  fitText(ctx, beat.text, w - 100, 46, '700', FONT_TEXT, 28); ctx.fillStyle = '#4a4560'; ctx.fillText(beat.text, 0, -h / 2 + 290);
  // letter buttons
  const n = suspects.length || 3; const bw = Math.min(250, (w - 80) / n - 20);
  suspects.forEach((s, i) => {
    const bx = -((n - 1) * (bw + 20)) / 2 + i * (bw + 20);
    const pk = pop(lt - 0.3 - i * 0.12, 0.3);
    ctx.save(); ctx.translate(bx, 60); ctx.scale(pk, pk);
    fillRR(ctx, -bw / 2, -60, bw, 120, 30, shade(LETTER_COLORS[i % 6], 0.82));
    drawBadge(ctx, -bw / 2 + 52, 0, String.fromCharCode(65 + i), 30, i);
    ctx.font = `38px ${FONT_TITLE}`; ctx.fillStyle = '#1a1230'; ctx.textAlign = 'left';
    const nm = s.name.toUpperCase(); fitText(ctx, nm, bw - 110, 38, '', FONT_TITLE, 20); ctx.fillText(nm, -bw / 2 + 96, 4);
    ctx.restore();
  });
  // sub pill
  const bounce = Math.sin(lt * 5) * 6;
  ctx.font = `56px ${FONT_TITLE}`; const sw = ctx.measureText(beat.sub.toUpperCase()).width + 90;
  fillRR(ctx, -sw / 2, h / 2 - 140 + bounce, sw, 96, 48, '#ffd83d'); ctx.fillStyle = '#1a1230'; ctx.textAlign = 'center';
  ctx.fillText(beat.sub.toUpperCase(), 0, h / 2 - 88 + bounce);
  ctx.restore();
}

// ---------- confetti ----------
export function drawConfetti(ctx, lt, seed = 3) {
  const r = rng(seed); const cols = ['#ffd83d', '#ff5a5f', '#3fa9f5', '#45c66a', '#a66bd8', '#ffffff'];
  for (let i = 0; i < 120; i++) {
    const x0 = r() * W, sp = 380 + r() * 420, y = -60 + (lt * sp + r() * 300) % (H + 120) - 200 * r();
    const x = x0 + Math.sin(lt * 3 + i) * 40; const rot = lt * (2 + r() * 4) + i;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); rect(ctx, -9, -5, 18, 10 + r() * 10, cols[i % cols.length]); ctx.restore();
  }
}

// ---------- winner card ----------
export function drawWinner(ctx, beat, lt) {
  drawConfetti(ctx, lt, 11);
  const k = pop(lt, 0.45);
  ctx.save(); ctx.translate(W / 2, 820); ctx.scale(k, k);
  const w = 900, h = 640;
  withShadow(ctx, 'rgba(0,0,0,0.5)', 30, 12, () => fillRR(ctx, -w / 2, -h / 2, w, h, 48, '#ffffff'));
  fillRR(ctx, -w / 2, -h / 2, w, 120, 48, '#6a2bd9'); rect(ctx, -w / 2, -h / 2 + 70, w, 50, '#6a2bd9');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `60px ${FONT_TITLE}`; ctx.fillStyle = '#ffd83d';
  ctx.fillText('FIRST TO SOLVE IT!', 0, -h / 2 + 66);
  drawProp(ctx, 'trophy', 0, -h / 2 + 250 + Math.sin(lt * 4) * 8, 1.05);
  ctx.font = `86px ${FONT_TITLE}`; fitText(ctx, beat.name.toUpperCase(), w - 80, 86, '', FONT_TITLE, 40); ctx.fillStyle = '#1a1230'; ctx.fillText(beat.name.toUpperCase(), 0, 30);
  if (beat.handle) { ctx.font = `600 40px ${FONT_TEXT}`; ctx.fillStyle = '#6a2bd9'; ctx.fillText(beat.handle, 0, 100); }
  if (beat.comment) {
    ctx.font = `600 38px ${FONT_TEXT}`; const lines = wrapWords(ctx, beat.comment.split(/\s+/), w - 160).map(l => l.join(' ')).slice(0, 3);
    const bh = lines.length * 50 + 40; fillRR(ctx, -w / 2 + 50, 150, w - 100, bh, 30, '#f1ecff');
    ctx.fillStyle = '#3a3550'; lines.forEach((l, i) => ctx.fillText(l, 0, 150 + 45 + i * 50));
  }
  ctx.restore();
}

// ---------- clue card ----------
export function drawClue(ctx, clue, lt, y) {
  if (lt < 0) return;
  const k = pop(lt, 0.35);
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(k, k);
  const w = 880, h = 170;
  withShadow(ctx, 'rgba(0,0,0,0.45)', 20, 8, () => fillRR(ctx, -w / 2, -h / 2, w, h, 34, '#fffaf0'));
  fillRR(ctx, -w / 2, -h / 2, 26, h, 13, '#ffd83d');
  drawProp(ctx, clue.prop || 'question', -w / 2 + 120, 0, 0.62);
  if (clue.cross) drawCross(ctx, -w / 2 + 120, 0, 58, clamp((lt - 0.6) / 0.4));
  ctx.font = `50px ${FONT_TITLE}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1a1230';
  const label = clue.text.toUpperCase(); fitText(ctx, label, w - 280, 50, '', FONT_TITLE, 26); ctx.fillText(label, -w / 2 + 230, 6);
  ctx.restore();
}

// ---------- next-case teaser ----------
export function drawTeaser(ctx, beat, lt) {
  const k = pop(lt, 0.45);
  ctx.save(); ctx.translate(W / 2, 760); ctx.scale(k, k);
  const w = 880, h = 820;
  withShadow(ctx, 'rgba(0,0,0,0.55)', 30, 12, () => fillRR(ctx, -w / 2, -h / 2, w, h, 50, '#1d1240'));
  ctx.lineWidth = 8; ctx.strokeStyle = '#ffd83d'; rr(ctx, -w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 40); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `56px ${FONT_TITLE}`; const lw = ctx.measureText(beat.label.toUpperCase()).width + 80;
  fillRR(ctx, -lw / 2, -h / 2 + 60, lw, 96, 48, '#ffd83d'); ctx.fillStyle = '#1a1230'; ctx.fillText(beat.label.toUpperCase(), 0, -h / 2 + 112);
  ctx.font = `80px ${FONT_TITLE}`; const lines = wrapWords(ctx, (beat.title || 'Coming soon').toUpperCase().split(/\s+/), w - 120).map(l => l.join(' '));
  lines.forEach((l, i) => outlined(ctx, l, 0, -h / 2 + 240 + i * 90, '#ffffff', 10, '#000'));
  const py = 110 + Math.sin(lt * 3) * 12;
  drawProp(ctx, beat.prop || 'question', 0, py, 1.5, Math.sin(lt * 2) * 0.08);
  ctx.font = `120px ${FONT_TITLE}`;
  for (const [x, y, s] of [[-300, 40, 1], [300, 20, 1.2], [-250, 260, 0.8], [280, 270, 0.9]]) { ctx.save(); ctx.translate(x, y + Math.sin(lt * 3 + x) * 10); ctx.scale(s, s); outlined(ctx, '?', 0, 0, '#a66bff', 8, '#2a0f5c'); ctx.restore(); }
  ctx.font = `54px ${FONT_TITLE}`; outlined(ctx, 'COMING SOON', 0, h / 2 - 80, '#ffd83d', 8, '#000');
  ctx.restore();
}

export function drawFlash(ctx, a, color = '#000') { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; rect(ctx, 0, 0, W, H, color); ctx.restore(); }
