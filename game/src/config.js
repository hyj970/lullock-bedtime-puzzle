// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const DIAL = { x: 640, y: 372, radius: 208, moonRadius: 74 };

/** One slow session: seven drifting stars, each with a name of its own. */
export const STAR_NAMES = ['Moth', 'Lantern', 'Feather', 'Tide', 'Ember', 'Cloud', 'Lullaby'];

/** Ring angles (degrees) at which each star settles, in order, as the dial turns. */
export const SETTLE_ANGLES = [12, 62, 112, 164, 214, 264, 314];

/** How close (degrees) the dial must be to a star's angle for it to settle. */
export const SETTLE_TOLERANCE = 8;

/** Degrees per second the dial turns under the arrow keys: deliberately slow. */
export const KEY_TURN_SPEED = 26;

/** Breathing cue: seconds in, seconds out, and how many slow breaths close the session. */
export const BREATH = { inhale: 4, exhale: 6, breaths: 3 };

/** The scene's brightness at the start and at the darkest point (breathing cue). */
export const DIM = { bright: 1, settled: 0.42, breathing: 0.3 };

/** The ambient tone's gain at the start and when every star has settled. */
export const QUIET = { loud: 0.16, settled: 0.03 };

export const PALETTE = {
  skyTop: [16, 20, 44],
  skyBottom: [38, 44, 84],
  moon: '#f4e9c8',
  moonGlow: 'rgba(244, 233, 200, 0.16)',
  ring: '#8d97c4',
  star: '#ffe9a8',
  starSettled: '#cfe3ff',
  line: '#7f8fc0',
  text: '#e8eaf4',
  softText: '#aab2d4',
  breathCircle: 'rgba(207, 227, 255, 0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
