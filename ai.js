// Optional AI helper: rewrites any story/script into this site's simple script format,
// choosing a background, mood and props for every scene. Uses the user's OWN key, sent straight
// from this browser to Google or Anthropic. Keys are never saved anywhere except this browser.
import { PLACE_LIST } from './keywords.js';
import { PROP_NAMES } from './props.js';

export function systemPrompt(savedNames = []) {
  return `You turn a user's story or rough script into a script for an automatic YouTube Shorts video maker (vertical, flat cartoon style, max 3 minutes).
Output ONLY the finished script, no explanations, no markdown fences.

FORMAT (one item per line):
LANGUAGE: english, hindi, urdu or roman   (roman = Hindi/Urdu written in English letters)
TITLE: short title
CASE: number            (only for riddle/mystery series)
PART: 1 or 2            (2 = answer video)
SUSPECTS: Name, Name, Name   (people the viewer must choose between; they get A/B/C badges)
CHARACTER: Name = short description (role words like chef, maid, detective, police, doctor, teacher, student, girl, old man, old woman, boss, thief, guard, farmer, shopkeeper, mother, father, king)
SCENE: place, time, weather, props    -> starts a new background. place must be one of: ${PLACE_LIST.join(', ')}. time: day / evening / night. weather: rain / snow (optional). Optional colour tint: "red tint", "blue tint", "purple tint".
HOOK: big opening question shown on screen (first scene)
STAMP: one or two words stamped in red on the scene, e.g. STOLEN!
NARRATOR: a narrator line
Name: a line that this character says       (Name (mood): ... sets face and voice feeling: happy, surprised, sad, angry, scared, or a short tone like (nervous, defensive))
                         Voice tags in square brackets are allowed inside a line, e.g. [whispers], [laughs], [sighs]; they are not shown on screen.
QUESTION: big question banner, e.g. Who is lying?
TIMER: 5          (countdown seconds for viewers to think)
CTA: question for the comments | small text such as Answer in Part 2
WINNER: Name | @handle | their comment      (Part 2 only, only if the user gave a real winner)
CLUE: short clue text        (shown as a card; it gets a red X if it contains no/not/off)
REVEAL: Name | Case closed   (highlights the guilty character)
NEXT: Case #2 | Title of the next case | one prop word
PAUSE: 1

RULES
- Keep each spoken line short (under 20 words). Put *stars* around 1-3 key words per line to highlight them in red.
- Every time the place changes, start a new SCENE line. Pick the closest place from the list.
- Props that can be drawn: ${PROP_NAMES.join(', ')}. Mention them in SCENE lines or in the dialogue when useful.
- Total speech should fit the user's wanted length (default 30-60 seconds, max 3 minutes; about 2.7 words per second).
- Keep the user's story, facts and names. Keep the spoken lines in the user's language: if they wrote Hindi/Urdu in English letters, write the lines in Roman Hindi/Urdu; if they wrote in Hindi or Urdu script, keep that script. Commands (TITLE, SCENE, QUESTION...) and character names always use English letters. Add the matching LANGUAGE line.
- Give suspects real feeling: nervous, defensive, angry or shocked lines (with a mood or tone in brackets), like a TV drama.
- Never invent a winner's name or handle.
${savedNames.length ? `- The user has saved characters named: ${savedNames.join(', ')}. Use these exact names when the story is about them.` : ''}`;
}

export function userPrompt(text, extra = '') {
  return `Theme / wishes: ${extra || 'mystery riddle style like "Who is the thief?"'}\n\nStory or script:\n${text}`;
}

function cleanOut(t) { return String(t || '').replace(/^```[a-z]*\n?/i, '').replace(/```\s*$/, '').trim(); }

// ---------- Gemini (Google AI Studio key) ----------
const GBASE = 'https://generativelanguage.googleapis.com/v1beta';
export async function pickGeminiModel(key) {
  const r = await fetch(`${GBASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
  if (!r.ok) throw new Error(r.status === 400 || r.status === 403 ? 'Gemini key was not accepted. Please check it in Settings.' : `Gemini error ${r.status}`);
  const j = await r.json();
  const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-/.test(n) && !/(lite|tts|live|image|audio|embedding|vision|exp|preview)/.test(n));
  const flash = ok.filter(n => /flash/.test(n));
  const ver = n => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
  flash.sort((a, b) => ver(b) - ver(a) || (a.includes('latest') ? 1 : -1));
  return flash[0] || ok[0] || 'gemini-flash-latest';
}

export async function planWithGemini(key, text, extra, savedNames) {
  let model;
  try { model = await pickGeminiModel(key); } catch (e) { if (/not accepted/.test(e.message)) throw e; model = 'gemini-flash-latest'; }
  const body = { systemInstruction: { parts: [{ text: systemPrompt(savedNames) }] }, contents: [{ role: 'user', parts: [{ text: userPrompt(text, extra) }] }], generationConfig: { temperature: 0.7 } };
  const r = await fetch(`${GBASE}/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
  if (r.status === 429) throw new Error('Gemini says the free limit is used up for now. Wait a minute and try again, or use the free planner.');
  if (!r.ok) throw new Error(`Gemini error ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  const out = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  if (!out) throw new Error('Gemini sent an empty answer. Try again or change the wording.');
  return { script: cleanOut(out), model };
}

// ---------- Claude (Anthropic API key) ----------
export async function planWithClaude(key, text, extra, savedNames, model = 'claude-opus-5-5') {
  const { default: Anthropic } = await import('https://esm.sh/@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
  const params = {
    model, max_tokens: 8000,
    system: systemPrompt(savedNames),
    messages: [{ role: 'user', content: userPrompt(text, extra) }],
    output_config: { effort: 'low' },
  };
  let msg;
  if (model === 'claude-opus-5-5') {
    // if Claude declines, the server retries on a fallback model automatically
    msg = await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  } else {
    msg = await client.messages.create(params);
  }
  if (msg.stop_reason === 'refusal') throw new Error('Claude declined this script. Try changing the wording, or use the free planner.');
  const out = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  if (!out) throw new Error('Claude sent an empty answer. Try again.');
  return { script: cleanOut(out), model: msg.model || model };
}
