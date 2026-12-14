// Free voices made inside the browser with Kokoro (no key, no server). The model (~90 MB) downloads once
// from Hugging Face and the browser keeps it, so later videos start much faster.
import { resample, tidyVoice, envelope, RATE } from './audio.js';
import { spokenText } from './timeline.js';

// Two kinds of voices:
// 1) English voices made inside the browser with Kokoro. Free, no key, unlimited.
// 2) Hindi / Urdu voices with feeling, made by Google Gemini with YOUR OWN Gemini key (Settings).
//    They also speak English. Google's free limit is small (about 10 lines a day per model),
//    so finished lines are saved in this browser and never asked for twice.
export const VOICES = {
  male: [['am_michael', 'Michael (US)'], ['bm_george', 'George (UK, detective)'], ['am_fenrir', 'Fenrir (US, energetic)'], ['am_puck', 'Puck (US, fun)'],
    ['am_adam', 'Adam (US)'], ['am_eric', 'Eric (US)'], ['am_liam', 'Liam (US)'], ['am_onyx', 'Onyx (US, deep)'], ['bm_lewis', 'Lewis (UK)'], ['bm_daniel', 'Daniel (UK, older)'], ['bm_fable', 'Fable (UK)']],
  female: [['af_heart', 'Heart (US)'], ['bf_emma', 'Emma (UK)'], ['af_bella', 'Bella (US)'], ['af_sky', 'Sky (US, young)'],
    ['af_nicole', 'Nicole (US, soft)'], ['af_sarah', 'Sarah (US)'], ['bf_isabella', 'Isabella (UK)'], ['bf_alice', 'Alice (UK)'], ['bf_lily', 'Lily (UK)']],
};
export const GEMINI_VOICES = {
  male: [['g:Charon', 'Charon (calm storyteller)'], ['g:Puck', 'Puck (lively)'], ['g:Fenrir', 'Fenrir (excited)'], ['g:Algenib', 'Algenib (rough, older)']],
  female: [['g:Kore', 'Kore (firm)'], ['g:Leda', 'Leda (young)'], ['g:Aoede', 'Aoede (light)'], ['g:Gacrux', 'Gacrux (mature)']],
};
export const ALL_VOICES = [...VOICES.male, ...VOICES.female, ...GEMINI_VOICES.male, ...GEMINI_VOICES.female];
export const DEFAULT_NARRATOR = 'am_michael';
export const DEFAULT_NARRATOR_HI = 'g:Charon';
export const isGemini = (v) => String(v || '').startsWith('g:');
export const voiceName = (v) => ALL_VOICES.find(([id]) => id === v)?.[1] || v;
// groups for the voice dropdowns
export function voiceGroups() {
  return [
    ['English: best (free)', [VOICES.male[0], VOICES.male[1], VOICES.female[0], VOICES.female[1]]],
    ['Hindi / Urdu with feeling (Gemini key)', [...GEMINI_VOICES.male, ...GEMINI_VOICES.female]],
    ['More English (free)', [...VOICES.male.slice(2), ...VOICES.female.slice(2)]],
  ];
}

let ttsPromise = null;
export function loadTTS(onProgress) {
  if (!ttsPromise) {
    ttsPromise = (async () => {
      const { KokoroTTS } = await import('../vendor/kokoro.web.js');
      let device = 'wasm';
      try { if (navigator.gpu && await navigator.gpu.requestAdapter()) device = 'webgpu'; } catch (e) { /* no gpu */ }
      const files = {};
      const progress = (p) => {
        if (!onProgress || !p) return;
        if (p.file && p.total) files[p.file] = [p.loaded || 0, p.total];
        const tot = Object.values(files).reduce((a, [, t]) => a + t, 0), got = Object.values(files).reduce((a, [l]) => a + l, 0);
        onProgress(tot ? got / tot : 0, p.status);
      };
      try {
        return await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: device === 'webgpu' ? 'fp32' : 'q8', device, progress_callback: progress });
      } catch (e) {
        if (device === 'webgpu') return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm', progress_callback: progress });
        throw e;
      }
    })();
    ttsPromise.catch(() => { ttsPromise = null; });
  }
  return ttsPromise;
}

