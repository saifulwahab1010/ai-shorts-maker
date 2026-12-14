// Draws one frame of the video at time t. Used by the live preview and by the MP4 export.
import { W, H, hash, circle, clamp, ease } from './gfx.js';
import { drawBackground } from './places.js';
import { drawProp, drawCross } from './props.js';
import { lookFor, drawPerson, drawImageCharacter } from './people.js';
import { PROPS, findAllKeys } from './keywords.js';
import { FPS, segmentAt, sceneAt } from './timeline.js';
import * as O from './overlays.js';

const STICKY = new Set(['question', 'timer', 'cta', 'winner', 'reveal', 'next']);
const GONE = /\b(went out|gone|off|vanished|vanish|missing|stolen|gayab|chori|band|nahi|no)\b/i;

export function prepare(tl) {
  let sticky = null, lastScene = -1;
  for (const seg of tl.segments) {
    if (seg.scene !== lastScene) { sticky = null; lastScene = seg.scene; }
    if (STICKY.has(seg.beat.type)) sticky = seg;
    seg.sticky = sticky;
    const txt = (seg.beat.text || '').replace(/\*/g, '');
    seg.props = seg.beat.type === 'say' ? findAllKeys(PROPS, txt).filter(p => p !== 'question' && p !== 'cup').slice(0, 2) : [];
    seg.gone = seg.beat.who === 'narrator' && GONE.test(txt);
  }
  tl.looks = {};
  for (const [k, c] of Object.entries(tl.plan.cast)) tl.looks[k] = lookFor(c);
  tl.prepared = true;
  return tl;
}

function talkAt(seg, t, assets) {
  const v = assets.voices?.[seg.beat.id];
  if (v && v.env) {
    const i = Math.floor((t - seg.voiceAt) * FPS);
    return i >= 0 && i < v.env.length ? v.env[i] : 0;
  }
  const on = seg.words.some(w => t >= w.start && t < w.end);
  return on ? 0.45 + 0.4 * Math.abs(Math.sin(t * 17)) : 0;
}

function charImage(assets, key, mood) {
  const c = assets.characters?.[key];
  if (!c) return null;
  return (mood && c.moods?.[mood]) || c.img || null;
}

function drawChar(ctx, tl, assets, key, x, y, scale, opts) {
  const img = charImage(assets, key, opts.mood);
  if (img) drawImageCharacter(ctx, img, x, y, scale, opts);
  else drawPerson(ctx, tl.looks[key] || lookFor({ name: key }), x, y, scale, opts);
}

function blinkAt(t, key) { return ((t * 1000 + (hash(key) % 3000)) % 3600) < 130; }

