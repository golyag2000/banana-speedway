// Everything the player sees: the grass, the road, the cars, the HUD and
// the title, countdown, pause and results screens. All drawing is plain
// canvas 2D, scaled from the 1280x720 logical field to the window.
import { FIELD, FONT, PALETTE, RACE } from './config.js';
import { ROAD_HALF } from './track.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function formatMs(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return `${m}:${String(s).padStart(2, '0')}.${tenths}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    scale = Math.min(w / FIELD.width, h / FIELD.height);
    offsetX = (w - FIELD.width * scale) / 2;
    offsetY = (h - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
  }

  function drawGrass() {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.grassDark;
    for (let gx = 0; gx < 8; gx += 1) {
      for (let gy = 0; gy < 5; gy += 1) {
        if ((gx + gy) % 2 === 0) ctx.fillRect(gx * 160, gy * 144, 160, 144);
      }
    }
    // A sandy infield patch and a few palm dots, for a track you remember.
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath();
    ctx.ellipse(640, 350, 150, 80, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f7a3d';
    for (const [x, y] of [[300, 620], [1080, 120], [180, 120], [1120, 620], [520, 90]]) {
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 18, 10, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawTrack(track, pads) {
    const pts = track.points;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.road;
    ctx.lineWidth = ROAD_HALF * 2;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.roadEdge;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.road;
    ctx.lineWidth = ROAD_HALF * 2 - 10;
    ctx.stroke();
    // Centre dashes.
    ctx.strokeStyle = PALETTE.roadLine;
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 30]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Red-white curb dashes on the outside of the tight hairpin.
    ctx.save();
    ctx.strokeStyle = PALETTE.curbRed;
    ctx.lineWidth = 6;
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.moveTo(pts[300].x, pts[300].y);
    for (let i = 301; i < 360; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.restore();
    // The finish line: a chequered band across the road at the top straight.
    const f = track.finish;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    for (let r = -2; r < 2; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? PALETTE.finishLight : PALETTE.finishDark;
        ctx.fillRect(c * 14 - 56, r * 14, 14, 14);
      }
    }
    ctx.restore();
    // Golden banana boost pads.
    for (const pad of pads) {
      if (pad.taken > 0) continue;
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.angle);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath(); ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5a00';
      ctx.fillRect(24, -3, 8, 6);
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawCar(x, y, angle, color, name, isPlayer, drifting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (drifting) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-22, 10, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-26, -8, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#1c1e24';
    ctx.fillRect(-14, -13, 10, 5);
    ctx.fillRect(-14, 8, 10, 5);
    ctx.fillRect(8, -13, 10, 5);
    ctx.fillRect(8, 8, 10, 5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-20, -11, 40, 22, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,30,50,0.85)';
    ctx.beginPath(); ctx.roundRect(-2, -8, 12, 16, 4); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(16, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, -4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, 4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (name) {
      ctx.fillStyle = isPlayer ? '#fff' : 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(name, x, y - 20);
    }
  }

  function drawMinimap(track, cars) {
    const w = 190;
    const h = 106;
    const x0 = FIELD.width - w - 16;
    const y0 = FIELD.height - h - 16;
    panel(x0, y0, w, h);
    const sx = w / FIELD.width;
    const sy = h / FIELD.height;
    ctx.strokeStyle = '#cfd6e2';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(track.points[0].x * sx + x0, track.points[0].y * sy + y0);
    for (const p of track.points) ctx.lineTo(p.x * sx + x0, p.y * sy + y0);
    ctx.closePath();
    ctx.stroke();
    for (const car of cars) {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.arc(car.x * sx + x0, car.y * sy + y0, car.isPlayer ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(state) {
    const { player, rivals, raceMs, position, countdown } = state;
    panel(16, 14, 250, 64);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('LAP', 30, 36);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText(`${Math.min(player.lap, RACE.laps)} / ${RACE.laps}`, 78, 44);
    panel(282, 14, 210, 64);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('SPEED', 296, 36);
    ctx.fillStyle = player.boost > 0 ? PALETTE.gold : PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText(`${Math.round(Math.abs(player.speed) * 0.55)}`, 366, 44);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('km/h', 436, 42);
    panel(508, 14, 250, 64);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('POSITION', 522, 36);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText(`${position}${position === 1 ? 'st' : position === 2 ? 'nd' : position === 3 ? 'rd' : 'th'}`, 622, 44);
    panel(772, 14, 190, 64);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('TIME', 786, 36);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(formatMs(raceMs), 842, 42);
    if (player.offRoad) {
      ctx.fillStyle = '#ffb020';
      ctx.font = 'bold 20px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('OFF ROAD — SLOW!', FIELD.width / 2, 118);
    }
    if (player.boost > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 22px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('🍌 BANANA BOOST!', FIELD.width / 2, 150);
    }
    if (countdown !== null && countdown > 0) {
      ctx.fillStyle = 'rgba(17,20,27,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 150px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(String(countdown), FIELD.width / 2, FIELD.height / 2 + 50);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(17,20,27,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 84px ' + FONT;
    ctx.fillText('🍌 BANANA SPEEDWAY', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText('3 laps. 4 cars. One banana-shaped track.', FIELD.width / 2, 310);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '20px ' + FONT;
    ctx.fillText('↑ accelerate · ↓ brake · ← → steer · golden bananas boost · P pause', FIELD.width / 2, 356);
    ctx.fillText('Beat Pip, Zed and Moss. Brake early for the hairpin!', FIELD.width / 2, 390);
    if (best) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 22px ' + FONT;
      ctx.fillText(`Best race: ${formatMs(best)}`, FIELD.width / 2, 436);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText('Press SPACE or click to start', FIELD.width / 2, 500);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(17,20,27,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('PAUSED', FIELD.width / 2, 350);
    ctx.font = '22px ' + FONT;
    ctx.fillText('Press P or SPACE to keep racing', FIELD.width / 2, 400);
  }

  function drawOver(state, order, best) {
    ctx.fillStyle = 'rgba(17,20,27,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const playerPlace = order.indexOf(state.player) + 1;
    ctx.fillStyle = playerPlace === 1 ? PALETTE.gold : PALETTE.text;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText(playerPlace === 1 ? '🏆 YOU WIN!' : `FINISHED ${playerPlace}${playerPlace === 2 ? 'nd' : playerPlace === 3 ? 'rd' : 'th'}`, FIELD.width / 2, 200);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText(`Race time ${formatMs(state.player.finishMs)}`, FIELD.width / 2, 252);
    order.forEach((car, i) => {
      ctx.fillStyle = car === state.player ? PALETTE.gold : PALETTE.text;
      ctx.font = '22px ' + FONT;
      const time = car.finishMs ? formatMs(car.finishMs) : '—';
      ctx.fillText(`${i + 1}. ${car.name}  ·  ${time}`, FIELD.width / 2, 300 + i * 34);
    });
    if (best) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 20px ' + FONT;
      ctx.fillText(`Best race: ${formatMs(best)}`, FIELD.width / 2, 470);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '20px ' + FONT;
    ctx.fillText('Press R or SPACE to race again', FIELD.width / 2, 510);
  }

  return {
    /** Paint one frame: `state` carries track, cars, screen and timings. */
    draw(state, screen, best) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#11141b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      drawGrass();
      drawTrack(state.track, state.pads);
      const cars = [
        ...state.rivals.map((r) => ({ ...r, isPlayer: false })),
        { ...state.player, isPlayer: true },
      ];
      for (const car of cars) {
        drawCar(car.x, car.y, car.angle, car.color, car.name, car.isPlayer, car.drifting);
      }
      drawMinimap(state.track, cars);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) { drawHud(state); drawPaused(); }
      else if (screen === SCREEN_OVER) drawOver(state, state.order, best);
      else drawHud(state);
    },
  };
}
