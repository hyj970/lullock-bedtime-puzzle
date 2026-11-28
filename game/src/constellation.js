// The night sky behind the dial: a fixed field of faint background stars and
// the seven drifting stars of the puzzle, each a small cluster with a name.
// Nothing here moves fast; the background stars only breathe, very slowly.

import { FIELD, STAR_NAMES } from './config.js';
import { randomRange } from './random.js';

/** Build the background starfield (120 faint stars) from a seeded generator. */
export function createStarfield(random) {
  const stars = [];
  for (let index = 0; index < 120; index += 1) {
    stars.push({
      x: randomRange(random, 0, FIELD.width),
      y: randomRange(random, 0, FIELD.height),
      radius: randomRange(random, 0.6, 1.9),
      twinklePhase: random() * Math.PI * 2,
      twinkleSpeed: randomRange(random, 0.15, 0.5),
    });
  }
  return stars;
}

/**
 * Build the seven drifting stars. Each one rides the dial at its home angle
 * and carries a small cluster of companion points, so every star looks like
 * a tiny constellation of its own.
 */
export function createDriftingStars(random) {
  return STAR_NAMES.map((name, index) => {
    const companions = [];
    const count = 2 + Math.floor(random() * 2);
    for (let n = 0; n < count; n += 1) {
      companions.push({
        dx: randomRange(random, -16, 16),
        dy: randomRange(random, -14, 14),
        radius: randomRange(random, 0.9, 1.6),
      });
    }
    return { name, index, companions, settled: false };
  });
}
