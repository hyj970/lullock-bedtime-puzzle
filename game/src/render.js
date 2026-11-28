// Everything the player sees, painted on one canvas: the night sky, the
// moon dial with its drifting and settled stars, the gentle captions, and
// the breathing cue that closes the session. Brightness is one multiplier
// over the whole scene, so the dimming is smooth and even.

import { DIAL, FIELD, FONT, PALETTE } from './config.js';
import { brightnessFor, quietWords, settledProgress } from './dimness.js';
import { breathingPhase, breathingWords } from './breathing.js';
import { starCradleAngle, starDialAngle, starScreenPosition } from './moonDial.js';

function dimColor(rgb, brightness) {
  const [r, g, b] = rgb;
  return `rgb(${Math.round(r * brightness)}, ${Math.round(g * brightness)}, ${Math.round(b * brightness)})`;
}

function dimRgba(rgb, alpha, brightness) {
  const [r, g, b] = rgb;
  return `rgba(${Math.round(r * brightness)}, ${Math.round(g * brightness)}, ${Math.round(b * brightness)}, ${alpha})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  return { canvas, context };
}

function resizeRenderer(renderer) {
  const canvas = renderer.canvas;
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  renderer.context.setTransform(
    (canvas.width / FIELD.width) * 1,
    0,
    0,
    (canvas.height / FIELD.height) * 1,
    0,
    0,
  );
}

function drawStarfield(context, starfield, brightness, time) {
  for (const star of starfield) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * star.twinkleSpeed + star.twinklePhase);
    context.globalAlpha = twinkle * brightness;
    context.fillStyle = '#dfe6ff';
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawMoon(context, brightness) {
  context.save();
  context.globalAlpha = 0.9 * brightness;
  context.fillStyle = PALETTE.moonGlow;
  context.beginPath();
  context.arc(DIAL.x, DIAL.y, DIAL.moonRadius + 26, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = PALETTE.moon;
  context.beginPath();
  context.arc(DIAL.x, DIAL.y, DIAL.moonRadius, 0, Math.PI * 2);
  context.fill();
  // Two soft craters, so the moon is a moon and not a bare disc.
  context.fillStyle = dimRgba([214, 196, 150], 0.8, brightness);
  context.beginPath();
  context.arc(DIAL.x - 22, DIAL.y - 14, 12, 0, Math.PI * 2);
  context.arc(DIAL.x + 18, DIAL.y + 20, 8, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawDialRing(context, brightness) {
  context.save();
  context.globalAlpha = 0.75 * brightness;
  context.strokeStyle = PALETTE.ring;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(DIAL.x, DIAL.y, DIAL.radius, 0, Math.PI * 2);
  context.stroke();
  // Twelve faint hour marks, so the ring reads as a dial you turn.
  for (let index = 0; index < 12; index += 1) {
    const angle = (index * Math.PI) / 6;
    const inner = DIAL.radius - 10;
    context.beginPath();
    context.moveTo(DIAL.x + Math.cos(angle) * inner, DIAL.y + Math.sin(angle) * inner);
    context.lineTo(DIAL.x + Math.cos(angle) * DIAL.radius, DIAL.y + Math.sin(angle) * DIAL.radius);
    context.stroke();
  }
  context.restore();
}

function drawStarCluster(context, position, star, brightness, settled) {
  context.save();
  context.globalAlpha = brightness;
  context.fillStyle = settled ? PALETTE.starSettled : PALETTE.star;
  if (settled) {
    context.shadowColor = '#cfe3ff';
    context.shadowBlur = 14;
  }
  context.beginPath();
  context.arc(position.x, position.y, settled ? 7 : 6, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  for (const companion of star.companions) {
    context.beginPath();
    context.arc(position.x + companion.dx, position.y + companion.dy, companion.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawSettledConnections(context, dial, brightness) {
  const settled = dial.stars.filter((star) => star.settled);
  if (settled.length < 2) return;
  context.save();
  context.globalAlpha = 0.5 * brightness;
  context.strokeStyle = PALETTE.line;
  context.lineWidth = 1.5;
  context.beginPath();
  for (let index = 0; index < settled.length; index += 1) {
    const position = starScreenPosition(starCradleAngle(settled[index]), DIAL.radius);
    if (index === 0) context.moveTo(position.x, position.y);
    else context.lineTo(position.x, position.y);
  }
  context.stroke();
  context.restore();
}

function drawCaptions(context, dial, progress, breathing, cue) {
  context.save();
  context.textAlign = 'center';
  context.fillStyle = PALETTE.text;
  context.font = `600 44px ${FONT}`;
  context.fillText('Lullock', FIELD.width / 2, 66);
  context.font = `400 21px ${FONT}`;
  context.fillStyle = PALETTE.softText;
  let caption;
  if (breathing) {
    const words = breathingWords(cue);
    context.fillStyle = PALETTE.text;
    context.font = `600 40px ${FONT}`;
    context.fillText(words.line, FIELD.width / 2, 132);
    context.font = `400 21px ${FONT}`;
    context.fillStyle = PALETTE.softText;
    context.fillText(words.sub, FIELD.width / 2, 166);
    caption = null;
  } else if (progress === 0) {
    caption = 'One slow dial. Drag the ring — or use ← → — and let each star settle.';
  } else if (progress < 1) {
    caption = 'The night grows darker, and quieter, with every star that settles.';
  } else {
    caption = 'Every star is home. Now, just breathe.';
  }
  if (caption) context.fillText(caption, FIELD.width / 2, 116);

  // Seven small dots, one per star: filled as stars settle. No numbers, no score.
  // Hidden during the breathing cue, where the cue's own words take the space.
  if (!breathing) {
    const dotY = 146;
  const dotSpacing = 26;
  const dotStartX = FIELD.width / 2 - (3 * dotSpacing);
  for (let index = 0; index < dial.stars.length; index += 1) {
    const star = dial.stars[index];
    context.beginPath();
    context.arc(dotStartX + index * dotSpacing, dotY, 5, 0, Math.PI * 2);
    if (star.settled) {
      context.fillStyle = PALETTE.starSettled;
      context.fill();
    } else {
      context.strokeStyle = PALETTE.softText;
      context.lineWidth = 1.5;
      context.stroke();
    }
  }
  }

  // The footer: what to do, and how quiet the room has become.
  context.font = `400 17px ${FONT}`;
  context.fillStyle = PALETTE.softText;
  const soundNote = breathing ? 'sound: nearly silent' : `sound: ${quietWords(progress)}`;
  context.fillText(`Drag slowly · ← → turn · M sound (${soundNote}) · no score, no timer, nowhere to hurry`, FIELD.width / 2, 692);
  context.restore();
}

function drawBreathingCircle(context, cue, brightness) {
  const phase = breathingPhase(cue);
  const radius = phase.inhaling
    ? 60 + 90 * phase.phaseProgress
    : 150 - 90 * phase.phaseProgress;
  context.save();
  context.globalAlpha = 0.7;
  context.strokeStyle = PALETTE.breathCircle;
  context.lineWidth = 4;
  context.beginPath();
  context.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = 'rgba(207, 227, 255, 0.16)';
  context.beginPath();
  context.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

/** Paint one frame of the session. `time` is seconds since the page opened. */
export function drawLullock(renderer, world, time) {
  const { context } = renderer;
  resizeRenderer(renderer);
  const dial = world.dial;
  const progress = settledProgress(dial.settledCount, dial.stars.length);
  const brightness = brightnessFor(progress, dial.breathing);

  const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, dimColor(PALETTE.skyTop, brightness));
  sky.addColorStop(1, dimColor(PALETTE.skyBottom, brightness));
  context.fillStyle = sky;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  drawStarfield(context, world.starfield, brightness, time);
  drawMoon(context, brightness);
  drawDialRing(context, brightness);
  drawSettledConnections(context, dial, brightness);

  // Unsettled stars ride the dial; settled stars rest in their cradles.
  for (const star of dial.stars) {
    if (star.settled) {
      drawStarCluster(context, starScreenPosition(starCradleAngle(star), DIAL.radius), star, brightness, true);
    } else {
      drawStarCluster(context, starScreenPosition(starDialAngle(star, dial), DIAL.radius), star, brightness, false);
    }
  }

  if (dial.breathing && world.breathingCue) drawBreathingCircle(context, world.breathingCue, brightness);
  drawCaptions(context, dial, progress, dial.breathing, world.breathingCue);

  // A final dimming veil, so the darkest stage reads as dark even on bright screens.
  context.fillStyle = `rgba(4, 6, 16, ${0.55 * (1 - brightness)})`;
  context.fillRect(0, 0, FIELD.width, FIELD.height);
}
