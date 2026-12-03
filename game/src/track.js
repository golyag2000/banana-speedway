// Banana Speedway's track: a closed loop built from control points with a
// Catmull-Rom spline, sampled into a dense centreline. Everything about
// position on the track — progress, distance from the road, the racing
// line, the finish line — comes from that centreline.

/** Control points of the loop, in logical-field coordinates. The shape is a
 *  banana-curved oval with a kink: a fast top straight, a tight hairpin at
 *  the bottom right, and a sweeping left-hand bend. */
const CONTROL = [
  [640, 104], [905, 118], [1108, 238], [1092, 452], [905, 556],
  [782, 448], [648, 566], [402, 592], [196, 472], [158, 262], [348, 132],
];

/** Half the road width, in pixels. */
export const ROAD_HALF = 58;

/** How many centreline samples the spline is cut into. */
const SAMPLES = 560;

/** One centreline sample: position, heading, and distance along the loop. */
function sampleSpline(points, count) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * n;
    const seg = Math.floor(t) % n;
    const f = t - Math.floor(t);
    const p0 = points[(seg - 1 + n) % n];
    const p1 = points[seg];
    const p2 = points[(seg + 1) % n];
    const p3 = points[(seg + 2) % n];
    const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * f
      + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * f * f
      + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * f * f * f);
    const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * f
      + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * f * f
      + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * f * f * f);
    out.push({ x, y, angle: 0, dist: 0 });
  }
  for (let i = 0; i < count; i += 1) {
    const a = out[i];
    const b = out[(i + 1) % count];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    a.dist = i === 0 ? 0 : out[i - 1].dist + Math.hypot(b.x - a.x, b.y - a.y);
  }
  // Fix the last sample's distance so the loop length is the full perimeter.
  const total = out[count - 1].dist + Math.hypot(out[0].x - out[count - 1].x, out[0].y - out[count - 1].y);
  return { points: out, length: total };
}

/** The track: centreline samples, total length, and the finish line. */
export function createTrack() {
  const { points, length } = sampleSpline(CONTROL, SAMPLES);
  // The finish line sits on the top straight, at the first sample.
  const finish = points[0];
  return {
    points,
    length,
    count: SAMPLES,
    finish: { x: finish.x, y: finish.y, angle: finish.angle },
    /** Point on the centreline at progress `s` (0..length), with heading. */
    at(s) {
      const wrapped = ((s % length) + length) % length;
      const idx = Math.floor((wrapped / length) * SAMPLES) % SAMPLES;
      return points[idx];
    },
    /** Signed distance from (x, y) to the centreline, and progress along it. */
    nearest(x, y) {
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < SAMPLES; i += 1) {
        const p = points[i];
        const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
        if (d < bestD) { bestD = d; best = i; }
      }
      const p = points[best];
      const nx = Math.cos(p.angle + Math.PI / 2);
      const ny = Math.sin(p.angle + Math.PI / 2);
      const lateral = (x - p.x) * nx + (y - p.y) * ny;
      return { index: best, dist: p.dist, lateral, off: Math.abs(lateral) > ROAD_HALF };
    },
    /** Curvature ahead of progress `s`: how sharply the road turns. */
    curvatureAhead(s, ahead) {
      const a = this.at(s).angle;
      const b = this.at(s + ahead).angle;
      let d = b - a;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      return d;
    },
  };
}

/** Boost pad positions: three golden bananas painted on the road. */
export function boostPads(track) {
  const fractions = [0.22, 0.52, 0.83];
  return fractions.map((f) => {
    const p = track.at(track.length * f);
    return { x: p.x, y: p.y, angle: p.angle, taken: 0 };
  });
}
