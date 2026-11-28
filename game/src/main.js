// Boot and the one loop: input is read every frame, the dial turns, stars
// settle, the scene dims and the sound quiets, and the session closes on
// the breathing cue. Nothing here is timed or scored.
//
// ?seed=N fixes the night sky. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { createRandom } from './random.js';
import { createDriftingStars, createStarfield } from './constellation.js';
import { createMoonDial, turnMoonDial } from './moonDial.js';
import { createBreathingCue, stepBreathingCue } from './breathing.js';
import { settledProgress, volumeFor } from './dimness.js';
import { ACTION_TOGGLE_SOUND, createInput, takeInput } from './input.js';
import { createAmbientSound, startAmbientSound, toggleAmbientSound, updateAmbientSound } from './sound.js';
import { createRenderer, drawLullock } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = {
  starfield: createStarfield(random),
  dial: createMoonDial(createDriftingStars(random)),
  breathingCue: createBreathingCue(),
};
const renderer = createRenderer(canvas);
const sound = createAmbientSound();
window.__lullock = world;

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    drawLullock(renderer, world, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let last = performance.now();
  let started = false;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    const { turn, actions } = takeInput(input, dt);
    if (turn !== 0 || input.dragging) {
      if (!started) {
        started = true;
        startAmbientSound(sound);
        announce('Lullock. Drag the ring slowly, and let each star settle.');
      }
    }
    if (actions & ACTION_TOGGLE_SOUND) {
      const muted = toggleAmbientSound(sound);
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    const before = world.dial.settledCount;
    turnMoonDial(world.dial, turn);
    if (world.dial.settledCount > before) {
      for (const name of world.dial.newlySettled) announce(`${name} has settled.`);
    }
    if (world.dial.breathing) {
      stepBreathingCue(world.breathingCue, dt);
      if (world.breathingCue.finished) announce('Good night. Close your eyes whenever you are ready.');
    }
    const progress = settledProgress(world.dial.settledCount, world.dial.stars.length);
    updateAmbientSound(sound, volumeFor(progress, world.dial.breathing));
    drawLullock(renderer, world, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && sound.context) sound.context.suspend().catch(() => {});
    else if (!document.hidden && sound.context && !sound.muted) sound.context.resume().catch(() => {});
  });

  announce('Lullock. Drag the ring slowly, or use the arrow keys, and let each star settle.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
