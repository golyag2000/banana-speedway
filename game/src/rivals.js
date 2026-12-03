// The rival cars: they follow the track's racing line at their own cruise
// speed, wobbling a little, braking for sharp corners, and bunching up
// so the field stays close for a whole race.
import { RIVALS } from './config.js';

/** A fresh field of rivals, lined up on the grid ahead of the player. */
export function createRivals(track) {
  return RIVALS.map((spec, i) => {
    const start = track.at(track.length - 150 - i * 55);
    return {
      name: spec.name,
      color: spec.color,
      cruise: spec.cruise,
      offset: spec.offset,
      wobble: spec.wobble,
      x: start.x, y: start.y, angle: start.angle,
      s: track.length - 150 - i * 55,
      speed: 0, lap: 1, crossings: 0, totalProgress: 0,
      finished: false, finishMs: 0, lapTimes: [], lapStart: 0,
      seed: i * 2.7 + 0.4,
    };
  });
}

/** One fixed step for every rival. `raceMs` is the race clock. */
export function stepRivals(rivals, track, dt, raceMs) {
  for (const car of rivals) {
    if (car.finished) continue;
    // Brake for the corner ahead, speed up on the straights.
    const turn = Math.abs(track.curvatureAhead(car.s, 260));
    const cornerFactor = turn > 0.5 ? 0.62 : turn > 0.28 ? 0.82 : 1;
    const target = car.cruise * cornerFactor;
    car.speed += (target - car.speed) * Math.min(1, 1.4 * dt);
    car.s += car.speed * dt;
    if (car.s >= track.length) car.s -= track.length;
    car.totalProgress += car.speed * dt;
    const wobble = Math.sin(raceMs / 1000 * 0.7 + car.seed) * 14 * car.wobble * 10;
    const point = track.at(car.s);
    const nx = Math.cos(point.angle + Math.PI / 2);
    const ny = Math.sin(point.angle + Math.PI / 2);
    const lateral = car.offset + wobble;
    car.x = point.x + nx * lateral;
    car.y = point.y + ny * lateral;
    car.angle = point.angle;
    // Laps: same crossing rule as the player (first crossing starts lap 1).
    const crossings = car.totalProgress >= 150
      ? 1 + Math.floor((car.totalProgress - 150) / track.length)
      : 0;
    if (crossings > car.crossings) {
      car.crossings = crossings;
      if (car.crossings === 1) car.lapStart = raceMs;
      else {
        car.lapTimes.push(raceMs - car.lapStart);
        car.lapStart = raceMs;
        car.lap += 1;
      }
    }
  }
}

/** Race position of the player (1..4) from total progress along the track. */
export function racePosition(player, rivals) {
  const all = [player, ...rivals];
  const sorted = [...all].sort((a, b) => {
    const fa = a.finished ? 1e9 - a.finishMs : a.totalProgress;
    const fb = b.finished ? 1e9 - b.finishMs : b.totalProgress;
    return fb - fa;
  });
  return sorted.indexOf(player) + 1;
}

/** Finish order, best first, once cars cross the line. */
export function finishOrder(player, rivals) {
  const all = [player, ...rivals];
  return [...all].sort((a, b) => {
    if (a.finished && b.finished) return a.finishMs - b.finishMs;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
}
