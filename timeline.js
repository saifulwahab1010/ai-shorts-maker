// Turns a plan + voice clips into a timed list of segments that the renderer and the audio mixer both read.
export const FPS = 30;
export const MAX_SECONDS = 180;
const GAP = 0.22;

// "*vanished!*" -> [{text:'vanished!', emph:true}]
export function splitWords(text) {
  const out = []; let emph = false;
  for (const tok of stripTags(text).split(/\s+/).filter(Boolean)) {
    let w = tok, e = emph;
    if (w.startsWith('*')) { e = true; w = w.slice(1); emph = true; }
    if (w.endsWith('*') || w.match(/\*[.,!?…:;]*$/)) { w = w.replace(/\*([.,!?…:;]*)$/, '$1'); emph = false; }
    if (w) out.push({ text: w, emph: e });
  }
  return out;
}
export const stripTags = (t) => String(t || '').replace(/\[[^\]]*\]/g, ' ');
export function spokenText(text) { return stripTags(text).replace(/\*/g, '').replace(/\s+/g, ' ').trim(); }
export function estimateSpeech(text, speed = 1) {
  const words = spokenText(text).split(' ').filter(Boolean).length;
  return words ? Math.max(0.9, words / (2.7 * speed) + 0.25) : 0;
}

function timeWords(words, start, dur) {
  if (!words.length) return [];
  const lead = Math.min(0.12, dur * 0.05), tail = Math.min(0.25, dur * 0.1);
  const span = Math.max(0.2, dur - lead - tail);
  const weights = words.map(w => w.text.length + 2 + (/[.,!?…]$/.test(w.text) ? 3 : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let t = start + lead;
  return words.map((w, i) => { const d = span * weights[i] / total; const o = { ...w, start: t, end: t + d }; t += d; return o; });
}

// voices: { [beatId]: { duration, env:Float32Array (per frame), samples } }
export function buildTimeline(plan, voices = {}) {
  const segments = [], sceneSpans = [], sfx = [];
  let t = 0.15;
  const voiceDur = (b) => voices[b.id]?.duration ?? estimateSpeech(b.text);

  plan.scenes.forEach((scene, si) => {
    const sceneStart = t;
    if (si > 0) sfx.push({ t, type: 'whoosh' });
    if (scene.stamp) sfx.push({ t: t + 0.35, type: 'stamp' });
    for (const b of scene.beats) {
      const vd = b.text ? voiceDur(b) : 0;
      let dur, voiceAt = t;
      switch (b.type) {
        case 'hook': dur = Math.max(2.4, vd + 0.5); voiceAt = t + 0.25; sfx.push({ t, type: 'sting' }); break;
        case 'question': dur = Math.max(1.8, vd + 0.35); sfx.push({ t, type: 'sting' }); break;
        case 'timer':
          dur = b.seconds + 0.7;
          for (let k = 0; k < b.seconds; k++) sfx.push({ t: t + 0.2 + k, type: 'tick' });
          sfx.push({ t: t + 0.2 + b.seconds, type: 'ding' });
          break;
        case 'cta': dur = Math.max(3.6, vd + 1.2); voiceAt = t + 0.4; sfx.push({ t: t + 0.1, type: 'pop' }); break;
        case 'winner': dur = Math.max(3.4, vd + 1.0); voiceAt = t + 0.5; sfx.push({ t: t + 0.15, type: 'fanfare' }); break;
        case 'reveal': dur = Math.max(2.6, vd + 0.6); voiceAt = t + 0.3; sfx.push({ t: t + 0.2, type: 'ding' }); break;
        case 'next': dur = Math.max(3.2, vd + 0.6); voiceAt = t + 0.3; sfx.push({ t, type: 'whoosh' }); break;
        case 'pause': dur = b.seconds; break;
        default: dur = Math.max(0.9, vd + GAP);
      }
      const words = b.text ? timeWords(splitWords(b.text), voiceAt, vd || estimateSpeech(b.text)) : [];
      segments.push({ beat: b, scene: si, start: t, dur, end: t + dur, voiceAt, voiceDur: vd, words });
      t += dur;
    }
    // a scene with only a stamp or clues still needs screen time
    if (!scene.beats.length) t += 1.6;
    sceneSpans.push({ scene, index: si, start: sceneStart, end: t });
  });
  const duration = t + 0.4;
  // which suspects get letters
  const letters = {}; plan.suspects.forEach((k, i) => letters[k] = String.fromCharCode(65 + i));
  return { plan, segments, scenes: sceneSpans, sfx, duration, letters, tooLong: duration > MAX_SECONDS, frames: Math.ceil(duration * FPS) };
}

export function segmentAt(tl, t) {
  let lo = 0, hi = tl.segments.length - 1, ans = tl.segments[0];
  while (lo <= hi) { const m = (lo + hi) >> 1; if (tl.segments[m].start <= t) { ans = tl.segments[m]; lo = m + 1; } else hi = m - 1; }
  return ans;
}
export function sceneAt(tl, t) {
  for (let i = tl.scenes.length - 1; i >= 0; i--) if (tl.scenes[i].start <= t) return tl.scenes[i];
  return tl.scenes[0];
}
