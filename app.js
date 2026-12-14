// The page: ties the script box, plan editor, preview, characters and settings together.
import { parseScript, slug, guessRole, planSummary } from './parser.js';
import { PLACE_LIST } from './keywords.js';
import { buildTimeline, FPS } from './timeline.js';
import { drawFrame, prepare } from './renderer.js';
import { drawBackground } from './places.js';
import { lookFor, drawPerson } from './people.js';
import { mixTimeline } from './audio.js';
import * as S from './storage.js';
import { ALL_VOICES, assignVoices, makeVoices, loadTTS, previewVoice, DEFAULT_NARRATOR, voiceGroups, isGemini } from './voice.js';

const $ = (id) => document.getElementById(id);
const state = { plan: null, tl: null, chars: [], bgs: [], assets: { characters: {}, backgrounds: {} }, voiceMap: {}, playing: false, t: 0, abort: null, preAi: null, outUrl: null };
let settings = S.getSettings();

// ---------- tabs ----------
document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + b.dataset.page));
  window.scrollTo(0, 0);
});

function msg(el, text, kind = '') { el.textContent = text; el.className = 'msg ' + kind; }
function voiceOptions(sel, value) {
  sel.innerHTML = voiceGroups().map(([label, list]) => `<optgroup label="${label}">${list.map(([id, n]) => `<option value="${id}">${n}</option>`).join('')}</optgroup>`).join('');
  if (value) sel.value = value;
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Gemini voice lines are saved in this browser so they never use the free limit twice
const voiceStore = { get: S.getVoiceLine, put: S.putVoiceLine };

// ---------- audio playback for "Listen" buttons ----------
let actx = null;
async function playSamples(samples, rate) {
  actx = actx || new AudioContext();
  const buf = actx.createBuffer(1, samples.length, rate); buf.copyToChannel(samples, 0);
  const src = actx.createBufferSource(); src.buffer = buf; src.connect(actx.destination); src.start();
}
async function listen(btn, voice) {
  const old = btn.textContent; btn.disabled = true; btn.textContent = '⏳ loading voice…';
  if (isGemini(voice) && !settings.geminiKey) { alert('This Hindi/Urdu voice needs your Gemini key. Add it in Settings first (it stays only in this browser).'); btn.disabled = false; btn.textContent = old; return; }
  try { const a = await previewVoice(voice, { geminiKey: settings.geminiKey, store: voiceStore }); await playSamples(a.samples, a.rate); }
  catch (e) { alert('Could not load the voice: ' + e.message); }
  btn.disabled = false; btn.textContent = old;
}

// ---------- characters & backgrounds ----------
async function loadLibrary() {
  state.chars = await S.listCharacters().catch(() => []);
  state.bgs = await S.listBackgrounds().catch(() => []);
  state.assets.characters = {};
  for (const c of state.chars) {
    const entry = { img: c.img ? await S.blobToImage(c.img) : null, moods: {} };
    for (const [m, blob] of Object.entries(c.moods || {})) if (blob) entry.moods[m] = await S.blobToImage(blob);
    state.assets.characters[c.key] = entry;
  }
  state.assets.backgrounds = {};
  for (const b of state.bgs) state.assets.backgrounds[b.name.toLowerCase()] = await S.blobToImage(b.img);
  renderCharGrid(); renderBgGrid();
}

function renderCharGrid() {
  const g = $('charGrid');
  if (!state.chars.length) { g.innerHTML = '<p class="hint">No saved characters yet. Without a picture, each character is drawn as a cartoon automatically.</p>'; return; }
  g.innerHTML = '';
  for (const c of state.chars) {
    const d = document.createElement('div'); d.className = 'ch';
    const img = state.assets.characters[c.key]?.img;
    d.innerHTML = `${img ? `<img src="${img.src}" alt="">` : '<canvas width="300" height="400"></canvas>'}<div class="nm">${esc(c.name)}</div><div class="sub">${ALL_VOICES.find(v => v[0] === c.voice)?.[1] || ''} · ${Object.keys(c.moods || {}).length} faces</div><div class="row"><button class="small ghost">Edit</button><button class="small danger">Delete</button></div>`;
    if (!img) { const cv = d.querySelector('canvas'); const cx = cv.getContext('2d'); drawPerson(cx, lookFor({ name: c.name, role: guessRole(c.name + ' ' + (c.desc || '')), gender: c.gender }), 150, 392, 0.4, { t: 0 }); }
    const [eb, db] = d.querySelectorAll('button');
    eb.onclick = () => editChar(c);
    db.onclick = async () => { if (confirm(`Delete ${c.name}?`)) { await S.deleteCharacter(c.key); await loadLibrary(); } };
    g.appendChild(d);
  }
}
function renderBgGrid() {
  const g = $('bgGrid'); g.innerHTML = '';
  for (const b of state.bgs) {
    const d = document.createElement('div'); d.className = 'ch';
    d.innerHTML = `<img src="${state.assets.backgrounds[b.name.toLowerCase()].src}" alt=""><div class="nm">${esc(b.name)}</div><div class="sub">SCENE: image: ${esc(b.name)}</div><div class="row"><button class="small danger">Delete</button></div>`;
    d.querySelector('button').onclick = async () => { await S.deleteBackground(b.name); await loadLibrary(); };
    g.appendChild(d);
  }
}
const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let editing = null;
function editChar(c) {
  editing = c; $('charFormTitle').textContent = `Edit ${c.name}`; $('cName').value = c.name; $('cDesc').value = c.desc || '';
  $('cGender').value = c.gender || 'm'; $('cVoice').value = c.voice || DEFAULT_NARRATOR; $('cCancel').hidden = false;
  $('cName').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function resetCharForm() {
  editing = null; $('charFormTitle').textContent = 'Add a character';
  ['cName', 'cDesc', 'cImg'].forEach(id => $(id).value = ''); document.querySelectorAll('.moods input').forEach(i => i.value = '');
  $('cCancel').hidden = true;
}
$('cCancel').onclick = resetCharForm;
$('cListen').onclick = () => listen($('cListen'), $('cVoice').value);
$('cGender').onchange = () => { if (!editing) $('cVoice').value = $('cGender').value === 'f' ? 'af_heart' : 'am_adam'; };
$('cSave').onclick = async () => {
  const name = $('cName').value.trim();
  if (!name) return msg($('cMsg'), 'Please write a name.', 'err');
  const key = slug(name);
  const img = $('cImg').files[0] || (editing && editing.key === key ? editing.img : null) || null;
  const moods = { ...((editing && editing.key === key && editing.moods) || {}) };
  document.querySelectorAll('.moods input').forEach(i => { if (i.files[0]) moods[i.dataset.mood] = i.files[0]; });
  if (editing && editing.key !== key) await S.deleteCharacter(editing.key);
  await S.saveCharacter({ key, name, desc: $('cDesc').value.trim(), gender: $('cGender').value, voice: $('cVoice').value, img, moods });
  msg($('cMsg'), `Saved ${name}. Write "${name}: ..." in your script.`, 'ok');
  resetCharForm(); await loadLibrary(); if (state.plan) replan(false);
};
$('bSave').onclick = async () => {
  const name = $('bName').value.trim().toLowerCase().replace(/\s+/g, '-'); const f = $('bImg').files[0];
  if (!name || !f) return alert('Give the background a name and choose a picture.');
  await S.saveBackground({ name, img: f }); $('bName').value = ''; $('bImg').value = ''; await loadLibrary();
};

// ---------- settings ----------
function loadSettingsUI() {
  $('gKey').value = settings.geminiKey; $('aKey').value = settings.claudeKey; $('aModel').value = settings.claudeModel;
  voiceOptions($('nVoice'), settings.narratorVoice); voiceOptions($('cVoice'), 'am_adam');
  $('music').value = settings.music; $('sfxLevel').value = settings.sfxLevel || 'normal'; $('lang').value = settings.language || 'auto'; $('speed').value = String(settings.speed); $('voiceOn').checked = settings.voiceOn;
  $('gemState').textContent = settings.geminiKey ? '(key saved)' : '(add key in Settings)';
  $('claudeState').textContent = settings.claudeKey ? '(key saved)' : '(add key in Settings)';
  const p = document.querySelector(`input[name=planner][value=${settings.provider}]`); if (p) p.checked = true;
}
$('saveKeys').onclick = () => { settings = S.setSettings({ geminiKey: $('gKey').value.trim(), claudeKey: $('aKey').value.trim(), claudeModel: $('aModel').value }); loadSettingsUI(); if (state.plan) replan(false); msg($('kMsg'), 'Saved in this browser only.', 'ok'); };
$('delKeys').onclick = () => { settings = S.setSettings({ geminiKey: '', claudeKey: '' }); loadSettingsUI(); msg($('kMsg'), 'Keys deleted from this browser.', 'ok'); };
$('gTest').onclick = async () => {
  const k = $('gKey').value.trim(); if (!k) return msg($('kMsg'), 'Paste a Gemini key first.', 'err');
  msg($('kMsg'), 'Checking…');
  try { const { pickGeminiModel } = await import('./ai.js'); const m = await pickGeminiModel(k); msg($('kMsg'), `Key works. Model: ${m}. Press Save.`, 'ok'); }
  catch (e) { msg($('kMsg'), e.message, 'err'); }
};
$('nVoice').onchange = () => { settings = S.setSettings({ narratorVoice: $('nVoice').value }); if (state.plan) replan(false); };
$('nListen').onclick = () => listen($('nListen'), $('nVoice').value);
$('lang').onchange = () => { settings = S.setSettings({ language: $('lang').value }); if (state.plan) replan(false); };
$('sfxLevel').onchange = () => { settings = S.setSettings({ sfxLevel: $('sfxLevel').value }); };
$('music').onchange = () => { settings = S.setSettings({ music: $('music').value }); if (state.plan) { state.plan.music = $('music').value; } };
$('speed').onchange = () => settings = S.setSettings({ speed: parseFloat($('speed').value) });
$('voiceOn').onchange = () => settings = S.setSettings({ voiceOn: $('voiceOn').checked });
document.querySelectorAll('input[name=planner]').forEach(r => r.onchange = () => settings = S.setSettings({ provider: r.value }));

// ---------- script box ----------
const scriptBox = $('script');
scriptBox.value = settings.script || '';
let saveT = null;
scriptBox.oninput = () => { clearTimeout(saveT); saveT = setTimeout(() => S.setSettings({ script: scriptBox.value }), 400); };
async function loadExample(n) {
  const r = await fetch(n === 3 ? 'examples/chor-kaun-hindi.txt' : `examples/chor-kaun-part${n}.txt`); scriptBox.value = await r.text(); scriptBox.oninput(); state.preAi = null; $('undoAi').hidden = true;
}
$('ex1').onclick = () => loadExample(1);
$('ex2').onclick = () => loadExample(2);
$('ex3').onclick = () => loadExample(3);
$('clear').onclick = () => { if (!scriptBox.value || confirm('Clear the script?')) { scriptBox.value = ''; scriptBox.oninput(); } };
$('undoAi').onclick = () => { if (state.preAi != null) { scriptBox.value = state.preAi; scriptBox.oninput(); state.preAi = null; $('undoAi').hidden = true; } };

// ---------- planning ----------
$('planBtn').onclick = async () => {
  const text = scriptBox.value.trim();
  if (!text) return msg($('planMsg'), 'Write or paste a script first (or press an Example button).', 'err');
  const provider = document.querySelector('input[name=planner]:checked').value;
  const btn = $('planBtn'); btn.disabled = true;
  try {
    if (provider !== 'free') {
      const key = provider === 'gemini' ? settings.geminiKey : settings.claudeKey;
      if (!key) throw new Error(`Add your ${provider === 'gemini' ? 'Gemini' : 'Claude'} key in Settings first, or choose "Free".`);
      msg($('planMsg'), `✨ ${provider === 'gemini' ? 'Gemini' : 'Claude'} is planning your scenes…`);
      const ai = await import('./ai.js');
      const names = state.chars.map(c => c.name);
      const res = provider === 'gemini' ? await ai.planWithGemini(key, text, $('theme').value, names) : await ai.planWithClaude(key, text, $('theme').value, names, settings.claudeModel);
      state.preAi = text; $('undoAi').hidden = false;
      scriptBox.value = res.script; scriptBox.oninput();
      msg($('planMsg'), `Done with ${res.model}. The script box now has the planned script; you can edit it and press Plan again.`, 'ok');
    }
    replan(true);
    if (provider === 'free') msg($('planMsg'), `Planned ${state.plan.scenes.length} scenes, about ${fmt(state.tl.duration)} long.`, 'ok');
  } catch (e) {
    msg($('planMsg'), e.message || String(e), 'err');
  }
  btn.disabled = false;
};

function replan(scroll) {
  const plan = parseScript(scriptBox.value);
  // merge saved characters (picture, gender, voice)
  for (const [k, c] of Object.entries(plan.cast)) {
    const saved = state.chars.find(x => x.key === k);
    if (saved) { c.gender = saved.gender || c.gender; if (!c.desc) c.desc = saved.desc || ''; if (saved.desc) c.role = guessRole(c.name + ' ' + saved.desc) || c.role; }
  }
  for (const s of plan.scenes) if (s.bgImage) s.bgImage = s.bgImage.toLowerCase().replace(/\s+/g, '-');
  if (!plan.music) plan.music = $('music').value; else $('music').value = plan.music;
  if (settings.language && settings.language !== 'auto') plan.language = settings.language;
  state.plan = plan;
  const hindi = plan.language !== 'english', hasKey = !!settings.geminiKey;
  state.voiceMap = assignVoices(plan, Object.fromEntries(state.chars.map(c => [c.key, c])), settings.narratorVoice, { useGemini: hindi && hasKey, hasKey });
  const LN = { hindi: 'Hindi', urdu: 'Urdu', roman: 'Hindi/Urdu (Roman)', english: 'English' };
  msg($('langMsg'), hindi && !hasKey
    ? `Your lines look like ${LN[plan.language]}. For real Hindi/Urdu voices with feeling, add your Gemini key in Settings. Without it the English voices will read them with an English accent.`
    : hindi ? `Language: ${LN[plan.language]}. Using Gemini voices with feeling (your key). Google's free limit is about 10 lines a day per model; finished lines are saved.` : '', hindi && !hasKey ? 'err' : 'ok');
  rebuild();
  renderPlan();
  $('planCard').hidden = false; $('makeBtn').disabled = false; $('playBtn').disabled = false; $('scrub').disabled = false; $('phEmpty').hidden = true;
  $('result').hidden = true;
  if (scroll && window.innerWidth < 900) $('planCard').scrollIntoView({ behavior: 'smooth' });
}

function rebuild(voices = {}) {
  state.tl = prepare(buildTimeline(state.plan, voices));
  state.t = Math.min(state.t, state.tl.duration);
  drawPreview();
  const warn = state.tl.tooLong ? ' ⚠ Longer than 3 minutes: YouTube may not treat it as a Short.' : '';
  $('timeLbl').textContent = `${fmt(state.t)} / ${fmt(state.tl.duration)}`;
  if (warn) msg($('makeMsg'), warn, 'err'); else msg($('makeMsg'), '');
}

const PLACE_LABEL = (p) => p[0].toUpperCase() + p.slice(1);
function renderPlan() {
  const plan = state.plan, list = $('sceneList'); list.innerHTML = '';
  const bgNames = state.bgs.map(b => b.name);
  plan.scenes.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'scene';
    const lines = s.beats.map(b => b.text ? (b.who !== 'narrator' ? `${plan.cast[b.who]?.name}: ` : '') + b.text.replace(/\*/g, '') : b.type.toUpperCase()).join(' · ');
    d.innerHTML = `<div><div class="num">${i + 1}</div><canvas width="270" height="480"></canvas></div><div><div class="ctl">
      <select class="pl">${PLACE_LIST.map(p => `<option value="${p}">${PLACE_LABEL(p)}</option>`).join('')}${bgNames.map(n => `<option value="img:${n}">📷 ${esc(n)}</option>`).join('')}</select>
      <select class="tm"><option value="day">Day</option><option value="evening">Evening</option><option value="night">Night</option></select>
      <select class="wt"><option value="">Clear</option><option value="rain">Rain</option><option value="snow">Snow</option></select>
      <select class="tn"><option value="">No tint</option>${['red', 'blue', 'purple', 'green', 'orange', 'pink', 'gold', 'dark'].map(t => `<option value="${t}">${t} tint</option>`).join('')}</select>
      </div><div class="lines" title="${esc(lines)}">${esc(lines)}</div></div>`;
    const pl = d.querySelector('.pl'), tm = d.querySelector('.tm'), wt = d.querySelector('.wt'), tn = d.querySelector('.tn');
    pl.value = s.bgImage && bgNames.includes(s.bgImage) ? 'img:' + s.bgImage : s.place; tm.value = s.time || 'day'; wt.value = s.weather || ''; tn.value = s.tint || '';
    const thumb = d.querySelector('canvas'); const tc = thumb.getContext('2d');
    const drawThumb = () => { tc.save(); tc.scale(0.25, 0.25); drawBackground(tc, s, 0, s.bgImage ? state.assets.backgrounds[s.bgImage] : null); tc.restore(); };
    drawThumb();
    const upd = () => {
      if (pl.value.startsWith('img:')) s.bgImage = pl.value.slice(4); else { s.bgImage = null; s.place = pl.value; }
      s.time = tm.value; s.weather = wt.value || null; s.tint = tn.value || null; drawThumb(); rebuild();
      state.t = state.tl.scenes[i].start + 0.5; drawPreview();
    };
    [pl, tm, wt, tn].forEach(e => e.onchange = upd);
    d.onclick = (e) => { if (e.target.tagName !== 'SELECT' && e.target.tagName !== 'OPTION') { state.t = state.tl.scenes[i].start + 0.5; drawPreview(); } };
    list.appendChild(d);
  });
  // cast + voices
  const cl = $('castList'); cl.innerHTML = '';
  const rows = [['narrator', 'Narrator', null], ...Object.values(plan.cast).map(c => [c.key, c.name, c])];
  for (const [k, name, c] of rows) {
    const d = document.createElement('div'); d.className = 'castrow';
    const saved = state.chars.find(x => x.key === k);
    const letter = plan.suspects.indexOf(k);
    d.innerHTML = `<b>${letter >= 0 ? String.fromCharCode(65 + letter) + ' · ' : ''}${esc(name)}</b><span class="tag">${k === 'narrator' ? 'voice over' : saved?.img ? '📷 your picture' : `cartoon ${c.role || (c.gender === 'f' ? 'woman' : 'man')}`}</span><select></select><button class="small ghost">▶</button>`;
    const sel = d.querySelector('select'); voiceOptions(sel, state.voiceMap[k]);
    sel.onchange = () => { state.voiceMap[k] = sel.value; if (k === 'narrator') { settings = S.setSettings({ narratorVoice: sel.value }); } };
    d.querySelector('button').onclick = (e) => listen(e.target, sel.value);
    cl.appendChild(d);
  }
}

