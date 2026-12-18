// audio-synth.js — original WebAudio sounds, no audio files: deal swish,
// card snap, splash, damage thud, resonance chime, victory bell.
// Starts only after the first user gesture; M or the ♪ button mutes.

let context = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, duration, type = 'sine', gain = 0.12, slideTo = null) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noiseBurst(start, duration, filterFreq, gain = 0.08) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(ctx.currentTime + start);
}

export const soundDeal = () => noiseBurst(0, 0.16, 1800, 0.06);
export const soundSnap = () => { noiseBurst(0, 0.07, 2600, 0.1); tone(220, 0, 0.09, 'triangle', 0.08, 140); };
export const soundSplash = () => noiseBurst(0, 0.4, 700, 0.09);
export const soundHit = () => { tone(110, 0, 0.18, 'sine', 0.16, 55); noiseBurst(0, 0.1, 500, 0.07); };
export const soundResonance = () => { tone(660, 0, 0.35, 'sine', 0.1); tone(990, 0.09, 0.4, 'sine', 0.09); };
export const soundCrosscurrent = () => tone(520, 0, 0.3, 'sine', 0.09, 780);
export const soundHeal = () => tone(440, 0, 0.35, 'sine', 0.08, 660);
export const soundVictory = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.16, 0.7, 'triangle', 0.13));
export const soundDefeat = () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.2, 0.7, 'triangle', 0.11));

/** Play the right sound for a batch of rule events. */
export function soundForEvents(events) {
  for (const event of events) {
    if (event.type === 'resonance') soundResonance();
    else if (event.type === 'crosscurrent') soundCrosscurrent();
    else if (event.type === 'strike' || event.type === 'damage') soundHit();
    else if (event.type === 'heal') soundHeal();
    else if (event.type === 'play') soundSnap();
  }
}
