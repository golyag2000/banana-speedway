// Keyboard and mouse input: arrows or WASD to drive, Space or a click to
// start, P or Esc to pause, R to restart after the race.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

/** Hooks up listeners on `canvas` and returns the live input state. */
export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (e.key === ' ' || e.key === 'Enter') actions |= ACTION_CONFIRM;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') actions |= ACTION_PAUSE;
    if (e.key === 'r' || e.key === 'R') actions |= ACTION_RESTART;
  };
  const up = (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', () => { actions |= ACTION_CONFIRM; });

  return {
    /** Driving intent this frame: throttle, brake and steering -1..1. */
    drive() {
      const throttle = keys.has('ArrowUp') || keys.has('w');
      const brake = keys.has('ArrowDown') || keys.has('s');
      const left = keys.has('ArrowLeft') || keys.has('a');
      const right = keys.has('ArrowRight') || keys.has('d');
      return { throttle, brake, steer: (left ? -1 : 0) + (right ? 1 : 0) };
    },
    /** One-shot actions since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
