// How a sheet grows that is laid at its edge.
//
// Row after row is laid against the one before it, and what is laid stays where it is. Each row is longer than the last by a rate of its own
// day: L = L0 · e^(k·r). At first that only lets the sheet open, as a fan does. Once it has opened as far as there is room, there is more edge
// than there is way for it: so it has to go to and fro. A row that is so much longer than its way is laid as a river lays its bends: its
// direction swings evenly to one side and the other, and how far it swings follows from how much too long it is (their ratio is a Bessel
// function of that angle). When the large folds are full, smaller ones begin on them, and still smaller ones on these.

import { chance, clamp, mix, smooth } from './sim.ts';

export type V3 = [number, number, number];
/** One row: its day, how far it goes on from the one before, how much longer it is laid for each unit of that way, how far it turns up to the front there (radians), and which way it is carried */
export interface Row { day: number; on: number; k: number; curl: number; drift: V3 }
export interface Sheet {
  rows: number; cols: number; /** x, y, z by row and column */ P: Float32Array;
  /** by row: its day, how far out it lies, and how long it is with all its folds */ day: Float32Array; far: Float32Array; long: Float32Array;
  /** the columns on which its largest folds have their ridges, from one side to the other */ ridges: number[];
}
export interface Laying {
  /** the line that it starts from, evenly; which way is out from it, and which way is to its front */ base: V3[]; out: V3; front: V3;
  /** how far its rays can open to either end, in radians from straight out */ open: [number, number];
  rows: Row[]; cols: number; seed: number; /** how wide its largest folds are */ wave: number; /** how far a fold may swing, of each size */ swing?: [number, number, number];
}

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: ArrayLike<number>, b: ArrayLike<number>): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: ArrayLike<number>): V3 => { const l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** the mean of cos(a·sin x) over a whole turn: by so much a line gets on whose direction swings by that angle; and back from that to the angle */
const J0 = (a: number): number => { let s = 1, t = 1; const q = a * a / 4; for (let k = 1; k < 16; k++) { t *= -q / (k * k); s += t; } return s; };
const swings = (part: number): number => { let a = 0, b = 2.2; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (J0(m) > part) a = m; else b = m; } return (a + b) / 2; };

