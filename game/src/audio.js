// Synthesised sound for Lantern Row: no audio files, just oscillators.
//
// Everything is a short WebAudio envelope — a rising two-note chime when a
// difference is found (higher with each combo step, so a streak literally
// climbs), a low buzz for a wrong tap, a soft tick in the last ten seconds,
// a shimmer for a hint, and a little fanfare arpeggio at the end of a scene.
// The context is created lazily on the first user gesture, as browsers
// require, and M mutes the lot.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Call from any click/key handler so later sounds are allowed to play. */
export function unlockAudio() {
  ensureContext();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ freq, end, type = 'sine', at = 0, dur = 0.18, gain = 0.16 }) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(end, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Found one: two notes, climbing a pentatonic ladder with the combo. */
export function playFound(combo = 0) {
  const ladder = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5];
  const base = ladder[Math.min(combo, ladder.length - 1)];
  tone({ freq: base, type: 'triangle', dur: 0.22, gain: 0.2 });
  tone({ freq: base * 1.5, type: 'sine', at: 0.07, dur: 0.3, gain: 0.16 });
}

/** Wrong tap: a short, unmistakable low buzz. */
export function playWrong() {
  tone({ freq: 160, end: 90, type: 'sawtooth', dur: 0.22, gain: 0.1 });
  tone({ freq: 82, type: 'square', dur: 0.18, gain: 0.05 });
}

/** Hint used: a soft shimmering arpeggio. */
export function playHint() {
  [880, 1108.7, 1318.5].forEach((f, i) =>
    tone({ freq: f, type: 'sine', at: i * 0.08, dur: 0.35, gain: 0.1 }));
}

/** Last-seconds countdown tick; sharper on the final three. */
export function playTick(urgent = false) {
  tone({ freq: urgent ? 1568 : 1046.5, type: 'sine', dur: 0.07, gain: 0.08 });
}

/** Scene complete / victory fanfare. */
export function playFanfare(big = false) {
  const notes = big
    ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5]
    : [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    tone({ freq: f, type: 'triangle', at: i * 0.13, dur: 0.42, gain: 0.18 });
    tone({ freq: f / 2, type: 'sine', at: i * 0.13, dur: 0.42, gain: 0.08 });
  });
}

/** Time ran out: a descending sigh. */
export function playTimeUp() {
  [392, 329.63, 261.63].forEach((f, i) =>
    tone({ freq: f, type: 'triangle', at: i * 0.18, dur: 0.4, gain: 0.14 }));
}

/** Small UI blip for buttons and scene changes. */
export function playBlip() {
  tone({ freq: 740, end: 990, type: 'sine', dur: 0.1, gain: 0.08 });
}