// Give every speaker a voice: the script's choice first, then the saved character's, then one that fits.
// useGemini = the lines are Hindi/Urdu and a Gemini key is set.
// hasKey = a Gemini key is saved (then a Gemini voice the user picked is kept even for English).
export function assignVoices(plan, savedChars = {}, narratorVoice, { useGemini = false, hasKey = useGemini } = {}) {
  const ok = (v) => v && ALL_VOICES.some(([id]) => id === v) && (hasKey || !isGemini(v));
  const pool = useGemini ? GEMINI_VOICES : VOICES;
  let narr = plan.narratorVoice || narratorVoice;
  if (!ok(narr) || (useGemini && !isGemini(narr))) narr = useGemini ? DEFAULT_NARRATOR_HI : DEFAULT_NARRATOR;
  const used = new Set([narr]); const out = { narrator: narr };
  for (const [k, c] of Object.entries(plan.cast)) {
    const v = c.voice || savedChars[k]?.voice;
    if (ok(v) && (!useGemini || isGemini(v))) { out[k] = v; used.add(v); }
  }
  for (const [k, c] of Object.entries(plan.cast)) {
    if (out[k]) continue;
    const female = (savedChars[k]?.gender || c.gender) === 'f';
    let pref = (female ? pool.female : pool.male).map(v => v[0]);
    if (!useGemini) {
      if (c.role === 'detective' || c.role === 'police') pref = ['bm_george', 'am_onyx', ...pref];
      if (c.role === 'oldman') pref = ['bm_daniel', 'bm_fable', ...pref];
      if (c.role === 'student' || c.role === 'girl') pref = female ? ['af_sky', ...pref] : ['am_puck', ...pref];
    } else {
      if (c.role === 'oldman') pref = ['g:Algenib', ...pref];
      if (c.role === 'oldwoman' || c.role === 'mother') pref = ['g:Gacrux', ...pref];
      if (c.role === 'student' || c.role === 'girl') pref = female ? ['g:Leda', ...pref] : ['g:Puck', ...pref];
    }
    out[k] = pref.find(v => !used.has(v)) || pref[0];
    used.add(out[k]);
  }
  return out;
}

// ---------- how each line should feel ----------
const MOOD_TONE = {
  angry: 'angry and loud, really upset', scared: 'scared and nervous, voice a little shaky', surprised: 'shocked and surprised',
  sad: 'sad and low', happy: 'happy and cheerful', normal: 'calm',
};
const MOOD_SPEED = { angry: 1.07, scared: 1.08, surprised: 1.05, sad: 0.92, happy: 1.03 };
export function directionFor(b, plan) {
  const parts = [];
  if (b.mood && MOOD_TONE[b.mood]) parts.push(MOOD_TONE[b.mood]);
  if (b.tone) parts.push(b.tone);
  if (!parts.length) {
    const suspect = plan.suspects?.includes(b.who);
    const role = plan.cast[b.who]?.role;
    if (b.type === 'hook') parts.push('dramatic and gripping, hooking the viewer in the first second');
    else if (b.type === 'question') parts.push('suspenseful, teasing the viewer to guess');
    else if (b.type === 'cta') parts.push('energetic and friendly, inviting viewers to comment');
    else if (b.type === 'winner') parts.push('excited, celebrating');
    else if (b.type === 'reveal') parts.push('dramatic reveal, slow then strong');
    else if (b.type === 'next') parts.push('excited teaser');
    else if (b.who === 'narrator') parts.push('a gripping mystery storyteller, building suspense');
    else if (suspect) parts.push('defensive and a little nervous, like someone suspected of a theft who insists they are innocent');
    else if (role === 'detective' || role === 'police') parts.push('firm and questioning, like a sharp detective');
    else parts.push('natural and expressive, like a real person in a drama');
  }
  return parts.join('; ');
}
const LANG_NOTE = {
  hindi: 'Speak natural, fluent Hindi (Hindustani) with a native accent.',
  urdu: 'Speak natural, fluent Urdu with a native Pakistani accent.',
  roman: 'The transcript is Hindi/Urdu written in English letters. Speak it as natural, fluent Hindustani (Hindi/Urdu) with a native South Asian accent, not with an English accent.',
  english: 'Speak natural English.',
};
function geminiPrompt(text, b, plan, speed) {
  const c = plan.cast[b.who];
  const who = b.who === 'narrator' ? 'The narrator of a short mystery video' : `${c?.name || 'A character'}${c?.role ? `, a ${c.role}` : ''}${c?.gender === 'f' ? ' (a woman)' : ''}, in a short mystery video`;
  return `Read the transcript aloud as a voice actor. Say only the words of the transcript, exactly as written, nothing else.
### DIRECTOR'S NOTES
Speaker: ${who}.
Style: ${directionFor(b, plan)}. Real emotion, like a TV drama, not flat reading.
Language: ${LANG_NOTE[plan.language] || LANG_NOTE.roman}
Pacing: lively, made for a YouTube Short${speed > 1.02 ? ', a bit fast' : speed < 0.98 ? ', a bit slow' : ''}.
### TRANSCRIPT
${text}`;
}

