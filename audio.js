// Music bed, sound effects and the final mix, all made in plain JavaScript (no files to download).
export const RATE = 48000;

export function resample(src, from, to = RATE) {
  if (from === to) return Float32Array.from(src);
  const n = Math.floor(src.length * to / from), out = new Float32Array(n), k = from / to;
  for (let i = 0; i < n; i++) { const x = i * k, i0 = Math.floor(x), f = x - i0; out[i] = (src[i0] || 0) * (1 - f) + (src[i0 + 1] || 0) * f; }
  return out;
}

// loudness envelope per video frame, 0..1, used for lip sync
export function envelope(samples, rate = RATE, fps = 30) {
  const hop = Math.round(rate / fps), n = Math.ceil(samples.length / hop), env = new Float32Array(n);
  let max = 1e-6;
  for (let f = 0; f < n; f++) { let s = 0; const a = f * hop, b = Math.min(samples.length, a + hop); for (let i = a; i < b; i++) s += samples[i] * samples[i]; env[f] = Math.sqrt(s / Math.max(1, b - a)); if (env[f] > max) max = env[f]; }
  for (let f = 0; f < n; f++) env[f] = Math.min(1, Math.pow(env[f] / (max * 0.75), 0.8));
  return env;
}

// trim silence at the start/end of a TTS clip and normalise its level
export function tidyVoice(s) {
  let a = 0, b = s.length - 1; const th = 0.01;
  while (a < b && Math.abs(s[a]) < th) a++;
  while (b > a && Math.abs(s[b]) < th) b--;
  a = Math.max(0, a - 480); b = Math.min(s.length - 1, b + 2400);
  const out = s.slice(a, b + 1);
  let sum = 0; for (let i = 0; i < out.length; i++) sum += out[i] * out[i];
  const rms = Math.sqrt(sum / Math.max(1, out.length)) || 1e-4;
  const g = Math.min(8, 0.16 / rms);
  for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}

// ---------- tiny synth ----------
const TAU = Math.PI * 2;
function noiseGen(seed = 1) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; }
const midi = n => 440 * Math.pow(2, (n - 69) / 12);

function addTone(buf, at, dur, freq, gain, { type = 'sine', attack = 0.005, decay = dur, slide = 0, pan = 0 } = {}) {
  const [L, R] = buf; const s0 = Math.floor(at * RATE), n = Math.floor(dur * RATE);
  const gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const j = s0 + i; if (j < 0 || j >= L.length) continue;
    const t = i / RATE; const f = freq + slide * (t / dur);
    ph += TAU * f / RATE;
    let v;
    if (type === 'sine') v = Math.sin(ph);
    else if (type === 'tri') v = 2 / Math.PI * Math.asin(Math.sin(ph));
    else if (type === 'square') v = Math.sin(ph) > 0 ? 0.6 : -0.6;
    else v = ((ph / TAU) % 1) * 2 - 1; // saw
    const env = Math.min(1, t / attack) * Math.exp(-t / (decay * 0.35));
    L[j] += v * env * gl; R[j] += v * env * gr;
  }
}
function addNoise(buf, at, dur, gain, { lp = 0.2, sweep = 0, decay = dur, seed = 7 } = {}) {
  const [L, R] = buf; const s0 = Math.floor(at * RATE), n = Math.floor(dur * RATE); const rnd = noiseGen(seed);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const j = s0 + i; if (j < 0 || j >= L.length) continue;
    const t = i / RATE; const a = Math.max(0.01, Math.min(0.95, lp + sweep * Math.sin(Math.PI * t / dur)));
    y += a * (rnd() - y);
    const env = Math.min(1, t / 0.01) * (sweep ? Math.sin(Math.PI * t / dur) : Math.exp(-t / (decay * 0.35)));
    L[j] += y * env * gain; R[j] += y * env * gain;
  }
}

// Level of each effect, set so that effects sit about 10 to 14 dB under a speaking voice
// (measured: before this, the sting and the stamp were louder than the voice).
const SFX_LEVEL = { whoosh: 0.35, tick: 0.45, ding: 0.35, pop: 0.27, stamp: 0.14, sting: 0.2, fanfare: 0.6 };
export function sfx(buf, type, at) {
  const g = SFX_LEVEL[type] ?? 0.3;
  const tmp = [new Float32Array(buf[0].length), new Float32Array(buf[1].length)];
  rawSfx(tmp, type, at);
  const s0 = Math.max(0, Math.floor((at - 0.2) * RATE)), s1 = Math.min(buf[0].length, s0 + Math.ceil(2.2 * RATE));
  for (let i = s0; i < s1; i++) { buf[0][i] += tmp[0][i] * g; buf[1][i] += tmp[1][i] * g; }
}
function rawSfx(buf, type, at) {
  switch (type) {
    case 'whoosh': addNoise(buf, at - 0.1, 0.45, 0.5, { lp: 0.05, sweep: 0.35, seed: Math.floor(at * 100) + 3 }); break;
    case 'tick': addTone(buf, at, 0.06, 2200, 0.35, { decay: 0.05 }); addTone(buf, at, 0.04, 1100, 0.2, { decay: 0.03 }); break;
    case 'ding': [1, 2.01, 3.2].forEach((m, i) => addTone(buf, at, 1.2, 1046 * m, 0.25 / (i + 1), { decay: 1.0 })); break;
    case 'pop': addTone(buf, at, 0.14, 700, 0.5, { slide: -450, decay: 0.12 }); break;
    case 'stamp': addTone(buf, at, 0.35, 90, 0.9, { slide: -40, decay: 0.3 }); addNoise(buf, at, 0.2, 0.5, { lp: 0.3, decay: 0.1 }); break;
    case 'sting': [57, 60, 64].forEach(n => addTone(buf, at, 1.1, midi(n - 12), 0.18, { type: 'saw', attack: 0.02, decay: 0.9 })); addTone(buf, at, 0.6, 55, 0.5, { decay: 0.5 }); break;
    case 'fanfare': [60, 64, 67, 72].forEach((n, i) => addTone(buf, at + i * 0.12, i === 3 ? 0.9 : 0.25, midi(n + 12), 0.22, { type: 'square', attack: 0.01, decay: i === 3 ? 0.8 : 0.2 })); break;
  }
}