// ---------- preview ----------
const pv = $('preview'), pctx = pv.getContext('2d');
function drawPreview() {
  if (!state.tl) return;
  drawFrame(pctx, state.tl, state.t, state.assets);
  $('scrub').value = Math.round(state.t / state.tl.duration * 1000);
  $('timeLbl').textContent = `${fmt(state.t)} / ${fmt(state.tl.duration)}`;
}
let last = 0;
function loop(ts) {
  if (!state.playing) return;
  const dt = last ? (ts - last) / 1000 : 0; last = ts;
  state.t += dt;
  if (state.t >= state.tl.duration) { state.t = state.tl.duration; stopPlay(); }
  drawPreview();
  requestAnimationFrame(loop);
}
function stopPlay() { state.playing = false; $('playBtn').textContent = '▶ Play preview'; }
$('playBtn').onclick = () => {
  if (state.playing) return stopPlay();
  if (state.t >= state.tl.duration - 0.05) state.t = 0;
  state.playing = true; last = 0; $('playBtn').textContent = '⏸ Pause'; requestAnimationFrame(loop);
};
$('scrub').oninput = () => { state.t = $('scrub').value / 1000 * state.tl.duration; drawPreview(); };

// ---------- make the MP4 ----------
$('stopBtn').onclick = () => state.abort?.abort();
$('makeBtn').onclick = async () => {
  stopPlay();
  const { exportMp4, exportSupported } = await import('./exporter.js');
  if (!exportSupported()) return msg($('makeMsg'), 'This browser cannot make MP4 files. Please open the site in Chrome or Edge on a computer.', 'err');
  const ab = new AbortController(); state.abort = ab;
  $('makeBtn').disabled = true; $('progress').hidden = false; $('result').hidden = true; msg($('makeMsg'), '');
  const P = (text, frac) => { $('pText').textContent = text; $('pBar').style.width = `${Math.round(frac * 100)}%`; };
  const t0 = performance.now();
  try {
    let voices = {};
    if ($('voiceOn').checked) {
      const usedVoices = Object.values(state.voiceMap);
      if (usedVoices.some(isGemini) && !settings.geminiKey) throw new Error('Some voices are Hindi/Urdu Gemini voices. Add your Gemini key in Settings, or pick English voices.');
      if (usedVoices.some(v => !isGemini(v))) {
        P('Loading the free voice model (only slow the first time, ~90 MB)…', 0.02);
        await loadTTS((f) => P(`Downloading voice model… ${Math.round(f * 100)}%`, 0.02 + f * 0.18));
      }
      voices = await makeVoices(state.plan, state.voiceMap, {
        speed: parseFloat($('speed').value), signal: ab.signal, geminiKey: settings.geminiKey, store: voiceStore,
        onWait: (sec) => P(`Gemini free limit: waiting ${sec} s, then continuing…`, 0.2),
        onProgress: (f) => P(`Making voices… ${Math.round(f * 100)}%`, 0.2 + f * 0.3),
      });
    }
    state.plan.music = $('music').value;
    rebuild(voices);
    const assets = { ...state.assets, voices };
    P('Mixing music and sounds…', 0.5);
    await new Promise(r => setTimeout(r, 30));
    const mix = mixTimeline(state.tl, voices, { music: $('music').value, sfxLevel: $('sfxLevel').value });
    const blob = await exportMp4(state.tl, assets, mix, { signal: ab.signal, onProgress: (f) => P(`Building the video… ${Math.round(f * 100)}%`, 0.52 + f * 0.48) });
    if (state.outUrl) URL.revokeObjectURL(state.outUrl);
    state.outUrl = URL.createObjectURL(blob);
    $('outVideo').src = state.outUrl; $('dlBtn').href = state.outUrl;
    $('dlBtn').download = `${slug(state.plan.title || 'short') || 'short'}${state.plan.part > 1 ? '-part' + state.plan.part : ''}.mp4`;
    $('resInfo').textContent = `${fmt(state.tl.duration)} long · 1080×1920 · ${(blob.size / 1e6).toFixed(1)} MB · made in ${Math.round((performance.now() - t0) / 1000)} s`;
    $('result').hidden = false; $('progress').hidden = true;
    state.assets.voices = voices;
  } catch (e) {
    $('progress').hidden = true;
    msg($('makeMsg'), e.message === 'stopped' ? 'Stopped.' : `Something went wrong: ${e.message || e}. Try again, or turn "Voices on" off to test without voices.`, 'err');
    console.error(e);
  }
  $('makeBtn').disabled = false; state.abort = null;
};

// ---------- start ----------
(async () => {
  loadSettingsUI();
  try { await Promise.all([document.fonts.load('80px "Luckiest Guy"'), document.fonts.load('600 40px Poppins'), document.fonts.load('700 40px Poppins')]); } catch (e) { /* fonts fall back */ }
  await loadLibrary();
  if (!scriptBox.value) await loadExample(1);
})();
