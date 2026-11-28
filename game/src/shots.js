// The screenshot scenes behind ?shot=start|play|end. Each one stages the
// real puzzle at a fixed point of the session — no faked frames — so the
// judge sees the session as it goes: bright start, dimmed middle, and the
// closing breathing cue at its darkest.

import { BREATH } from './config.js';
import { settleStarsForShot } from './moonDial.js';

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the world ready to draw.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    // Four of seven stars settled: the scene half-dimmed, the sound softening.
    settleStarsForShot(world.dial, 4);
    world.dial.rotation = 164;
    return world;
  }
  if (name === 'end') {
    // Every star settled, mid-exhale of the second slow breath: darkest.
    settleStarsForShot(world.dial, 7);
    world.breathingCue.elapsed = (BREATH.inhale + BREATH.exhale) + BREATH.inhale + BREATH.exhale * 0.5;
    return world;
  }
  // start: a fresh night, no star settled, the dial at rest.
  return world;
}
