// Procedural WebAudio: splashes, reel clicks, coin chimes, a soft lake bed of noise.
// No audio files, no network. Everything is synthesised on first user gesture.

let ctx = null, master = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // gentle water bed: filtered looping noise, very quiet
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = last * 0.96 + w * 0.04; d[i] = last * 3; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0.05;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  } catch (e) { /* audio is optional */ }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }

function noiseBurst(dur, freq, gain, type = 'bandpass') {
  if (!ctx || muted) return;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0), buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
function tone(freq, dur, gain, type = 'sine', slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  cast:   () => noiseBurst(0.35, 1400, 0.12),
  splash: (big = false) => { noiseBurst(big ? 0.6 : 0.35, big ? 700 : 1000, big ? 0.35 : 0.2, 'lowpass'); tone(220, 0.18, 0.05, 'sine', 90); },
  nibble: () => tone(660, 0.07, 0.06, 'triangle'),
  bite:   () => { tone(880, 0.12, 0.14, 'triangle'); tone(1174, 0.16, 0.14, 'triangle', null, 0.09); },
  reel:   () => noiseBurst(0.05, 2600, 0.05, 'highpass'),
  snap:   () => { tone(1400, 0.2, 0.16, 'sawtooth', 180); noiseBurst(0.2, 900, 0.15); },
  coin:   () => { tone(1318, 0.1, 0.12, 'triangle'); tone(1760, 0.22, 0.12, 'triangle', null, 0.08); },
  fanfare:(rare) => { [523, 659, 784, rare ? 1046 : 880].forEach((f, i) => tone(f, 0.28, 0.13, 'triangle', null, i * 0.11)); },
  buy:    () => { tone(988, 0.1, 0.12, 'triangle'); tone(1318, 0.2, 0.12, 'triangle', null, 0.07); },
  denied: () => tone(196, 0.22, 0.12, 'square', 147),
  bell:   () => { tone(784, 0.9, 0.12, 'sine'); tone(1568, 0.6, 0.05, 'sine'); },
};
