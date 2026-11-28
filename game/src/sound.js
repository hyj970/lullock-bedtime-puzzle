// The ambient sound: a soft two-note pad, synthesised live with WebAudio —
// no audio files. It starts only on the player's first gesture (browsers
// require one) and its gain follows the dimming: quieter with every star
// that settles, nearly silent by the breathing cue.

import { QUIET } from './config.js';

export function createAmbientSound() {
  return {
    context: null,
    gainNode: null,
    started: false,
    muted: false,
    /** The gain we are easing toward, so volume never jumps. */
    targetGain: QUIET.loud,
  };
}

/** Start the pad on the first user gesture; safe to call more than once. */
export function startAmbientSound(sound) {
  if (sound.started) return;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const gainNode = context.createGain();
    gainNode.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    filter.connect(gainNode);
    gainNode.connect(context.destination);
    // Two detuned sine voices a fifth apart, plus a slow shimmer an octave up.
    const voices = [
      { frequency: 110.0, gain: 0.5 },
      { frequency: 164.81, gain: 0.32 },
      { frequency: 220.0, gain: 0.12 },
    ];
    for (const voice of voices) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = voice.frequency;
      const voiceGain = context.createGain();
      voiceGain.gain.value = voice.gain;
      oscillator.connect(voiceGain);
      voiceGain.connect(filter);
      oscillator.start();
    }
    // A very slow swell, so the pad breathes instead of sitting flat.
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain);
    lfoGain.connect(gainNode.gain);
    lfo.start();
    sound.context = context;
    sound.gainNode = gainNode;
    sound.started = true;
  } catch {
    // No audio device, or the browser refused: the game plays silently.
    sound.started = false;
  }
}

/** Ease the pad toward `target` gain; call once a frame. */
export function updateAmbientSound(sound, target) {
  sound.targetGain = sound.muted ? 0 : target;
  if (!sound.started || !sound.gainNode || !sound.context) return;
  const current = sound.gainNode.gain.value;
  const next = current + (sound.targetGain - current) * 0.02;
  sound.gainNode.gain.setTargetAtTime(next, sound.context.currentTime, 0.4);
}

export function toggleAmbientSound(sound) {
  sound.muted = !sound.muted;
  return sound.muted;
}