// ---------- Gemini text-to-speech (user's own key) ----------
const TTS_FALLBACK = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];
let ttsModels = null;
const usedUp = new Set(); // models whose free daily limit is used up (this session)
let useFormB = false;
async function geminiTTSModels(key) {
  if (ttsModels) return ttsModels;
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': key } });
    if (r.ok) {
      const j = await r.json();
      const names = (j.models || []).filter(m => /tts/i.test(m.name) && !/pro/i.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', ''));
      const ver = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
      names.sort((a, b) => (ver(b) - ver(a)) || (/lite/.test(a) - /lite/.test(b)) || (/preview/.test(a) - /preview/.test(b)));
      if (names.length) return (ttsModels = names);
    }
  } catch (e) { /* use the list below */ }
  return (ttsModels = TTS_FALLBACK);
}
const sleep = (ms, signal) => new Promise((res, rej) => { const t = setTimeout(res, ms); signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('stopped')); }); });
function b64ToBytes(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
export function decodePcm(bytes, mime = '') {
  let rate = parseInt((mime.match(/rate=(\d+)/) || [])[1], 10) || 24000, off = 0, len = bytes.length;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length > 44 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF') {
    let p = 12;
    while (p + 8 <= bytes.length) {
      const id = String.fromCharCode(...bytes.slice(p, p + 4)); const sz = dv.getUint32(p + 4, true);
      if (id === 'fmt ') rate = dv.getUint32(p + 12, true);
      if (id === 'data') { off = p + 8; len = Math.min(sz, bytes.length - off); break; }
      p += 8 + sz + (sz & 1);
    }
  }
  const n = Math.floor(len / 2); const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = dv.getInt16(off + i * 2, true) / 32768;
  return { samples: out, rate };
}
function friendly(status, text) {
  if (status === 400 && /API key not valid|API_KEY_INVALID/i.test(text)) return 'Your Gemini key is not valid. Check it in Settings.';
  if (status === 401 || status === 403) return 'Gemini did not accept your key. Check it in Settings.';
  return null;
}
// returns {samples, rate}
export async function geminiSpeak(key, text, voice, prompt, { signal, onWait } = {}) {
  if (!key) throw new Error('Hindi/Urdu voices need your Gemini key. Add it in Settings (it stays only in this browser).');
  const models = await geminiTTSModels(key);
  const bodyA = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } };
  const bodyB = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice } } } };
  let lastErr = 'no voice model answered';
  let quotaHit = false;
  for (const model of models) {
    if (usedUp.has(model)) { quotaHit = true; continue; }
    let body = useFormB ? bodyB : bodyA, tries = 0;
    while (tries++ < 5) {
      if (signal?.aborted) throw new Error('stopped');
      let r;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
      } catch (e) { if (signal?.aborted) throw new Error('stopped'); lastErr = 'network problem: ' + e.message; await sleep(1500, signal); continue; }
      if (r.ok) {
        const j = await r.json();
        const part = (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data || p.inline_data?.data);
        const inl = part?.inlineData || part?.inline_data;
        if (inl) return decodePcm(b64ToBytes(inl.data), inl.mimeType || inl.mime_type || '');
        lastErr = 'Gemini sent text instead of audio'; continue; // happens now and then: ask again
      }
      const t = await r.text();
      const f = friendly(r.status, t); if (f) throw new Error(f);
      if (r.status === 400 && body === bodyA && /prebuilt|voice_name|voiceName|Unknown name|Invalid JSON/i.test(t)) { body = bodyB; useFormB = true; continue; }
      if (r.status === 429) {
        quotaHit = true;
        const daily = /PerDay|per day|daily/i.test(t);
        const delay = parseFloat((t.match(/"retryDelay"\s*:\s*"([\d.]+)s"/) || [])[1]);
        if (!daily && delay && delay <= 65) { onWait?.(Math.ceil(delay)); await sleep((delay + 1) * 1000, signal); continue; }
        usedUp.add(model); lastErr = 'free limit reached'; break; // try the next model
      }
      if (r.status >= 500) { lastErr = `Gemini error ${r.status}`; await sleep(1200, signal); continue; }
      lastErr = `Gemini error ${r.status}: ${t.slice(0, 160)}`; break; // e.g. model not found: try the next
    }
  }
  if (quotaHit) throw new Error("Today's free Gemini voice limit is used up (Google gives about 10 lines a day per model). Lines already made are saved. Try again tomorrow, turn on billing in Google AI Studio (very cheap), or pick English voices.");
  throw new Error(lastErr);
}

