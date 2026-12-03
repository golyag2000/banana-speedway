// Banana Speedway: boot and the one loop. Input is read every frame, the
// race advances in fixed 1/60 s steps, and the renderer paints what is
// there. The race moves between five screens: title, countdown, play,
// paused and results.
//
// ?seed=N fixes the race. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, RACE, STEP } from './config.js';
import { createTrack, boostPads } from './track.js';
import { createPlayerCar, stepPlayerCar, checkLap } from './car.js';
import { createRivals, stepRivals, racePosition, finishOrder } from './rivals.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import {
  createRenderer, SCREEN_COUNTDOWN, SCREEN_OVER, SCREEN_PAUSED,
  SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
const COUNTDOWN_MS = 3000;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = createTrack();
const renderer = createRenderer(canvas);

/** The whole race in one object, so the screenshot stager can drive it. */
export function createRace() {
  const race = {
    track,
    player: null,
    rivals: [],
    pads: [],
    screen: SCREEN_TITLE,
    raceMs: 0,
    countdownMs: 0,
    order: [],
    reset() {
      this.player = createPlayerCar(track);
      this.rivals = createRivals(track);
      this.pads = boostPads(track);
      this.screen = SCREEN_TITLE;
      this.raceMs = 0;
      this.countdownMs = 0;
      this.order = finishOrder(this.player, this.rivals);
    },
    begin() {
      this.reset();
      this.screen = SCREEN_COUNTDOWN;
      this.countdownMs = COUNTDOWN_MS;
    },
    /** Title-screen idle: the cars sit on the grid, nothing moves. */
    stepIdle() {},
    /** One fixed step of the race, driven by `drive` (or the autopilot). */
    step(dt, drive) {
      if (this.screen === SCREEN_COUNTDOWN) {
        this.countdownMs -= dt * 1000;
        if (this.countdownMs <= 0) {
          this.screen = SCREEN_PLAY;
          this.raceMs = 0;
        }
        return;
      }
      if (this.screen !== SCREEN_PLAY) return;
      this.raceMs += dt * 1000;
      stepPlayerCar(this.player, drive, track, dt, this.pads);
      stepRivals(this.rivals, track, dt, this.raceMs);
      const lapEvent = checkLap(this.player, track, this.raceMs);
      if (lapEvent === 'lap' && this.player.lap > RACE.laps) {
        this.player.finished = true;
        this.player.finishMs = this.raceMs;
        this.screen = SCREEN_OVER;
        this.order = finishOrder(this.player, this.rivals);
      }
      for (const rival of this.rivals) {
        if (!rival.finished && rival.crossings >= RACE.laps + 1) {
          rival.finished = true;
          rival.finishMs = this.raceMs;
        }
      }
      if (this.screen === SCREEN_OVER) this.order = finishOrder(this.player, this.rivals);
    },
  };
  race.reset();
  return race;
}

const race = createRace();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time lasts this visit only.
  }
}

let audioCtx = null;
function beep(freq) {
  try {
    audioCtx = audioCtx ?? new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.12);
  } catch {
    // Sound is a garnish: silence never stops the race.
  }
}

function runShot(name) {
  const scene = stageShot(name, race);
  let painted = 0;
  function paint() {
    const state = {
      track, pads: race.pads, player: race.player, rivals: race.rivals,
      raceMs: race.raceMs, position: racePosition(race.player, race.rivals),
      countdown: null, order: race.order,
    };
    renderer.draw(state, scene.screen, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastCountdown = 4;

  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && (race.screen === SCREEN_OVER || race.screen === SCREEN_PAUSED)) {
      race.begin();
      announce('Racing again. 3, 2, 1, go!');
      return;
    }
    if (actions & ACTION_CONFIRM && race.screen === SCREEN_TITLE) {
      race.begin();
      announce('Banana Speedway. 3 laps, 4 cars.');
    } else if (actions & ACTION_CONFIRM && race.screen === SCREEN_OVER) {
      race.begin();
    } else if (actions & ACTION_PAUSE && race.screen === SCREEN_PLAY) {
      race.screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && race.screen === SCREEN_PAUSED) {
      race.screen = SCREEN_PLAY;
      announce('Racing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (race.screen === SCREEN_COUNTDOWN || race.screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (race.screen === SCREEN_COUNTDOWN || race.screen === SCREEN_PLAY)) {
        const before = race.screen;
        race.step(STEP, input.drive());
        if (race.screen === SCREEN_COUNTDOWN) {
          const n = Math.ceil(race.countdownMs / 1000);
          if (n !== lastCountdown && n > 0) { lastCountdown = n; beep(440); }
        } else if (before === SCREEN_COUNTDOWN) {
          beep(880);
          lastCountdown = 4;
        }
        if (race.screen === SCREEN_OVER) {
          const ms = race.player.finishMs;
          if (!best || ms < best) { best = ms; saveBest(best); }
          announce(`Finished. Race time ${Math.round(ms / 1000)} seconds.`);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const state = {
      track, pads: race.pads, player: race.player, rivals: race.rivals,
      raceMs: race.raceMs, position: racePosition(race.player, race.rivals),
      countdown: race.screen === SCREEN_COUNTDOWN ? Math.ceil(race.countdownMs / 1000) : null,
      order: race.order,
    };
    renderer.draw(state, race.screen, best);
  }

  // Leaving the tab pauses a running race rather than letting cars run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && race.screen === SCREEN_PLAY) {
      race.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Banana Speedway. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
