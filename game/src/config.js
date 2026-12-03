// Banana Speedway: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Laps in one race, and the cars on the grid (player + rivals). */
export const RACE = { laps: 3, cars: 4 };

/** Player car tuning: acceleration, top speed, braking, steering. */
export const PLAYER = {
  accel: 380,
  topSpeed: 430,
  brake: 700,
  reverseTop: 140,
  steer: 2.9,
  grip: 3.4,
  offRoadTop: 200,
  offRoadGrip: 1.6,
  boostTop: 560,
  boostSeconds: 1.6,
};

/** Rival cars: each has a cruise speed, a racing line offset and a colour. */
export const RIVALS = [
  { name: 'Pip', color: '#e5534b', cruise: 372, offset: -26, wobble: 0.11 },
  { name: 'Zed', color: '#4fc3f7', cruise: 396, offset: 24, wobble: 0.16 },
  { name: 'Moss', color: '#7ee081', cruise: 356, offset: 0, wobble: 0.09 },
];

/** The player's car: yellow banana car, with a brown monkey driver dot. */
export const PLAYER_CAR = { name: 'You', color: '#f2c94c', trim: '#8a5a00' };

/** Golden banana boost pads sit on the road; driving over one boosts you. */
export const BOOST_PADS = 3;

export const PALETTE = {
  grass: '#3f8f4f',
  grassDark: '#377f45',
  sand: '#e8d28a',
  road: '#3a3f4a',
  roadEdge: '#f5f5f5',
  roadLine: '#ffd94d',
  curbRed: '#d94f4f',
  curbWhite: '#f5f5f5',
  finishDark: '#1c1e24',
  finishLight: '#f5f5f5',
  panel: 'rgba(17, 20, 27, 0.82)',
  text: '#eef1f5',
  muted: '#aab2c0',
  gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best race time is kept between visits (this browser only). */
export const BEST_KEY = 'banana-speedway.best-ms';
