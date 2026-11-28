// Input: drag the dial with the pointer, or turn it slowly with the arrow
// keys. Dragging measures the pointer's angle around the dial's centre, so
// the ring follows the hand at whatever pace the player chooses — and the
// keys turn it at one fixed gentle speed. M toggles the sound.

import { DIAL, KEY_TURN_SPEED } from './config.js';

export const ACTION_TOGGLE_SOUND = 1;

export function createInput(canvas) {
  const input = {
    dragging: false,
    lastAngle: 0,
    /** Degrees the dial should turn this frame, from pointer or keys. */
    pendingTurn: 0,
    keyDirection: 0,
    actions: 0,
  };

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    const dx = (x * scaleX) - DIAL.x;
    const dy = (y * scaleY) - DIAL.y;
    return (Math.atan2(dy, dx) * 180) / Math.PI;
  }

  function angleDelta(from, to) {
    let delta = to - from;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    return delta;
  }

  canvas.addEventListener('pointerdown', (event) => {
    input.dragging = true;
    input.lastAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    const angle = pointerAngle(event);
    input.pendingTurn += angleDelta(input.lastAngle, angle);
    input.lastAngle = angle;
  });
  function endDrag() {
    input.dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') input.keyDirection = -1;
    else if (event.key === 'ArrowRight') input.keyDirection = 1;
    else if (event.key === 'm' || event.key === 'M') input.actions |= ACTION_TOGGLE_SOUND;
  });
  window.addEventListener('keyup', (event) => {
    if ((event.key === 'ArrowLeft' && input.keyDirection === -1) || (event.key === 'ArrowRight' && input.keyDirection === 1)) {
      input.keyDirection = 0;
    }
  });
  return input;
}

/** Degrees to turn this frame, and any actions pressed since the last call. */
export function takeInput(input, dt) {
  const turn = input.pendingTurn + input.keyDirection * KEY_TURN_SPEED * dt;
  input.pendingTurn = 0;
  const actions = input.actions;
  input.actions = 0;
  return { turn, actions };
}