/** how much further a fold can swing for each unit that the sheet comes on (radians) */
const DEEPER = 3.6;
export function sheetOf(o: Laying): Sheet {
  const { cols, base } = o, rows = o.rows.length + 1, n = base.length, P = new Float32Array(rows * cols * 3), day = new Float32Array(rows), far = new Float32Array(rows), long = new Float32Array(rows), rnd = chance(1 + o.seed * 7919), most = o.swing ?? [1.75, 0.62, 0];
  const along = unit([0, 1, 2].map((c) => base[n - 1][c] - base[0][c])), E = base.map((p) => p.slice() as V3), way = base.map(() => o.out.slice() as V3), wind: V3 = [0, 0, 0]; let turned = 0;
  let b = 0; for (let i = 1; i < n; i++) b += Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1], base[i][2] - base[i - 1][2]);
  // (how many large folds there will be is known from its whole edge: they begin where it is still short, all of them at once, and lie as unevenly as chance has it)
  const reach = o.rows.reduce((s, r) => s + r.on, 0), wide = o.open[0] + o.open[1], m1 = Math.max(1.5, (b + 0.8 * reach * wide) / o.wave), many = [m1, m1 * 2.38, m1 * 5.3], phase = many.map(() => 2 * Math.PI * rnd()), sway = [0, 1, 2, 3].map(() => [2 * Math.PI * rnd(), (rnd() - 0.5) * 0.55]), hold = [0, 1, 2].map(() => 2 * Math.PI * rnd());
  const warp = (u: number) => { let w = u; sway.forEach(([f, a], k) => { w += a / (k + 1) / m1 * (Math.sin(f + 2 * Math.PI * (k + 1) * u) - Math.sin(f)); }); return w; }, W = Float64Array.from({ length: cols }, (_, c) => warp(c / (cols - 1)));
  const arc = new Float64Array(n), X = new Float64Array(cols), Z = new Float64Array(cols), swung = [0, 0, 0], put = (r: number, L: number, on: number) => {
    // (the way there is, as long as it is, and which way is to the front along it)
    arc[0] = 0; for (let i = 1; i < n; i++) arc[i] = arc[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1], E[i][2] - E[i - 1][2]); const room = arc[n - 1], over = Math.max(1, L / room), /* (it is known at a few places only. Between those it goes on smoothly, and so does the way that it faces: else there would be a tooth in its edge at every one of them, wherever a fold stands far out) */ goes = E.map((_, i) => { const p = E[Math.max(0, i - 1)], q = E[Math.min(n - 1, i + 1)], k = Math.min(n - 1, i + 1) - Math.max(0, i - 1); return [0, 1, 2].map((c) => (q[c] - p[c]) / k) as V3; });
    // (what is too long is taken up by the largest folds first)
    let part = 1 / over; const a = [0, 0, 0]; for (let k = 0; k < 3; k++) { const least = J0(most[k]), q = k === 2 ? Math.max(part, least) : Math.max(part, least + (1 - least) * 0.18 * smooth(1, least, part)); a[k] = swings(clamp(q, least, 1)); part = Math.min(1, part / q); }
    // (no fold is there all at once: it gets deeper row by row, and only so fast)
    for (let k = 0; k < 3; k++) a[k] = swung[k] += clamp(a[k] - swung[k], -DEEPER * on, DEEPER * on / (1 + 0.4 * k));
    const ds = 1 / (cols - 1); X[0] = Z[0] = 0; for (let c = 1; c < cols; c++) {
      const u = (c - 0.5) * ds, w = (W[c - 1] + W[c]) / 2, edge = Math.sin(Math.PI * u) ** 0.75; let t = 0; for (let k = 0; k < 3; k++) t += a[k] * (k ? 0.72 + 0.28 * Math.sin(hold[k] + 2 * Math.PI * (k + 1) * u) : 1) * Math.sin(2 * Math.PI * many[k] * w + phase[k]); t *= edge;
      X[c] = X[c - 1] + Math.cos(t); Z[c] = Z[c - 1] + Math.sin(t);
    }
    const all = X[cols - 1], scale = L * ds, tilt = Z[cols - 1] / all; let mean = 0; for (let c = 0; c < cols; c++) { Z[c] -= tilt * X[c]; mean += Z[c] / cols; } let i = 0;
    for (let c = 0; c < cols; c++) {
      const s = X[c] / all * room; let at = clamp(s, 0, room); while (i < n - 2 && arc[i + 1] < at) i++; while (i > 0 && arc[i] > at) i--; const f = clamp((at - arc[i]) / (arc[i + 1] - arc[i] || 1)), T = unit([0, 1, 2].map((q) => mix(goes[i][q], goes[i + 1][q], f))), D = unit([0, 1, 2].map((q) => mix(way[i][q], way[i + 1][q], f))), N = unit(cross(D, T)), side = dot(N, o.front) * dot(cross(o.out, along), o.front) < 0 ? -1 : 1, z = (Z[c] - mean * smooth(0, 0.2, Math.min(c, cols - 1 - c) * ds)) * scale * side, q = (r * cols + c) * 3; at = s;
      const h = f * f * (3 - 2 * f), g0 = f * (1 - f) * (1 - f), g1 = f * f * (1 - f); for (let k = 0; k < 3; k++) P[q + k] = E[i][k] + (E[i + 1][k] - E[i][k]) * h + goes[i][k] * g0 - goes[i + 1][k] * g1 + N[k] * z;
    }
    long[r] = L;
  };
  let L = b, out = 0; day[0] = o.rows[0].day - (o.rows.length > 1 ? o.rows[1].day - o.rows[0].day : 0.5); put(0, L, 0); // (its root is there before its first row is, by as much as one row takes: so it comes out from there, and does not stand there at once)
  o.rows.forEach((row, r) => {
    out += row.on; L *= Math.exp(row.k * row.on); turned += row.curl * row.on; for (let k = 0; k < 3; k++) wind[k] += row.drift[k] * row.on;
    // (it opens as fast as its edge gets longer, until its rays stand as far apart as they can)
    const now = Math.min(1, (L - b) / Math.max(1e-6, out * wide)), soft = 1 - Math.log(1 + Math.exp((1 - now * 1.15) * 7)) / Math.log(1 + Math.exp(7));
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), f = mix(-o.open[0], o.open[1], u) * soft, flat: V3 = [0, 1, 2].map((q) => o.out[q] * Math.cos(f) + along[q] * Math.sin(f)) as V3, c = Math.cos(turned), s = Math.sin(turned); way[i] = unit([0, 1, 2].map((q) => flat[q] * c + o.front[q] * s + wind[q]));
      const slow = Math.sin(Math.PI * clamp(u, 0.0005, 0.9995)) ** 0.5 * (1 + 0.20 * Math.sin(2 * Math.PI * 1.55 * u + phase[1]) + 0.08 * Math.sin(2 * Math.PI * 3.7 * u + phase[2])); for (let q = 0; q < 3; q++) E[i][q] += way[i][q] * row.on * slow; // (it is a round lobe: toward its two ends it comes on ever more slowly, and at the very ends not at all)
    }
    // (an edge has no corners: each place of it is drawn a little toward those beside it)
    for (let pass = 0; pass < 2; pass++) { let was = E[0].slice() as V3; for (let i = 1; i < n - 1; i++) { const here = E[i].slice() as V3; for (let q = 0; q < 3; q++) E[i][q] += 0.24 * (was[q] + E[i + 1][q] - 2 * here[q]); was = here; } }
    day[r + 1] = row.day; far[r + 1] = out; put(r + 1, L, row.on);
  });
  // (a ridge is where its direction has come back to straight on: there it lies highest, or deepest)
  const ridges: number[] = []; for (let c = 1; c < cols; c++) { const a = Math.sin(2 * Math.PI * many[0] * W[c - 1] + phase[0]), d = Math.sin(2 * Math.PI * many[0] * W[c] + phase[0]); if (a * d <= 0) ridges.push(c - (Math.abs(a) < Math.abs(d) ? 1 : 0)); }
  return { rows, cols, P, day, far, long, ridges };
}
