// The puzzle itself: one slow moon dial the player turns, and seven stars
// that settle into their cradles as the dial passes their angles. There is
// no score, no timer and no fail state — a settled star simply stays put,
// the scene dims a notch, and the sound quiets a notch.

import { DIAL, SETTLE_ANGLES, SETTLE_TOLERANCE } from './config.js';

function wrapDegrees(angle) {
  let value = angle % 360;
  if (value < 0) value += 360;
  return value;
}

/** Smallest distance between two angles on a circle, in degrees. */
function angularDistance(a, b) {
  const diff = Math.abs(wrapDegrees(a) - wrapDegrees(b));
  return Math.min(diff, 360 - diff);
}

export function createMoonDial(stars) {
  return {
    stars,
    /** The dial's rotation, in degrees; grows without wrapping as it turns. */
    rotation: 0,
    settledCount: 0,
    breathing: false,
    /** Names of stars settled since the last check, for announcements. */
    newlySettled: [],
  };
}

/** Where a star sits on the dial right now (its home angle plus the rotation). */
export function starDialAngle(star, dial) {
  return wrapDegrees(star.index * (360 / dial.stars.length) + dial.rotation);
}

/** Where a settled star rests on screen: its cradle angle around the dial. */
export function starCradleAngle(star) {
  // Cradles are spread around the dial, one per star, in settling order.
  return wrapDegrees(-90 + star.index * (360 / 7));
}

export function starScreenPosition(angleDegrees, radius) {
  const angle = ((angleDegrees - 90) * Math.PI) / 180;
  return {
    x: DIAL.x + Math.cos(angle) * radius,
    y: DIAL.y + Math.sin(angle) * radius,
  };
}

/** Turn the dial by `deltaDegrees` and settle any star whose angle is met. */
export function turnMoonDial(dial, deltaDegrees) {
  if (dial.breathing) return;
  dial.rotation += deltaDegrees;
  dial.newlySettled = [];
  const turned = wrapDegrees(dial.rotation);
  for (const star of dial.stars) {
    if (star.settled) continue;
    if (angularDistance(turned, SETTLE_ANGLES[star.index]) <= SETTLE_TOLERANCE) {
      star.settled = true;
      dial.settledCount += 1;
      dial.newlySettled.push(star.name);
    }
  }
  if (dial.settledCount === dial.stars.length) dial.breathing = true;
}

/** Settle the first `count` stars at once (screenshot staging only). */
export function settleStarsForShot(dial, count) {
  dial.newlySettled = [];
  for (let index = 0; index < Math.min(count, dial.stars.length); index += 1) {
    const star = dial.stars[index];
    if (!star.settled) {
      star.settled = true;
      dial.settledCount += 1;
    }
  }
  if (dial.settledCount === dial.stars.length) dial.breathing = true;
}