const cache = new Map();
function splitLong(text) {
  if (text.length < 220) return [text];
  return text.match(/[^.!?]+[.!?]*\s*/g).reduce((acc, s) => { if (acc.length && (acc[acc.length - 1] + s).length < 220) acc[acc.length - 1] += s; else acc.push(s); return acc; }, []);
}

// returns { [beatId]: {samples, duration, env} }
export async function makeVoices(plan, voiceMap, { speed = 1, onProgress, onWait, signal, geminiKey = '', store = null } = {}) {
  const beats = plan.scenes.flatMap(s => s.beats).filter(b => b.text && spokenText(b.text));
  const needKokoro = beats.some(b => !isGemini(voiceMap[b.who] || voiceMap.narrator));
  const tts = needKokoro ? await loadTTS() : null;
  const out = {};
  let i = 0;
  for (const b of beats) {
    if (signal?.aborted) throw new Error('stopped');
    const voice = voiceMap[b.who] || voiceMap.narrator || DEFAULT_NARRATOR;
    let key, make;
    if (isGemini(voice)) {
      const text = b.text.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
      const prompt = geminiPrompt(text, b, plan, speed);
      key = `g|${voice}|${prompt}`;
      make = async () => { const a = await geminiSpeak(geminiKey, text, voice.slice(2), prompt, { signal, onWait: (s) => onWait?.(s, b) }); return resample(a.samples, a.rate, RATE); };
    } else {
      const text = spokenText(b.text);
      const sp = speed * (MOOD_SPEED[b.mood] || 1);
      key = `k|${voice}|${sp}|${text}`;
      make = async () => {
        const parts = [];
        for (const piece of splitLong(text)) { const a = await tts.generate(piece, { voice, speed: sp }); parts.push(resample(a.audio, a.sampling_rate, RATE)); }
        const all = new Float32Array(parts.reduce((x, p) => x + p.length, 0)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
        return all;
      };
    }
    if (!cache.has(key)) {
      let raw = null;
      const saved = store && isGemini(voice) ? await store.get(key) : null;
      if (saved?.samples) raw = saved.samples;
      else { raw = await make(); if (store && isGemini(voice)) await store.put({ key, samples: raw, at: Date.now() }); }
      const samples = tidyVoice(raw);
      cache.set(key, { samples, duration: samples.length / RATE, env: envelope(samples) });
    }
    out[b.id] = cache.get(key);
    onProgress?.(++i / beats.length, b);
  }
  return out;
}

// quick sample so the user can hear a voice before choosing it
const previewCache = new Map();
export async function previewVoice(voice, { geminiKey = '', store = null } = {}) {
  if (isGemini(voice)) {
    const text = 'Maine kuch nahi kiya! Main to poori raat yahin tha, kasam se!';
    const b = { who: 'x', type: 'say', mood: null, tone: 'defensive and a little nervous, insisting they are innocent' };
    const prompt = geminiPrompt(text, b, { cast: {}, language: 'roman' }, 1);
    const key = `g|${voice}|${prompt}`;
    if (previewCache.has(key)) return previewCache.get(key);
    const saved = store ? await store.get(key) : null;
    let res;
    if (saved?.samples) res = { samples: saved.samples, rate: RATE };
    else { const a = await geminiSpeak(geminiKey, text, voice.slice(2), prompt); res = { samples: resample(a.samples, a.rate, RATE), rate: RATE }; if (store) await store.put({ key, samples: res.samples, at: Date.now() }); }
    previewCache.set(key, res); return res;
  }
  const tts = await loadTTS();
  const a = await tts.generate('Hello! This is how I sound in your video.', { voice });
  return { samples: a.audio, rate: a.sampling_rate };
}
