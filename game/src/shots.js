// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh race for a fixed number of steps, steered
// by a simple autopilot (aim at the centreline ahead, brake for sharp
// corners), so the frame is what a short race really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 2;
const PLAY_SECONDS = 12;
const END_SECONDS = 240;

/** Steering toward the centreline a short way ahead of the player car. */
export function autopilotDrive(player, track) {
  const ahead = track.at(player.progress + 170);
  const want = Math.atan2(ahead.y - player.y, ahead.x - player.x);
  let diff = want - player.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const turn = Math.abs(track.curvatureAhead(player.progress, 200));
  return {
    throttle: true,
    brake: turn > 0.55 && Math.abs(player.speed) > 300,
    steer: diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0,
  };
}

/**
 * Drive `race` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, race) {
  race.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) race.stepIdle(STEP);
    return { screen: SCREEN_TITLE };
  }
  race.begin();
  const limit = name === 'end' ? END_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    race.step(STEP, autopilotDrive(race.player, race.track), true);
    if (race.screen === SCREEN_OVER) break;
  }
  return { screen: race.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}
