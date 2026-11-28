// The closing breathing cue: three slow breaths, four seconds in and six
// seconds out, drawn as a circle that grows as you breathe in and shrinks
// as you breathe out. No countdown numbers, no pass or fail — just breath.

import { BREATH } from './config.js';

export function createBreathingCue() {
  return { elapsed: 0, finished: false };
}

/** Advance the cue by `dt` seconds. */
export function stepBreathingCue(cue, dt) {
  if (cue.finished) return;
  cue.elapsed += dt;
  const cycle = BREATH.inhale + BREATH.exhale;
  if (cue.elapsed >= cycle * BREATH.breaths) cue.finished = true;
}

/** Which breath we are on (1-based), and whether this moment is an inhale. */
export function breathingPhase(cue) {
  const cycle = BREATH.inhale + BREATH.exhale;
  const within = cue.elapsed % cycle;
  const breath = Math.min(BREATH.breaths, Math.floor(cue.elapsed / cycle) + 1);
  if (within < BREATH.inhale) {
    return { breath, inhaling: true, phaseProgress: within / BREATH.inhale };
  }
  return {
    breath,
    inhaling: false,
    phaseProgress: (within - BREATH.inhale) / BREATH.exhale,
  };
}

/** The words the screen shows for this moment of the cue. */
export function breathingWords(cue) {
  if (cue.finished) return { line: 'Good night.', sub: 'Close your eyes whenever you are ready.' };
  const phase = breathingPhase(cue);
  if (phase.inhaling) {
    return { line: 'Breathe in…', sub: 'slowly, through your nose' };
  }
  return { line: 'Breathe out…', sub: 'slowly, let the day go' };
}