// a looping background tune; style: mystery | happy | tense | none
export function musicBed(seconds, style = 'mystery') {
  const n = Math.ceil(seconds * RATE); const buf = [new Float32Array(n), new Float32Array(n)];
  if (style === 'none' || style === 'off') return buf;
  const S = {
    mystery: { bpm: 92, prog: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], lead: 'tri', hat: true },
    tense:   { bpm: 110, prog: [[52, 55, 59], [52, 55, 58], [53, 56, 60], [51, 55, 58]], lead: 'saw', hat: true },
    happy:   { bpm: 118, prog: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], lead: 'square', hat: true },
  }[style] || null;
  const st = S || { bpm: 92, prog: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], lead: 'tri', hat: true };
  const beat = 60 / st.bpm; const bar = beat * 4;
  for (let b = 0, t0 = 0; t0 < seconds; b++, t0 += bar) {
    const ch = st.prog[b % st.prog.length];
    addTone(buf, t0, bar, midi(ch[0] - 24), 0.32, { type: 'sine', attack: 0.02, decay: bar * 1.4 });
    addTone(buf, t0 + beat * 2, beat * 2, midi(ch[0] - 24), 0.2, { type: 'sine', attack: 0.02, decay: beat * 2 });
    for (let k = 0; k < 8; k++) {
      const note = ch[[0, 1, 2, 1, 0, 2, 1, 2][k]] + (k >= 4 ? 12 : 0);
      addTone(buf, t0 + k * beat / 2, beat * 0.9, midi(note), 0.07, { type: st.lead, attack: 0.01, decay: beat * 0.7, pan: k % 2 ? 0.4 : -0.4 });
    }
    for (let k = 0; k < 4; k++) {
      addTone(buf, t0 + k * beat, 0.18, 60, 0.35, { slide: -25, decay: 0.15 });
      if (st.hat) addNoise(buf, t0 + k * beat + beat / 2, 0.05, 0.06, { lp: 0.9, decay: 0.04, seed: b * 8 + k + 1 });
    }
  }
  return buf;
}

// voices: {beatId: {samples (mono, RATE)}} ; returns {left,right,sampleRate}
export function mixTimeline(tl, voices = {}, { music = 'mystery', musicGain = 0.55, sfxGain = 0.8, sfxLevel = 'normal' } = {}) {
  const n = Math.ceil(tl.duration * RATE);
  const vo = new Float32Array(n);
  for (const seg of tl.segments) {
    const v = voices[seg.beat.id]; if (!v || !v.samples) continue;
    const s0 = Math.floor(seg.voiceAt * RATE);
    for (let i = 0; i < v.samples.length && s0 + i < n; i++) vo[s0 + i] += v.samples[i];
  }
  const fx = [new Float32Array(n), new Float32Array(n)];
  for (const e of tl.sfx) sfx(fx, e.type, e.t);
  sfxGain *= ({ off: 0, low: 0.5, normal: 1, high: 1.6 })[sfxLevel] ?? 1;
  const bed = musicBed(tl.duration, tl.plan.music || music);
  // duck the music while someone talks
  const win = Math.round(RATE * 0.05); let env = 0;
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.abs(vo[i]); env = a > env ? env + (a - env) * 0.02 : env * (1 - 1 / (win * 6));
    const duck = 1 - Math.min(0.6, env * 6);
    const m = musicGain * 0.5 * duck;
    const f = sfxGain * (1 - Math.min(0.5, env * 6)); // effects also step back while someone talks
    L[i] = vo[i] + bed[0][i] * m + fx[0][i] * f;
    R[i] = vo[i] + bed[1][i] * m + fx[1][i] * f;
  }
  // loudness: bring the overall level near -16 LUFS-ish (RMS ~0.13), then a soft limiter
  let sum = 0; for (let i = 0; i < n; i++) sum += (L[i] * L[i] + R[i] * R[i]) / 2;
  const rms = Math.sqrt(sum / Math.max(1, n)) || 1e-4; const g = Math.min(6, 0.13 / rms);
  for (let i = 0; i < n; i++) { L[i] = soft(L[i] * g); R[i] = soft(R[i] * g); }
  return { left: L, right: R, sampleRate: RATE };
}
function soft(x) { const ax = Math.abs(x); return ax < 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((ax - 0.8) / 0.18)); }

export function toWav({ left, right, sampleRate }) {
  const n = left.length, buf = new ArrayBuffer(44 + n * 4), d = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true);
  d.setUint32(24, sampleRate, true); d.setUint32(28, sampleRate * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 4, true);
  for (let i = 0, o = 44; i < n; i++, o += 4) { d.setInt16(o, Math.max(-1, Math.min(1, left[i])) * 32767, true); d.setInt16(o + 2, Math.max(-1, Math.min(1, right[i])) * 32767, true); }
  return buf;
}
