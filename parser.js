// Turns a script (plain text) into a "plan": scenes, beats, cast.
// Works fully offline. The AI planner only rewrites the script into this same format.
import { PLACES, ROLE_HOME, TIME_WORDS, WEATHER_WORDS, MOODS, PROPS, ROLES, FEMALE_HINTS, findKey, findAllKeys } from './keywords.js';

const COMMANDS = new Set(['TITLE', 'CASE', 'PART', 'SUSPECTS', 'CHARACTER', 'CAST', 'SCENE', 'HOOK', 'STAMP', 'QUESTION',
  'TIMER', 'COUNTDOWN', 'CTA', 'WINNER', 'CLUE', 'REVEAL', 'NEXT', 'PAUSE', 'SHOW', 'NARRATOR', 'MUSIC', 'VOICE', 'BACKGROUND', 'ENDCARD', 'LANGUAGE', 'LANG']);

export const MOOD_ALIASES = Object.fromEntries(Object.entries(MOODS).flatMap(([k, ws]) => ws.map(w => [w, k])));

// Language of the spoken lines: english, hindi, urdu, or roman (Hindi/Urdu written in English letters).
export function normLanguage(v) {
  const t = String(v || '').toLowerCase();
  if (/roman|hinglish/.test(t)) return 'roman';
  if (/urdu/.test(t)) return 'urdu';
  if (/hindi|hindustani/.test(t)) return 'hindi';
  if (/eng/.test(t)) return 'english';
  return null;
}
const ROMAN_WORDS = new Set('hai hain tha thi the nahi nahin nhi kya kyun kaun kahan kab main mein mera meri mere tum tera teri aap apna apni ko ki ka ke se par bhi tha raha rahi gaya gayi kiya kar karo hum woh wo yeh ye bhai yaar haan accha acha abhi phir lekin aur sab kuch koi chor'.split(' '));
export function detectLanguage(text) {
  const t = String(text || '');
  if (/[\u0900-\u097F]/.test(t)) return 'hindi';
  if (/[\u0600-\u06FF]/.test(t)) return 'urdu';
  const words = t.toLowerCase().match(/[a-z']+/g) || [];
  if (!words.length) return 'english';
  const hits = words.filter(w => ROMAN_WORDS.has(w)).length;
  return hits / words.length > 0.12 ? 'roman' : 'english';
}

export function slug(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

export function parseSceneSpec(text) {
  // "kitchen, night, rain, candle, pots" or free words like "old haveli at night in the rain"
  const lower = text.toLowerCase();
  const spec = { raw: text, place: findKey(PLACES, lower), time: findKey(TIME_WORDS, lower), weather: findKey(WEATHER_WORDS, lower), props: [], tint: null, bgImage: null };
  const tintM = lower.match(/\b(red|blue|purple|green|orange|pink|gold|yellow|teal|dark)\s*(tint|light|glow|color|colour|rang)?\b/);
  if (tintM && (tintM[2] || /tint/.test(lower))) spec.tint = tintM[1];
  const imgM = text.match(/\bimage\s*[:=]\s*([\w .\-]+)/i);
  if (imgM) spec.bgImage = imgM[1].trim();
  const propsM = lower.match(/props?\s*[:=]\s*([^|]+)/);
  spec.props = findAllKeys(PROPS, propsM ? propsM[1] : lower).filter(p => p !== 'question');
  if (/\bspotlight\b/.test(lower)) spec.spotlight = true;
  return spec;
}

export function guessRole(text) {
  return findKey(ROLES, text || '') || null;
}

export function guessGender(name, role, desc) {
  const t = ` ${(name + ' ' + (role || '') + ' ' + (desc || '')).toLowerCase()} `;
  if (FEMALE_HINTS.some(w => t.includes(' ' + w + ' ') || t.includes(' ' + w + ','))) return 'f';
  if (role && FEMALE_HINTS.includes(role)) return 'f';
  // common female name endings / names (very rough)
  if (/\b(ayesha|fatima|sara|sana|zara|hina|maria|amna|maryam|nadia|saima|rabia|aisha|emma|lily|sophia|olivia|anna|mrs|miss|bibi|begum)\b/.test(t)) return 'f';
  return 'm';
}

function cleanQuote(s) {
  s = s.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith('“') && s.endsWith('”'))) s = s.slice(1, -1).trim();
  return s;
}

export function parseScript(script) {
  const plan = { title: '', caseNo: '', part: 1, suspects: [], cast: {}, scenes: [], warnings: [], autoScenes: true };
  const lines = String(script || '').replace(/\r/g, '').split('\n');
  let scene = null;
  let beatId = 0;

  const ensureCast = (name, extra = {}) => {
    const key = slug(name);
    if (!key) return null;
    if (!plan.cast[key]) {
      const role = extra.role || guessRole(name + ' ' + (extra.desc || ''));
      plan.cast[key] = { key, name: name.trim(), role, desc: extra.desc || '', gender: guessGender(name, role, extra.desc), voice: extra.voice || null };
    } else {
      Object.assign(plan.cast[key], Object.fromEntries(Object.entries(extra).filter(([, v]) => v)));
      if (extra.desc || extra.role) {
        const c = plan.cast[key];
        c.role = extra.role || guessRole(c.name + ' ' + c.desc) || c.role;
        c.gender = guessGender(c.name, c.role, c.desc);
      }
    }
    return key;
  };

  const newScene = (spec, explicit) => {
    scene = { id: plan.scenes.length, ...spec, explicit, present: [], beats: [], stamp: null, clues: [] };
    plan.scenes.push(scene);
    return scene;
  };
  const curScene = () => scene || newScene(parseSceneSpec(''), false);
  const addBeat = (b) => { const s = curScene(); b.id = 'b' + (beatId++); b.scene = s.id; s.beats.push(b); return b; };

  for (let raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    // [hook] style or "CMD: value"
    const m = line.match(/^([A-Za-z][A-Za-z ._'-]{0,40}?)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/);
    if (!m) {
      // plain line: narrator, with auto-scene detection
      autoSceneFor(line, null);
      addBeat({ type: 'say', who: 'narrator', text: cleanQuote(line), mood: null });
      continue;
    }
    const head = m[1].trim(); const paren = (m[2] || '').trim(); const value = m[3].trim();
    const CMD = head.toUpperCase();
    if (COMMANDS.has(CMD)) {
      switch (CMD) {
        case 'TITLE': plan.title = value; break;
        case 'CASE': plan.caseNo = value.replace(/^#/, ''); break;
        case 'PART': plan.part = parseInt(value, 10) || 1; break;
        case 'SUSPECTS': plan.suspects = value.split(/[,|]/).map(s => s.trim()).filter(Boolean).map(n => ensureCast(n)); break;
        case 'CHARACTER': case 'CAST': {
          // CHARACTER: Name = description | voice
          const [nm, rest = ''] = value.split('=');
          const [desc, voice] = rest.split('|').map(s => (s || '').trim());
          ensureCast(nm.trim(), { desc, role: guessRole(desc) || guessRole(nm), voice: voice || null });
          break;
        }
        case 'SCENE': case 'BACKGROUND': {
          plan.autoScenes = false;
          const spec = parseSceneSpec(value);
          const s = newScene(spec, true);
          // characters named in the scene line are "present"
          for (const c of Object.values(plan.cast)) if (value.toLowerCase().includes(c.name.toLowerCase())) s.present.push(c.key);
          break;
        }
        case 'HOOK': addBeat({ type: 'hook', who: 'narrator', text: value }); break;
        case 'STAMP': curScene().stamp = value || 'STOLEN!'; break;
        case 'SHOW': curScene().props.push(...findAllKeys(PROPS, value)); break;
        case 'QUESTION': addBeat({ type: 'question', who: 'narrator', text: value }); break;
        case 'TIMER': case 'COUNTDOWN': addBeat({ type: 'timer', seconds: Math.min(15, Math.max(1, parseInt(value, 10) || 5)), text: 'Pause the video if you need more time!' }); break;
        case 'CTA': case 'ENDCARD': {
          const [q, sub] = value.split('|').map(s => s.trim());
          addBeat({ type: 'cta', who: 'narrator', text: q || 'Who did it?', sub: sub || (plan.part === 1 ? 'Answer in Part 2' : 'Follow for more') });
          break;
        }
        case 'WINNER': {
          const [name, handle, comment] = value.split('|').map(s => (s || '').trim());
          addBeat({ type: 'winner', who: 'narrator', name: name || 'Your Name', handle: handle || '', comment: comment || '', text: `First to solve it: ${name}!` });
          break;
        }
        case 'CLUE': {
          const cross = /\b(no|not|nahi|off|x|band)\b/i.test(value) || value.includes('✗');
          const clue = { text: value.replace(/\s*\[x\]\s*/i, ''), cross: cross || /\[x\]/i.test(value), prop: findKey(PROPS, value) || 'question' };
          curScene().clues.push(clue);
          break;
        }
        case 'REVEAL': {
          const [who, text] = value.split('|').map(s => (s || '').trim());
          const key = ensureCast(who);
          addBeat({ type: 'reveal', who: 'narrator', target: key, text: text || '' });
          break;
        }
        case 'NEXT': {
          const [label, title, propWord] = value.split('|').map(s => (s || '').trim());
          addBeat({ type: 'next', who: 'narrator', label: label || 'Next case', title: title || '', prop: findKey(PROPS, propWord || title || '') || 'question', text: '' });
          break;
        }
        case 'PAUSE': addBeat({ type: 'pause', seconds: Math.min(5, parseFloat(value) || 1) }); break;
        case 'NARRATOR': { autoSceneFor(value, null); const nm = paren ? (MOOD_ALIASES[paren.toLowerCase()] || findKey(MOODS, paren) || null) : null; addBeat({ type: 'say', who: 'narrator', text: cleanQuote(value), mood: nm, tone: paren && !nm ? paren : null }); break; }
        case 'LANGUAGE': case 'LANG': plan.language = normLanguage(value); break;
        case 'MUSIC': plan.music = value.toLowerCase(); break;
        case 'VOICE': { const [w, v] = value.split('=').map(s => s.trim()); if (w && v) { if (w.toLowerCase() === 'narrator') plan.narratorVoice = v; else ensureCast(w, { voice: v }); } break; }
      }
      continue;
    }
    // Character line: "Name (mood): text"
    const key = ensureCast(head);
    const mood = paren ? (MOOD_ALIASES[paren.toLowerCase()] || findKey(MOODS, paren) || null) : null;
    const text = cleanQuote(value);
    autoSceneFor(text, key);
    const s = curScene();
    if (!s.present.includes(key)) s.present.push(key);
    addBeat({ type: 'say', who: key, text, mood, tone: paren && !MOOD_ALIASES[paren.toLowerCase()] ? paren : null });
  }

  // after-the-fact: fix the next/teaser and post-process
  if (!plan.scenes.length) newScene(parseSceneSpec(''), false);
  for (const s of plan.scenes) {
    if (s.beats.some(b => b.type === 'question' || b.type === 'cta' || b.type === 'timer') && !s.place) s.place = null;
  }
  // Suspect letters
  plan.suspects = plan.suspects.filter(Boolean);
  return finalizePlan(plan);

  // ---- auto scene helper ----
  function autoSceneFor(text, speakerKey) {
    if (!plan.autoScenes) return;
    const spec = parseSceneSpec(text);
    let place = spec.place;
    if (!place && speakerKey) {
      const c = plan.cast[speakerKey];
      place = (c && ROLE_HOME[c.role]) || null;
    }
    const cur = scene;
    if (!cur) { newScene({ ...spec, place }, false); return; }
    // switch scene when the place changes, or when a different solo speaker takes over in their own place
    const speakerChanged = speakerKey && cur.present.length && !cur.present.includes(speakerKey);
    if ((place && place !== cur.place) || speakerChanged) {
      newScene({ ...spec, place: place || cur.place, time: spec.time || cur.time, weather: spec.weather || (place ? null : cur.weather) }, false);
    } else {
      if (spec.time && !cur.time) cur.time = spec.time;
      if (spec.weather && !cur.weather) cur.weather = spec.weather;
      for (const p of spec.props) if (!cur.props.includes(p)) cur.props.push(p);
    }
  }
}

// Fill gaps: place defaults, night continuity, special-scene places, suspects order.
export function finalizePlan(plan) {
  let lastTime = null, lastWeather = null;
  plan.scenes = plan.scenes.filter(s => s.beats.length || s.stamp || s.clues.length);
  plan.scenes.forEach((s, i) => {
    s.id = i;
    s.beats.forEach(b => b.scene = i);
    const special = s.beats.find(b => ['question', 'timer', 'cta', 'winner', 'next', 'hook'].includes(b.type));
    if (!s.place) {
      if (special && special.type === 'next') s.place = 'mystery';
      else if (special && special.type === 'hook') s.place = 'mansion';
      else if (special) s.place = plan.scenes[i - 1]?.place || 'hall';
      else s.place = plan.scenes[i - 1]?.place || 'hall';
    }
    if (!s.time) s.time = lastTime || (['mansion', 'garden', 'museum', 'hall'].includes(s.place) && plan.caseNo ? 'night' : 'day');
    if (s.weather === undefined || s.weather === null) s.weather = s.explicit ? null : (['mansion', 'garden', 'street'].includes(s.place) ? lastWeather : null);
    lastTime = s.time; if (s.weather) lastWeather = s.weather;
  });
  // speakers that are suspects but never listed
  if (!plan.suspects.length) {
    const q = plan.scenes.some(s => s.beats.some(b => b.type === 'question' || b.type === 'cta'));
    if (q) plan.suspects = Object.keys(plan.cast).filter(k => plan.cast[k].role !== 'detective' && plan.cast[k].role !== 'narrator').slice(0, 4);
  }
  if (!plan.language) plan.language = detectLanguage(plan.scenes.flatMap(s => s.beats.map(b => b.text || '')).join(' '));
  for (const s of plan.scenes) s.beats.forEach(b => {
    if (b.type === 'next' && plan.caseNo && b.label === 'Next case') b.label = `Case #${(parseInt(plan.caseNo, 10) || 1) + 1}`;
  });
  return plan;
}

export function planSummary(plan) {
  return plan.scenes.map((s, i) => {
    const bits = [s.place, s.time, s.weather, s.tint ? s.tint + ' tint' : null, s.props.length ? s.props.join('/') : null].filter(Boolean);
    return `Scene ${i + 1}: ${bits.join(', ')} · ${s.beats.length} line${s.beats.length === 1 ? '' : 's'}`;
  });
}
