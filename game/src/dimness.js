// How dim the scene is, and how quiet the sound is, as stars settle.
// Both move only one way — darker and quieter — and only in small steps,
// so there is never a sudden jump in light or volume.

import { DIM, QUIET } from './config.js';

/** 0 at the bright start, 1 when every star has settled. */
export function settledProgress(settledCount, totalStars) {
  return totalStars === 0 ? 0 : settledCount / totalStars;
}

/** Scene brightness multiplier for a given progress (and the breathing cue). */
export function brightnessFor(progress, breathing) {
  if (breathing) return DIM.breathing;
  return DIM.bright + (DIM.settled - DIM.bright) * progress;
}

/** Ambient tone gain for a given progress (and the breathing cue, quietest). */
export function volumeFor(progress, breathing) {
  if (breathing) return QUIET.settled * 0.6;
  return QUIET.loud + (QUIET.settled - QUIET.loud) * progress;
}

/** Plain words for how quiet the sound has become, for the screen's caption. */
export function quietWords(progress) {
  if (progress >= 1) return 'nearly silent';
  if (progress >= 0.66) return 'a whisper';
  if (progress >= 0.33) return 'softening';
  return 'soft';
}
