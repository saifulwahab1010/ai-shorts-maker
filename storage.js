// Everything is kept in THIS browser only (IndexedDB + localStorage). Nothing goes to GitHub or any server.
const DB = 'ai-shorts-maker', VER = 2;
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('characters')) d.createObjectStore('characters', { keyPath: 'key' }); if (!d.objectStoreNames.contains('backgrounds')) d.createObjectStore('backgrounds', { keyPath: 'name' }); if (!d.objectStoreNames.contains('voices')) d.createObjectStore('voices', { keyPath: 'key' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); });
}
export const listCharacters = () => tx('characters', 'readonly', s => s.getAll());
export const saveCharacter = (c) => tx('characters', 'readwrite', s => s.put(c));
export const deleteCharacter = (key) => tx('characters', 'readwrite', s => s.delete(key));
export const listBackgrounds = () => tx('backgrounds', 'readonly', s => s.getAll());
export const saveBackground = (b) => tx('backgrounds', 'readwrite', s => s.put(b));
export const deleteBackground = (name) => tx('backgrounds', 'readwrite', s => s.delete(name));

// Finished voice lines are kept, so making the same video again doesn't use your Gemini free limit again.
export const getVoiceLine = (key) => tx('voices', 'readonly', s => s.get(key)).catch(() => null);
export const putVoiceLine = (v) => tx('voices', 'readwrite', s => s.put(v)).catch(() => null);
export const clearVoiceLines = () => tx('voices', 'readwrite', s => s.clear());

const SKEY = 'asm-settings';
const DEFAULTS = { provider: 'free', geminiKey: '', claudeKey: '', claudeModel: 'claude-opus-5-5', narratorVoice: 'am_michael', speed: 1, music: 'mystery', sfxLevel: 'normal', language: 'auto', voiceOn: true, script: '' };
export function getSettings() { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SKEY) || '{}') }; } catch { return { ...DEFAULTS }; } }
export function setSettings(patch) { const s = { ...getSettings(), ...patch }; localStorage.setItem(SKEY, JSON.stringify(s)); return s; }

export function blobToImage(blob) {
  return new Promise((res, rej) => { const url = URL.createObjectURL(blob); const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = url; });
}
