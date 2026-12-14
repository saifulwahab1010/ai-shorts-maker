# AI Shorts Maker

A personal website that turns a script into a finished **YouTube Short** (1080×1920, 9:16, MP4, up to 3 minutes) in the flat-cartoon "Chor Kaun?" riddle style.
Everything runs **inside your browser**: no server, no account, nothing uploaded.

## How to use
1. Open the site (Chrome or Edge on a computer works best).
2. **Make video** page: write your script, or press *Example: Chor Kaun Part 1* to see the format.
3. Press **✨ Plan my video**. Every scene gets a background automatically (kitchen, garden, haveli, school, park, museum… 29 places). Change any scene in step 2 if you like.
4. Press **🎬 Make my video (MP4)**, then **⬇ Download MP4**.

**Voices**
- **English (free, unlimited):** made in your browser with Kokoro. The first time, the voice model (about 90 MB) downloads once.
- **Hindi / Urdu with feeling:** made by Google Gemini text-to-speech with your own Gemini key (Settings). Write the lines in Hindi, Urdu or Roman Urdu; the site detects it (or set `LANGUAGE: roman`). Each line gets a direction (a suspect sounds nervous and defensive, `(gussa)` sounds angry, the narrator builds suspense), and you can add tags like `[whispers]`. Google's free tier is small (reported as about 10 requests a day per TTS model), so finished lines are saved in the browser and the site moves to the next TTS model when one runs out. With billing on it costs very little.

## Characters
On the **Characters** page, upload a picture once (PNG with a see-through background looks best), give it the same name you use in the script, pick a voice, and save. Then `Inspector: Where were you?` makes that character speak. Extra pictures for faces (happy, surprised/hairan, sad, angry, scared) are used with `Inspector (hairan): ...`.
Without a picture, every character is drawn as a cartoon automatically, dressed by role (chef, maid, gardener, detective, police, doctor, teacher, student, old man, king…).

## Script format
```
TITLE: The Missing Diamond
CASE: 1
SUSPECTS: Chef, Gardener, Maid
SCENE: old haveli at night, rain        <- optional: without SCENE lines backgrounds are picked from the story
HOOK: Can you catch the thief?
NARRATOR: The lights went out at *9 PM*...   <- *word* = red highlight
STAMP: STOLEN!
Chef: I was in the kitchen, lighting *candles*.
Maid (hairan): I was in my room!       <- face + voice feeling: happy, surprised/hairan, sad, angry/gussa, scared/darr, or (nervous, defensive)
LANGUAGE: roman                         <- english, hindi, urdu, roman (optional, detected automatically)
QUESTION: Who is lying?
TIMER: 5
CTA: Who stole the diamond? | Answer in Part 2
WINNER: Name | @handle | their comment  (Part 2)
CLUE: No power, no TV                  (red X when it says no/not/off)
REVEAL: Maid | Case closed
NEXT: Case #2 | The Missing Cake | cake
VOICE: Chef = am_adam
MUSIC: mystery                          (mystery, tense, happy, none)
```
See `examples/` for both Chor Kaun parts.

## AI helper (optional)
In **Settings** you can paste a Google **Gemini** key (free from Google AI Studio) or an Anthropic **Claude** key. Then choose Gemini or Claude before *Plan my video*: the AI rewrites any rough story into the format above and picks scenes. The free planner works without any key.

> 🔒 **API keys are stored only in your browser (localStorage) on your own device.** They are not in this repository and are never sent anywhere except directly to Google or Anthropic when you plan a video. Never paste a key into a chat, an issue or a file in this repo.

## Put it on GitHub Pages
1. Create a repository on GitHub and upload all files in this folder (keep the folders: `css`, `js`, `fonts`, `vendor`, `examples`).
2. Repository **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`, Save.
3. After a minute the site is at `https://<your-username>.github.io/<repo-name>/`.

Free GitHub Pages needs a public repository. That is fine: the site has no keys or private data in it.

## Files
- `index.html`, `css/app.css`: the page
- `js/parser.js`, `js/keywords.js`: understand the script (English + Roman Urdu words)
- `js/places.js`, `js/props.js`, `js/people.js`, `js/overlays.js`: everything drawn in code
- `js/timeline.js`, `js/renderer.js`: timing and drawing each frame
- `js/audio.js`: music, sound effects, mix and loudness (about −14 LUFS)
- `js/voice.js`: free in-browser voices (Kokoro)
- `js/exporter.js`: MP4 export (WebCodecs + Mediabunny)
- `js/ai.js`: optional Gemini / Claude planner
- `vendor/`: Mediabunny (MPL-2.0) and kokoro-js (Apache-2.0); `fonts/`: OFL fonts

To add your own words for places, props or roles (for example Urdu words), edit `js/keywords.js`.