function lineup(ctx, tl, assets, keys, t, { feetY = 1330, scale, highlight = null, tagK = 0.72, moods = {}, enterAt = 0 } = {}) {
  const n = keys.length; if (!n) return;
  const sc = scale ?? (n <= 2 ? 0.6 : n === 3 ? 0.54 : 0.44);
  keys.forEach((k, i) => {
    const x = W * (i + 0.5) / n;
    const appear = ease.outBack(clamp((t - enterAt - i * 0.08) / 0.35));
    if (appear <= 0) return;
    const isH = highlight === k;
    ctx.save();
    if (highlight && !isH) ctx.globalAlpha = 0.45;
    if (isH) { const g = ctx.createRadialGradient(x, feetY - 320, 40, x, feetY - 320, 420); g.addColorStop(0, 'rgba(255,230,90,0.75)'); g.addColorStop(1, 'rgba(255,230,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - 420, feetY - 760, 840, 840); }
    const s = sc * appear * (isH ? 1.18 : 1);
    drawChar(ctx, tl, assets, k, x, feetY, s, { mood: moods[k] || 'normal', t: t + i, talk: 0, blink: blinkAt(t, k) });
    ctx.restore();
    const c = tl.plan.cast[k];
    const li = tl.plan.suspects.indexOf(k);
    if (c) O.drawNameTag(ctx, c.name, li >= 0 ? String.fromCharCode(65 + li) : null, li, x, feetY + 62, tagK * Math.min(1, appear) * (n >= 4 ? 0.8 : 1));
  });
}

export function drawFrame(ctx, tl, t, assets = {}) {
  if (!tl.prepared) prepare(tl);
  const plan = tl.plan;
  const span = sceneAt(tl, t); const scene = span.scene;
  const seg = segmentAt(tl, t);
  const inSeg = seg && seg.scene === span.index && t < seg.end + 1e-6;
  const lt = inSeg ? t - seg.start : 0;
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
  drawBackground(ctx, scene, t, scene.bgImage ? assets.backgrounds?.[scene.bgImage] : null);

  const beat = inSeg ? seg.beat : null;
  const sticky = inSeg ? seg.sticky : null;
  const st = sticky ? t - sticky.start : 0;
  const speaker = beat && beat.type === 'say' && beat.who !== 'narrator' ? beat.who : null;
  let captions = beat && beat.type === 'say';
  let topY = 430; // where stamps / big props go

  // ---- characters ----
  if (speaker) {
    const enter = seg.start - (tl.segments[tl.segments.indexOf(seg) - 1]?.beat.who === speaker ? 10 : 0);
    const k = ease.outBack(clamp((t - enter) / 0.3));
    drawChar(ctx, tl, assets, speaker, W / 2, 1330, 0.8 * (0.85 + 0.15 * k), { mood: beat.mood || 'normal', talk: talkAt(seg, t, assets), t, blink: blinkAt(t, speaker) });
    // props the speaker mentions float beside them
    seg.props.forEach((p, i) => {
      const side = i % 2 === 0 ? 1 : -1, pk = ease.outBack(clamp((lt - 0.2 - i * 0.2) / 0.35));
      if (pk > 0) drawProp(ctx, p, W / 2 + side * 330, 880 + Math.sin(t * 2 + i) * 14, 0.85 * pk, side * 0.08);
    });
    const c = plan.cast[speaker]; const li = plan.suspects.indexOf(speaker);
    if (c) O.drawNameTag(ctx, c.name, li >= 0 ? String.fromCharCode(65 + li) : null, li, W / 2, 1392, ease.outBack(clamp(lt / 0.3)));
  } else if (sticky && ['question', 'timer', 'cta', 'reveal'].includes(sticky.beat.type)) {
    const keys = plan.suspects.length ? plan.suspects : scene.present;
    const type = sticky.beat.type;
    const moods = {};
    if (type === 'reveal') keys.forEach(k => moods[k] = k === sticky.beat.target ? 'scared' : 'surprised');
    if (type === 'timer' || type === 'cta') lineup(ctx, tl, assets, keys, t, { feetY: 1440, scale: keys.length > 3 ? 0.38 : 0.46, tagK: 0.62, enterAt: type === sticky.beat.type ? 0 : 0 });
    else lineup(ctx, tl, assets, keys, t, { feetY: 1330, highlight: type === 'reveal' ? sticky.beat.target : null, moods, enterAt: span.start });
  } else if (!sticky && beat && beat.type === 'say' && scene.present.length) {
    lineup(ctx, tl, assets, scene.present, t, { feetY: 1330 });
  } else if (beat && beat.type === 'say' && !sticky) {
    // narrator with nobody on screen: show what the line talks about, big
    const props = seg.props.length ? seg.props : scene.props.slice(0, 1);
    props.forEach((p, i) => {
      const n = props.length, x = W * (i + 0.5) / n, pk = ease.outBack(clamp((lt - i * 0.25) / 0.4));
      if (pk <= 0) return;
      const fade = seg.gone ? 1 - 0.55 * clamp((lt - 0.9) / 0.5) : 1;
      ctx.save(); ctx.globalAlpha = fade;
      drawProp(ctx, p, x, 900 + Math.sin(t * 2 + i) * 16, (n > 1 ? 1.3 : 1.8) * pk, Math.sin(t * 1.5 + i) * 0.05);
      ctx.restore();
      if (seg.gone) drawCross(ctx, x, 900, n > 1 ? 120 : 160, clamp((lt - 0.9) / 0.4));
    });
    if (props.length) topY = 430;
  }

  // ---- scene-level things ----
  if (scene.stamp) O.drawStamp(ctx, scene.stamp, t - span.start - 0.35, W / 2, speaker ? 420 : 470);
  if (scene.clues.length) {
    const n = scene.clues.length, dur = span.end - span.start;
    scene.clues.forEach((c, i) => O.drawClue(ctx, c, t - span.start - 0.3 - i * Math.max(1.2, (dur - 0.6) / n), 330 + i * 200));
  }

  // ---- beat overlays ----
  if (beat && beat.type === 'hook') { O.drawHook(ctx, beat.text, lt); captions = false; }
  if (sticky && !speaker) {
    const b = sticky.beat;
    if (b.type === 'question') O.drawQuestionBanner(ctx, b.text, st, plan.scenes[span.index].clues.length ? 330 + 200 * plan.scenes[span.index].clues.length : 430);
    if (b.type === 'timer') {
      const q = lastQuestion(tl, sticky) || 'Who did it?';
      O.drawQuestionBanner(ctx, q, 1, 330);
      O.drawTimer(ctx, b.seconds, st, q);
    }
    if (b.type === 'cta') { const sus = (plan.suspects.length ? plan.suspects : scene.present).map(k => plan.cast[k]).filter(Boolean); O.drawCTA(ctx, b, st, sus); }
    if (b.type === 'winner') O.drawWinner(ctx, b, st);
    if (b.type === 'reveal') {
      const c = plan.cast[b.target];
      O.drawQuestionBanner(ctx, c ? `It was the ${c.name}!` : 'Solved!', st, 400);
      O.drawStamp(ctx, b.text || 'Case closed', st - 0.6, W / 2, 1060, '#21b45a');
      if (beat === b) captions = false;
    }
    if (b.type === 'next') O.drawTeaser(ctx, b, st);
    if (beat === b) captions = false;
    if (['winner', 'next', 'cta', 'timer'].includes(b.type)) captions = captions && b.type !== 'cta' && b.type !== 'timer';
  }

  // ---- captions ----
  if (captions && seg.words.length) {
    if (!seg.pages) seg.pages = O.layoutCaptions(ctx, seg.words);
    const cy = sticky && ['winner', 'next'].includes(sticky.beat.type) ? 1640 : sticky && sticky.beat.type === 'question' ? 1600 : 1575;
    O.drawCaptions(ctx, seg.pages, t, cy);
  }

  O.drawTopBar(ctx, plan, t, tl.duration);
  // quick dip at each scene change
  const since = t - span.start;
  if (span.index > 0 && since < 0.2) O.drawFlash(ctx, 0.55 * (1 - since / 0.2));
  if (t < 0.25) O.drawFlash(ctx, 1 - t / 0.25);
  ctx.restore();
}

function lastQuestion(tl, seg) {
  const i = tl.segments.indexOf(seg);
  for (let j = i; j >= 0; j--) { const b = tl.segments[j].beat; if (b.type === 'question') return b.text; if (tl.segments[j].scene !== seg.scene && j < i - 6) break; }
  return null;
}
