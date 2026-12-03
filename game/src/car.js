// The player's car: arcade physics on the track. Steering bites harder
// on the road than on the grass, speed bleeds off-road, and golden
// banana pads give a short boost. Progress along the track is what
// decides laps and race position.
import { PLAYER } from './config.js';
import { ROAD_HALF } from './track.js';

/** A fresh player car, sitting on the grid behind the finish line. */
export function createPlayerCar(track) {
  const start = track.at(track.length - 90);
  return {
    name: 'You', color: '#f2c94c',
    x: start.x, y: start.y, angle: start.angle,
    speed: 0, lap: 1, progress: track.length - 90,
    totalProgress: 0, lastDist: track.length - 90, crossings: 0,
    boost: 0, offRoad: false, drifting: false,
    lapTimes: [], lapStart: 0, finished: false, finishMs: 0,
  };
}

/** One fixed step of driving. `drive` is { throttle, brake, steer }. */
export function stepPlayerCar(car, drive, track, dt, pads) {
  const near = track.nearest(car.x, car.y);
  car.offRoad = near.off;
  const top = car.boost > 0
    ? PLAYER.boostTop
    : car.offRoad ? PLAYER.offRoadTop : PLAYER.topSpeed;
  if (drive.throttle) car.speed += PLAYER.accel * dt;
  if (drive.brake) {
    car.speed -= (car.speed > 0 ? PLAYER.brake : PLAYER.accel * 0.6) * dt;
  }
  if (!drive.throttle && !drive.brake) car.speed -= Math.sign(car.speed) * 140 * dt;
  if (car.speed > top) car.speed = Math.max(top, car.speed - 500 * dt);
  if (car.speed < -PLAYER.reverseTop) car.speed = -PLAYER.reverseTop;
  if (Math.abs(car.speed) < 4 && !drive.throttle && !drive.brake) car.speed = 0;

  const grip = car.offRoad ? PLAYER.offRoadGrip : PLAYER.grip;
  const steerRate = PLAYER.steer * Math.min(1, Math.abs(car.speed) / 160);
  car.angle += drive.steer * steerRate * grip * 0.42 * dt * Math.sign(car.speed || 1);
  car.drifting = Math.abs(drive.steer) > 0.6 && Math.abs(car.speed) > 340 && !car.offRoad;
  if (car.drifting) car.speed -= 26 * dt;
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  if (car.boost > 0) car.boost -= dt;

  // Progress along the loop: forward motion past the finish line laps.
  let delta = near.dist - car.lastDist;
  if (delta < -track.length / 2) delta += track.length;
  if (delta > track.length / 2) delta -= track.length;
  // Only count progress when the car is actually near the road.
  if (Math.abs(near.lateral) < ROAD_HALF + 140) {
    car.totalProgress += delta;
    car.progress = near.dist;
  }
  car.lastDist = near.dist;

  // Golden banana pads: drive over one for a boost.
  for (const pad of pads) {
    const d = Math.hypot(car.x - pad.x, car.y - pad.y);
    if (d < 42 && pad.taken <= 0) {
      pad.taken = 2.5;
      car.boost = PLAYER.boostSeconds;
    }
  }
  for (const pad of pads) if (pad.taken > 0) pad.taken -= dt;
}

/** Lap bookkeeping after a step. The first finish-line crossing starts lap
 *  1 (the grid sits 90 px behind the line); each later crossing completes
 *  a lap. Returns 'lap' on a completed lap, 'start' on the first crossing. */
export function checkLap(car, track, nowMs) {
  if (car.finished) return null;
  const lapLength = track.length;
  const crossings = car.totalProgress >= 90
    ? 1 + Math.floor((car.totalProgress - 90) / lapLength)
    : 0;
  if (crossings <= car.crossings) return null;
  car.crossings = crossings;
  if (car.crossings === 1) {
    car.lapStart = nowMs;
    return 'start';
  }
  const lapMs = nowMs - car.lapStart;
  car.lapTimes.push(lapMs);
  car.lapStart = nowMs;
  car.lap += 1;
  return 'lap';
}
