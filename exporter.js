// Turns the timeline into an MP4 file inside the browser (WebCodecs + mediabunny). Nothing is uploaded.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioSampleSource, AudioSample, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec } from '../vendor/mediabunny.min.mjs';
import { W, H } from './gfx.js';
import { FPS } from './timeline.js';
import { drawFrame } from './renderer.js';

export function exportSupported() { return typeof window !== 'undefined' && 'VideoEncoder' in window && 'AudioEncoder' in window; }

export async function exportMp4(tl, assets, mix, { onProgress, signal } = {}) {
  if (!exportSupported()) throw new Error('This browser cannot make MP4 files. Please open the site in Chrome or Edge on a computer.');
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const vcodec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width: W, height: H });
  if (!vcodec) throw new Error('No video encoder found in this browser. Please try Chrome or Edge.');
  const vs = new CanvasSource(canvas, { codec: vcodec, bitrate: 8e6, keyFrameInterval: 2 });
  output.addVideoTrack(vs, { frameRate: FPS });
  const acodec = await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: mix.sampleRate });
  let as = null;
  if (acodec) { as = new AudioSampleSource({ codec: acodec, bitrate: 192000 }); output.addAudioTrack(as); }
  await output.start();
  const sr = mix.sampleRate, total = tl.frames;
  let audioSent = 0;
  const sendAudio = async (uptoSec) => {
    if (!as) return;
    const end = Math.min(mix.left.length, Math.floor(uptoSec * sr));
    while (audioSent < end) {
      const n = Math.min(sr, end - audioSent);
      const data = new Float32Array(n * 2);
      data.set(mix.left.subarray(audioSent, audioSent + n), 0); data.set(mix.right.subarray(audioSent, audioSent + n), n);
      const sample = new AudioSample({ data, format: 'f32-planar', numberOfChannels: 2, sampleRate: sr, timestamp: audioSent / sr });
      await as.add(sample); sample.close?.();
      audioSent += n;
    }
  };
  for (let i = 0; i < total; i++) {
    if (signal?.aborted) { await output.cancel?.(); throw new Error('stopped'); }
    drawFrame(ctx, tl, i / FPS, assets);
    await vs.add(i / FPS, 1 / FPS);
    if (i % FPS === 0) { await sendAudio(i / FPS + 1); onProgress?.(i / total); }
  }
  await sendAudio(total / FPS + 1);
  await output.finalize();
  onProgress?.(1);
  return new Blob([output.target.buffer], { type: vcodec === 'avc' ? 'video/mp4' : 'video/mp4' });
}
