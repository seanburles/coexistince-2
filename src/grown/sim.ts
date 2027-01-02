// How a grown body grows.
//
// It is not modelled and then cut full of holes. It is a living skin of cells, one cell to a pore, and it grows:
//
//   strands   threads of living tissue push outward from inside, each from a day of its own. They are what makes the points
//   skin      a sheet of cells is stretched over them, as a tent is over its poles: it pulls itself tight, and hangs in
//             curves from point to point. Where it is stretched its cells grow too large, and divide in two. The wall
//             between two cells is a thread of the skeleton, so the oldest walls are the thickest, and no two pores are the same
//   silica    it hardens from behind. What has set never moves again; only the living end and the points are soft
//
// Every day is made from that day's readings and the days before it, and from nothing that comes after. Chance is
// settled by the seed, the same way each time.

import { lying } from './laid.ts';
import type { Build, Mouth, Start } from './plans.ts';
import { isRaw, rawGrown } from './rawbody.ts';
import type { Trunk } from './trunk.ts';

export interface Reading { date: string; water: number; flow: number; air: number; snow: number; rain: number; wet: number; wind: number; u: number; v: number; quakes: number; magnitude: number }

/** What of a kind of body is settled by hand, and not by its readings. */
export interface Habit {
  seed: number;
  /** how large a pore can grow, across, before it divides; and how unlike one another they are */
  pore: number; unlike: number;
  /** on a point: how large a cell can be for the room it has there, and how many times longer than it is wide */
  close: number; drawn: number;
  /** how far the wind has to run, in km/h summed day by day, before points begin again */
  run: number;
  /** how long its points are, how hard they bend toward the living end as they go, and how far the wind carries them along */
  reach: number; bend: number; drift: number;
  /** the point it stands on: how long, and how broad */
  tail: number; foot: number;
  /** how full the skin is blown: nothing for a tent, more for a bubble */
  full: number;
  /** how fast the skin draws itself tight */
  tight: number;
  /** how large the living mass inside is, how fast the living end climbs, how broad a point is where it leaves it, and how stout it is for its length */
  mass: number; climb: number; root: number; limb: number;
  /** how far out along a point the body is drawn, before the point stands free: more of it, and the skin hangs between the points as a tent does. And how much of a point is a bare needle */
  flare: number; needle: number;
  /** by how much more of them than the wind asks for its points come at once, along the row 1, 2, 3, 5 (and half a step more is a step more for every other lot); what part of them is never begun; and how far round each lot is turned from the last, in degrees */
  crowd?: number; fewer?: number; turn?: number;
  /** how far from its axis its first points lean, in degrees, and how much less they do with every day; and how far from it they lean in the end, and how much further in the cold */
  lean?: [number, number]; open?: [number, number];
  /** how many points it can feed at once: none is begun while so many still grow */
  feeds?: number;
  /** whether chance is dealt to its points apart from its pores: then a change to the one leaves the other as it was */
  steady?: boolean;
  /** how stout the threads of its skeleton are, against what its days make them: 1 leaves them as they are */
  bone?: number;
  /** what it is like, if it is one that lies on its side (see laid.ts). Left out, it is one of points */
  build?: Build;
}
/** Another body that stands near while it grows: which way that is, as this one lies in itself; and by day how far it is drawn to it, from one to nothing, or shrinks from it, down to less one */
export interface Beside { way: number[]; pull: number[]; /** and how much it has had of it by then, or has given it (course.ts) */ fed?: number[] }

export interface Strand { born: number; /** x, y, z and thickness, node by node, and the day each was laid */ path: number[]; laid: number[]; /** its end, and the way that goes; and a little behind it the cell at which the skin ends: what stands out of that is a needle, too fine for pores */ p: number[]; d: number[]; tip: number; q: number[]; /** at which of its nodes that is, and which way is round to the side there */ at: number; side: number[]; long: number; bend: number; /** the way out from the axis where it began, and how far from the axis it comes to lean, as a sine and a cosine */ out: number[]; end: number[]; length: number; /** how broad it is where it begins, over how long a way that is lost, and how stout it is beyond */ root: number; flare: number; limb: number; ring: number; vigour: number; /** how fast its end is going, a day; nothing once it has stopped */ speed: number; /** an arm (see plans.ts) */ arm?: Start['arm'] }
export interface Skin {
  /** by cell: where it is, when it was born, of which cell, how far it has set, how large it is let grow */
  x: Float64Array; born: Float32Array; parent: Int32Array; set: Float32Array; tformed: Float32Array; want: Float32Array; dead: Uint8Array;
  ring: number[][]; count: number;
}
export interface Mass { path: number[]; laid: number[] }
/** how it all stood at one moment: its cells, how far each had set and who was beside whom; and of each strand its end, where its skin ended, and at which node */
export interface Moment { day: number; count: number; x: Float32Array; set: Float32Array; ring: number[][]; ends: { p: number[]; q: number[]; at: number }[] }
export interface Grown { skin: Skin; strands: Strand[]; mass: Mass; days: Day[]; moments: Moment[]; quakes: { day: number; magnitude: number }[]; /** how stout its skeleton is (see `Habit`), where that is not as its days make it */ bone?: number; /** what it is like, if it is one that lies on its side; the wide openings that this leaves it; and its slices (see trunk.ts) */ build?: Build; mouths?: Mouth[]; trunk?: Trunk }
/** a day's readings, each from nothing to one between fixed ends: never measured against days that are still to come. (`blow` is the wind as it is, in km/h. `moist`: how damp the air was, or where that is not known, how much of what the air could have taken in these days had fallen: nothing in a drought, one in the rain. `acid`: how sour the water there is, up to one, or how full of lime, down to less one) */
export interface Day { warm: number; flow: number; cold: number; wet: number; wind: number; wx: number; wz: number; quake: number; blow?: number; moist?: number; acid?: number; own?: number; /** what fell, in millimetres */ mm?: number; /** how warm it was in what it lives in, in degrees: in the sea, in its river, or in the air */ heat?: number; /** and on how many days it rained hard, where some days are taken together (laid.ts) */ hard?: number }

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const chance = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** a value that wanders smoothly through space, from nothing to one */
export function wander(x: number, y: number, z: number, k: number): number {
  const h = (i: number, j: number, l: number) => { let q = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(l, 2147483647) ^ Math.imul(k, 1274126177); q = Math.imul(q ^ (q >>> 13), 1274126177); q ^= q >>> 16; q = Math.imul(q, 2246822519); q ^= q >>> 13; return (q >>> 0) / 4294967296; };
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), u = s(x - X), v = s(y - Y), w = s(z - Z);
  return mix(mix(mix(h(X, Y, Z), h(X + 1, Y, Z), u), mix(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), mix(mix(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), mix(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w);
}

/** The same for one body: every one of them has its own, or all would be coarse in the same places and fine in the same places. (Those that were not dealt any share one) */
export const ownWander = (lot = 0): typeof wander => (lot ? (x, y, z, k) => wander(x + 3.17 * lot, y + 1.31 * lot, z - 2.23 * lot, k) : wander);

export const readings = (all: Reading[]): Day[] => all.map((r) => ({
  warm: clamp((r.water - 4) / 20), flow: clamp((r.flow - 5.5) / 8), cold: clamp((4 - r.air) / 24), wet: clamp(r.wet / 18),
  wind: clamp(r.wind / 32), wx: r.u / 32, wz: -r.v / 32, quake: r.magnitude || 0, blow: r.wind,
}));

const unit = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** a whole turn parted in the golden ratio: the way a plant sets one leaf after another */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** how many points can come at once: one, or as many as leaves stand at a time on a stem */
const LOTS = [1, 2, 3, 5];
/** steps to a day */
const STEPS = 48;
/** how far a point bends for another body that stands near, how far the living end leans for it, and how much longer than the others a point grows that goes its way */
const DRAWN = { point: 1.5, end: 0.12, long: 0.5 };
/** the finest a strand is, how far off it the skin stands, and the narrowest tube of skin there can be */
const FINE = 0.0012, SKIN = 0.0042, HUG = 0.0088;
/** how broad a strand stands at one of its nodes on a day on which its skin ends at the node `at` */
const broadOf = (s: Pick<Strand, 'path' | 'laid'>, k: number, t: number, at: number) => FINE + (s.path[k * 4 + 3] - FINE) * smooth(-0.3, 2.8, t - s.laid[k]) * smooth(-2, 17, at - k);
/** how far off a strand its skin stands on a day, between two of its nodes */
export const stands = (s: Pick<Strand, 'path' | 'laid'>, k: number, f: number, t: number, at: number) => Math.max(HUG, mix(broadOf(s, k, t, at), (k + 1) * 4 < s.path.length ? broadOf(s, k + 1, t, at) : FINE, f) + SKIN);
/** How far from a strand its skin stands on a day, at the least: `p` is where it ended then, and `at` the node at which its skin did. It gives how far a place is to be moved away from it for that, and which way (x, y, z, in `to`); nothing where it stands far enough */
export function clear(s: Strand, t: number, p: ArrayLike<number>, at: number, x: number, y: number, z: number, to: number[]): number {
  const P = s.path, n = P.length / 4; let near = 9, g = 4, w = 0, end = false, dx = 0, dy = 0, dz = 0; for (let k = 4; k < n && (k < 8 || s.laid[k] <= t); k++) {
    const a = k * 4, last = k + 1 >= n || (k > 6 && s.laid[k + 1] > t), ux = (last ? p[0] : P[a + 4]) - P[a], uy = (last ? p[1] : P[a + 5]) - P[a + 1], uz = (last ? p[2] : P[a + 6]) - P[a + 2], rx = x - P[a], ry = y - P[a + 1], rz = z - P[a + 2], m = (rx * ux + ry * uy + rz * uz) / (ux * ux + uy * uy + uz * uz + 1e-12), f = m < 0 ? 0 : m > 1 ? 1 : m, ex = rx - ux * f, ey = ry - uy * f, ez = rz - uz * f, e = ex * ex + ey * ey + ez * ez;
    if (e < near) { near = e; g = k; w = f; end = last; dx = ex; dy = ey; dz = ez; } }
  near = Math.sqrt(near); if (near < 1e-5) return 0; const much = Math.max(HUG, mix(broadOf(s, g, t, at), end ? FINE : broadOf(s, g + 1, t, at), w) + SKIN) - near; if (much <= 0) return 0; to[0] = dx / near; to[1] = dy / near; to[2] = dz / near; return much;
}
/** how far off what lives in it the wall stands */
const OFF = 0.045;
/** how fast a point goes at an age (in days), and how much of its way it still has before it: by its own vigour, whatever the days will bring */
const pacing = (age: number) => smooth(0, 1.2, age) * Math.exp(-Math.pow(age / 7.5, 2.2));
const LEFT = (() => { const a = new Float32Array(162); let s = 0; for (let i = 160; i >= 0; i--) a[i] = s += pacing(i / 10); return a.map((v) => v / s); })();
/** how many days it would take at full speed to go all of its way */
const WHOLE = (() => { let s = 0; for (let i = 0; i < 160; i++) s += pacing(i / 10) / 10; return s; })();
const left = (age: number) => { const i = clamp(age, 0, 16) * 10, k = Math.floor(i); return mix(LEFT[k], LEFT[k + 1], i - k); };

/** its skin just as it stands: a corner to each cell */
export interface Bud { pos: Float32Array; nor: Float32Array; index: Uint16Array | Uint32Array }

/** `heard` is told four times a day how far it is, and can ask how its skin stands just then */
export function grow(days: Day[], habit: Habit, keepEvery = 0, heard?: (day: number, cells: number, bud: () => Bud) => void, beside?: Beside): Grown {
  if (isRaw(habit.build)) return rawGrown(days, habit);
  const wander = ownWander(habit.build?.lot);
  const nd = days.length, rnd = chance(habit.seed), deal = habit.steady ? chance(habit.seed ^ 0x5bd1e995) : rnd, MOST = 26000, plan = habit.build ? lying(habit.build, chance(habit.seed ^ 0x2f6e2b1), days.length) : null, leans = habit.lean ?? [112, 2.9], opens = habit.open ?? [14, 40], round = habit.turn === undefined ? GOLDEN : habit.turn * Math.PI / 180;
  const near2 = beside?.way ?? [0, 0, 0], pulled = (t: number) => { if (!beside) return 0; const i = Math.min(nd - 1, Math.floor(t)); return mix(i ? beside.pull[i - 1] : 0, beside.pull[i], smooth(0, 0.7, t - i)); }, fedBy = (t: number) => { const f = beside?.fed; if (!f) return 0; const i = Math.min(nd - 1, Math.floor(t)); return mix(i ? f[i - 1] : 0, f[i], smooth(0, 1, t - i)); };
  // (a reading does not jump at midnight: it goes over from one day to the next, and never ahead of itself)
  const at = (t: number, k: 'flow' | 'wind' | 'cold' | 'wet' | 'wx' | 'wz' | 'moist' | 'own') => { const i = Math.min(nd - 1, Math.floor(t)), f = smooth(0, 0.5, t - i); return mix((i ? days[i - 1][k] : days[0][k]) ?? 0.5, days[i][k] ?? 0.5, f); };

  // --- the skin, as cells and who is beside whom, in order round each ---
  const x = new Float64Array(MOST * 3), nor = new Float64Array(MOST * 3), born = new Float32Array(MOST), parent = new Int32Array(MOST).fill(-1), set = new Float32Array(MOST), tformed = new Float32Array(MOST), want = new Float32Array(MOST), dead = new Uint8Array(MOST);
  const ring: number[][] = [];
  let count = 0;
  const isTip = new Uint8Array(MOST);
  const unlike = () => Math.exp((rnd() + rnd() + rnd() - 1.5) * 1.4 * habit.unlike);
  { // it begins as a small ball
    const g = (1 + Math.sqrt(5)) / 2;
    let v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit);
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let k = 0; k < 2; k++) {
      const mids = new Map<number, number>(), mid = (a: number, b: number) => { const key = Math.min(a, b) * 65536 + Math.max(a, b); let m = mids.get(key); if (m === undefined) { m = v.length; v.push(unit([v[a][0] + v[b][0], v[a][1] + v[b][1], v[a][2] + v[b][2]])); mids.set(key, m); } return m; };
      f = f.flatMap(([a, b, c]) => { const p = mid(a, b), q = mid(b, c), r = mid(c, a); return [[a, p, r], [b, q, p], [c, r, q], [p, q, r]]; });
    }
    const next: Map<number, number>[] = v.map(() => new Map());
    for (const [a, b, c] of f) { next[a].set(b, c); next[b].set(c, a); next[c].set(a, b); }
    v.forEach((p, i) => {
      for (let c = 0; c < 3; c++) x[i * 3 + c] = p[c] * (0.13 + 0.012 * (rnd() - 0.5)) * (plan ? plan.begins : 1);
      want[i] = unlike();
      const r = [next[i].keys().next().value as number]; for (;;) { const n = next[i].get(r[r.length - 1])!; if (n === r[0]) break; r.push(n); } ring.push(r);
    });
    count = v.length;
  }

  // --- what may be done to it: a cell divides, two that touch let go of each other, or one is swallowed ---
  const swap = (r: number[], a: number, b: number) => { r[r.indexOf(a)] = b; };
  const divide = (v: number, i: number, j: number): number => {
    const R = ring[v], a = R[i], b = R[j], w = count++, W = R.slice(i, j + 1), V = [...R.slice(j), ...R.slice(0, i + 1)];
    for (let k = i + 1; k < j; k++) swap(ring[R[k]], v, w);
    { const r = ring[a]; r.splice(r.indexOf(v), 0, w); }
    { const r = ring[b]; r.splice(r.indexOf(v) + 1, 0, w); }
    V.push(w); W.push(v); ring[v] = V; ring[w] = W;
    return w;
  };
  const letGo = (a: number, b: number): boolean => {
    const A = ring[a], B = ring[b], i = A.indexOf(b), n = A.length, c = A[(i + 1) % n], d = A[(i + n - 1) % n];
    if (n < 5 || B.length < 5 || (isTip[a] && n < 7) || (isTip[b] && B.length < 7) || ring[c].includes(d)) return false;
    A.splice(i, 1); B.splice(B.indexOf(a), 1);
    { const r = ring[c]; r.splice(r.indexOf(a) + 1, 0, d); }
    { const r = ring[d]; r.splice(r.indexOf(b) + 1, 0, c); }
    return true;
  };
  const swallow = (a: number, b: number): boolean => {
    const A = ring[a], B = ring[b], i = A.indexOf(b), n = A.length, c = A[(i + 1) % n], d = A[(i + n - 1) % n];
    let shared = 0; for (const q of A) if (B.includes(q)) shared++;
    if (shared !== 2 || ring[c].length < 5 || ring[d].length < 5 || n + B.length - 4 > 10) return false;
    const k = B.indexOf(a), more: number[] = []; for (let q = 2; q < B.length - 1; q++) more.push(B[(k + q) % B.length]);
    for (const q of more) swap(ring[q], b, a);
    ring[c].splice(ring[c].indexOf(b), 1); ring[d].splice(ring[d].indexOf(b), 1);
    A.splice(i, 1, ...more); ring[b] = []; dead[b] = 1;
    return true;
  };

  // --- what is inside it ---
  const strands: Strand[] = [], mass: Mass = { path: [0, 0, 0, 0.09], laid: [0] };
  let front = [0, 0, 0], axis = [0, 1, 0], wide = 0.09, run = 0, rings = 0, turn = 0, asked = 0; const crowd = habit.crowd ?? 0, missed: number[] = [];
  const begin = (t: number, u: number[], long: number, bend: number, which: number, end = 0, stout = 1, base = front, arm?: Start['arm']) => {
    // (it begins under the cell that stands furthest that way, and never out on another point; and only where all the skin about it is still soft: what has set could not follow it out, and would be torn)
    let best = -1, far = -1e9;
    for (let v = 0; v < count; v++) { if (dead[v] || set[v] > 0.6 || hold[v] > 0.15 || strands.some((s) => s.tip === v) || ring[v].some((r) => set[r] > 0.85 || ring[r].some((q) => set[q] > 0.97))) continue; const q = v * 3, dx = x[q] - base[0], dy = x[q + 1] - base[1], dz = x[q + 2] - base[2], f = dx * u[0] + dy * u[1] + dz * u[2], side = Math.hypot(dx - f * u[0], dy - f * u[1], dz - f * u[2]); if (f - 2.2 * side > far) { far = f - 2.2 * side; best = v; } }
    if (best < 0) return;
    const q = best * 3, p = [x[q], x[q + 1], x[q + 2]], l = Math.hypot(p[0] - base[0], p[1] - base[1], p[2] - base[2]) || 1, d = unit([0, 1, 2].map((c) => mix((p[c] - base[c]) / l, u[c], 0.6)));
    const path: number[] = [], laid: number[] = [], root = arm ? 0.55 * arm.thick : habit.root * stout * Math.min(1.25, 0.45 + 0.5 * long), limb = arm ? arm.thick : habit.limb * long, along = u[0] * axis[0] + u[1] * axis[1] + u[2] * axis[2];
    for (let k = 0; k < 8; k++) { const f = k / 7; path.push(mix(base[0], p[0], f), mix(base[1], p[1], f), mix(base[2], p[2], f), FINE + root + limb); laid.push(t); }
    strands.push({ born: t, path, laid, tip: best, d, p, q: p.slice(), at: 7, side: unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), long, bend, out: unit(u.map((v, c) => v - axis[c] * along)), end: [Math.sin(end * Math.PI / 180), Math.cos(end * Math.PI / 180)], length: 0, root, flare: arm ? 0.02 + 0.8 * arm.thick : habit.flare * stout * (0.075 + 0.055 * long), limb, ring: which, vigour: 0.88 + 0.24 * deal(), speed: 0.05, ...(arm ? { arm } : {}) });
  };

  const area = (v: number) => { const R = ring[v], n = R.length, o = v * 3; let s = 0; for (let k = 0; k < n; k++) { const a = R[k] * 3, b = R[(k + 1) % n] * 3, ax = x[a] - x[o], ay = x[a + 1] - x[o + 1], az = x[a + 2] - x[o + 2], bx = x[b] - x[o], by = x[b + 1] - x[o + 1], bz = x[b + 2] - x[o + 2]; s += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); } return s / 6; };
  // (on a point the cells are longer than they are wide, along the strand: `grain` is that way, and how much of a length is not counted along it)
  const grain = new Float32Array(MOST * 3), span = (a: number, b: number) => { const p = a * 3, q = b * 3, dx = x[p] - x[q], dy = x[p + 1] - x[q + 1], dz = x[p + 2] - x[q + 2], g = dx * grain[p] + dy * grain[p + 1] + dz * grain[p + 2]; return Math.sqrt(Math.max(1e-12, dx * dx + dy * dy + dz * dz - g * g)); };
  /** whether two cells stand on such different sides of the strand of `v` that a wall of theirs would have to go through it */
  const across = (v: number, p: number, q: number) => {
    const s = strands[by[v * 2]]; if (!s || !nigh[v]) return false; const P = s.path, g = Math.min(node[v * 2], P.length / 4 - 2) * 4, hx = P[g + 4] - P[g], hy = P[g + 5] - P[g + 1], hz = P[g + 6] - P[g + 2], l = Math.hypot(hx, hy, hz) || 1;
    const off = (o: number) => { const ex = x[o * 3] - P[g], ey = x[o * 3 + 1] - P[g + 1], ez = x[o * 3 + 2] - P[g + 2], u = (ex * hx + ey * hy + ez * hz) / (l * l); return [ex - hx * u, ey - hy * u, ez - hz * u]; }, a = off(p), b = off(q);
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < -0.12 * Math.hypot(a[0], a[1], a[2]) * Math.hypot(b[0], b[1], b[2]);
  };
  const way = [0, 0, 0, 0], stick = new Float32Array(plan ? MOST : 0), laid3 = new Float32Array(plan ? MOST * 3 : 0), near = new Float32Array(MOST).fill(9), busy = new Float32Array(MOST), ripe = new Float32Array(MOST), hold = new Float32Array(MOST), nigh = new Uint8Array(MOST), by = new Int16Array(MOST * 2).fill(-1), node = new Int16Array(MOST * 2);
  /** how broad a strand stands at one of its nodes by now: always fine where the skin ends, and thickening behind that for two days or three */
  const broad = (s: Strand, k: number, t: number) => broadOf(s, k, t, s.at);
  /** whether a node stands in the free part of its point, clear of the body and of the way it broadens into it */
  const free = (s: Strand, k: number) => smooth(0.8, 2.0, (k - 7) * 0.014 / s.flare);
  const moments: Moment[] = [], quakes: { day: number; magnitude: number }[] = [];
  const keep = (t: number) => { moments.push({ day: t, count, x: Float32Array.from(x.subarray(0, count * 3)), set: set.slice(0, count), ring: ring.slice(0, count).map((r) => r.slice()), ends: strands.map((s) => ({ p: s.p.slice(), q: s.q.slice(), at: s.at })) }); };

  const bud = (): Bud => {
    const own = new Int32Array(count).fill(-1); let n = 0, m = 0; for (let v = 0; v < count; v++) if (!dead[v]) { own[v] = n++; m += ring[v].length; }
    const pos = new Float32Array(n * 3), at = new Float32Array(n * 3), index = n < 65536 ? new Uint16Array(m) : new Uint32Array(m); let k = 0;
    for (let v = 0; v < count; v++) if (own[v] >= 0) { for (let c = 0; c < 3; c++) { pos[own[v] * 3 + c] = x[v * 3 + c]; at[own[v] * 3 + c] = nor[v * 3 + c]; } const R = ring[v]; for (let i = 0; i < R.length; i++) { const b = R[i], c = R[i + 1 < R.length ? i + 1 : 0]; if (v < b && v < c) { index[k++] = own[v]; index[k++] = own[b]; index[k++] = own[c]; } } }
    return { pos, nor: at, index: index.slice(0, k) };
  };
  const dt = 1 / STEPS, pore = habit.pore;
  for (let step = 0; step < nd * STEPS; step++) {
    const t = step * dt, pull = pulled(t), today = days[Math.floor(t)], flow = at(t, 'flow'), wind = at(t, 'wind'), cold = at(t, 'cold'), wet = at(t, 'wet'), wx = at(t, 'wx'), wz = at(t, 'wz');
    if (step % STEPS === 0 && today.quake > 0) quakes.push({ day: Math.floor(t), magnitude: today.quake });

    let starts: Start[] = [];
    if (plan) {
      const was = front.slice(); starts = plan.step({ t, dt, flow, wind, cold, wet, moist: at(t, 'moist'), wx, wz, own: at(t, 'own'), px: pull * near2[0], pz: pull * near2[2], fed: fedBy(t), day: today }); front = plan.front.slice(); wide = plan.wide; axis = plan.axis;
      // (its end goes forward as a cap, and takes the skin on it along: what is new comes up behind that, as on the end of a root)
      { const w = wide + OFF, go = front.map((v, c) => v - was[c]); for (let v = 0; v < count; v++) { if (dead[v] || set[v] >= 1) continue; const o = v * 3, a = x[o] - was[0], b = x[o + 1] - was[1], c = x[o + 2] - was[2], ahead = (a * axis[0] + b * axis[1] + c * axis[2]) / w; if (ahead < -0.4 || a * a + b * b + c * c > 2.6 * w * w) continue; const m = smooth(-0.4, 0.3, ahead) * (1 - smooth(0.45, 1, set[v])); x[o] += go[0] * m; x[o + 1] += go[1] * m; x[o + 2] += go[2] * m; } }
    } else {
    // the living end goes forward, leaning as the wind leans it; the river's flow swells it
    axis = unit([axis[0] + (wx * 0.10 + near2[0] * pull * DRAWN.end - axis[0] * 0.09) * dt, axis[1] + 0.05 * dt, axis[2] + (wz * 0.10 + near2[2] * pull * DRAWN.end - axis[2] * 0.09) * dt]);
    const pace = habit.climb * (0.013 + 0.011 * wind + 0.020 * flow) * smooth(0, 3, t);
    for (let c = 0; c < 3; c++) front[c] += axis[c] * pace * dt;
    const full = habit.mass * (0.075 + 0.155 * smooth(0, 10, t)) * (1 + 0.10 * flow) * mix(1, 0.50, smooth(13, 30, t));
    wide += (full - wide) * 0.5 * dt;
    { const m = mass.path, l = m.length - 4; if (Math.hypot(front[0] - m[l], front[1] - m[l + 1], front[2] - m[l + 2]) > 0.02) { m.push(...front, wide); mass.laid.push(t); } else { m[l + 3] = Math.max(m[l + 3], wide); } }
    }

    // Points begin again each time the wind has run far enough. How many at once is how hard it blew: one, two, three or five, as leaves stand
    // on a stem. They stand evenly round it, each turn a golden angle on from the last, so that none comes to stand over the one below
    run += days[Math.floor(t)].blow! * dt;
    for (const s of starts) begin(t, s.u, s.long, 0, -1, 0, 1, s.from, s.arm);
    if (!plan && step === Math.round(0.5 * STEPS)) { begin(t, axis.map((c) => -c), habit.tail * (0.8 + 0.5 * flow), 0, -1, 0, habit.foot); turn = Math.atan2(wz, wx); }
    if (!plan && run >= habit.run * (rings + 0.35) && t > 2) {
      const force = clamp(Math.hypot(wx, wz) * 0.5 + wind * 0.5), many = LOTS[clamp((wind < 0.35 ? 0 : wind < 0.60 ? 1 : wind < 0.80 ? 2 : 3) + Math.floor(crowd) + (((rings + 1) * 0.618034) % 1 < crowd - Math.floor(crowd) ? 1 : 0), 0, 3)], e1 = unit([1 - axis[0] * axis[0], -axis[0] * axis[1], -axis[0] * axis[2]]), e2 = cross(axis, e1), lee = Math.atan2(wx * e2[0] + wz * e2[2], wx * e1[0] + wz * e1[2]);
      // (what begins low on the body hangs, and what begins near its living end stands up, as the branches of a fir do; and as on a tree on a windy shore, what grows down the wind grows long, and what grows into it stays short)
      const lean = (leans[0] - leans[1] * t) * Math.PI / 180, end = opens[0] + opens[1] * cold;
      for (let k = 0; k < many; k++) {
        const a = turn + k / many * 2 * Math.PI + (deal() - 0.5) * 0.16, l = lean + (deal() - 0.5) * 0.14, down = Math.cos(a - lee), c = Math.cos(a) * Math.sin(l), s = Math.sin(a) * Math.sin(l), u = unit([0, 1, 2].map((q) => e1[q] * c + e2[q] * s + axis[q] * Math.cos(l)));
        if (habit.feeds && strands.filter((q) => q.speed > 0).length + missed.filter((q) => t - q < 9).length >= habit.feeds) continue;
        // (which of them are never begun goes by the golden ratio, so that they are missing evenly: and a chance is dealt to each of these too, or all the others would come out otherwise)
        if (habit.fewer && ((asked++ * 0.618034 + 0.3) % 1) < habit.fewer) { deal(); missed.push(t); continue; }
        begin(t, u, habit.reach * (0.35 + force) * (1 + 0.6 * down) * (1 + DRAWN.long * pull * (u[0] * near2[0] + u[1] * near2[1] + u[2] * near2[2])), habit.bend, rings, end);
      }
      turn += round; rings++;
    }
    // the points go outward, fast at first. The river drives them, and they bend toward the light end as they go, each as far as it does
    for (const s of strands) {
      const quick = s.arm?.pace ?? 1, age = quick * (t - s.born), v = s.vigour * s.long * quick * (s.arm ? (0.80 + 0.40 * flow) / WHOLE : 0.050 + 0.075 * flow + 0.045 * wind) * pacing(age);
      s.speed = v; if (age > 3 && v < 0.009) { s.speed = 0; continue; }
      const go = v * dt, d = s.d, aim = axis.map((c, i) => c * s.end[1] + s.out[i] * s.end[0]), up = d[0] * aim[0] + d[1] * aim[1] + d[2] * aim[2], k = s.bend * go / (0.5 * s.long) * (0.6 + 0.9 * (1 - left(age))); // (it bends all along its length, and the more the finer it gets, as a horn does)
      const e = [0, 1, 2].map((c) => d[c] + (aim[c] - up * d[c]) * k + (c === 0 ? wx : c === 2 ? wz : 0) * go * habit.drift * (s.arm ? 0.4 : 1) + near2[c] * pull * go * DRAWN.point + (wander(s.p[0] * 7, s.p[1] * 7, s.p[2] * 7, 31 + c) - 0.5) * go * 0.9);
      // (an arm turns evenly from the way it set out to the way it is to end, and the more the further out it is)
      if (s.arm) { const m = s.arm, a = mix(m.from, m.to, Math.pow(1 - left(age), 1.45)), w = [0, 1, 2].map((c) => m.out[c] * Math.cos(a) + m.along[c] * Math.sin(a)), f = 1 - Math.exp(-go * 26); for (let c = 0; c < 3; c++) e[c] = mix(e[c], w[c], f); }
      s.d = unit(e); s.length += go;
      for (let c = 0; c < 3; c++) s.p[c] += s.d[c] * go;
      // (where the body widens faster than the arm goes, the end of the arm is carried out on it. If it were overrun, one side of its skin would be pushed through to the other, and the arm would come to lie beside its own skin)
      if (plan && s.arm) { const h = plan.push(s.p[0], s.p[1], s.p[2], way) + 0.04; if (h > 0) { const m = Math.min(h, 0.004) * smooth(0, 0.6, age); for (let c = 0; c < 3; c++) s.p[c] += way[c] * m; } }
      const l = s.path.length - 4, w = FINE + s.limb * left(age) + s.root * Math.exp(-Math.pow(s.length / s.flare, 1.2));
      // (the skin follows a little way behind)
      { let back = Math.min(0.5 * s.length, s.arm ? 0.05 : (s.ring < 0 ? 0.6 / habit.foot : 1) * habit.needle * (0.050 + 0.032 * s.long)), a = s.p; s.q = s.p.slice(); s.at = l / 4; for (let i = l; i > 28; i -= 4) { const b = [s.path[i], s.path[i + 1], s.path[i + 2]], e = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (e >= back) { s.q = a.map((v, c) => mix(v, b[c], back / e)); s.at = i / 4; break; } back -= e; a = s.q = b; s.at = i / 4; } }
      if (Math.hypot(s.p[0] - s.path[l], s.p[1] - s.path[l + 1], s.p[2] - s.path[l + 2]) > 0.014) { s.path.push(s.p[0], s.p[1], s.p[2], w); s.laid.push(t); }
    }
    isTip.fill(0, 0, count); for (const s of strands) if (s.tip >= 0) isTip[s.tip] = 1;

    // --- the skin ---
    // how near each soft cell is to a strand, and how much is going on there (looked at a few times a day)
    // (the box that each strand lies in, and how stout it is at the most)
    const boxes = step % 6 ? [] : strands.map(({ path: P }) => { const B = [9, 9, 9, -9, -9, -9, 0]; for (let k = 0; k < P.length; k += 4) { for (let c = 0; c < 3; c++) { B[c] = Math.min(B[c], P[k + c]); B[c + 3] = Math.max(B[c + 3], P[k + c]); } B[6] = Math.max(B[6], P[k + 3]); } return B; });
    if (step % 6 === 0) for (let v = 0; v < count; v++) {
      if (dead[v] || set[v] >= 1) continue;
      const q = v * 3; let n = 9, n1 = 9, n2 = 9, b = 0; by[v * 2] = by[v * 2 + 1] = -1;
      for (let i = 0; i < strands.length; i++) {
        const s = strands[i], P = s.path, dT = Math.hypot(x[q] - s.q[0], x[q + 1] - s.q[1], x[q + 2] - s.q[2]), young = smooth(0, 0.024, s.speed);
        b = Math.max(b, Math.exp(-Math.pow(dT / 0.32, 2)) * young, Math.exp(-Math.pow(dT / 0.7, 2)) * Math.exp(-Math.pow((t - s.born) / 5, 4)));
        if (dT > s.length + 0.5) continue;
        // (one that lies too far off to be the first or the second of them is passed over)
        { const B = boxes[i], gx = Math.max(0, B[0] - x[q], x[q] - B[3]), gy = Math.max(0, B[1] - x[q + 1], x[q + 1] - B[4]), gz = Math.max(0, B[2] - x[q + 2], x[q + 2] - B[5]), far = Math.sqrt(gx * gx + gy * gy + gz * gz) - 1e-9; if (far > n && far - B[6] > n2) { n = Math.min(n, dT); if (s.speed > 0 && dT < 0.03 + 0) set[v] = Math.min(set[v], 0.30); continue; } }
        let e = 81, at = -1; for (let k = 0; k < P.length; k += 8) { const ex = x[q] - P[k], ey = x[q + 1] - P[k + 1], ez = x[q + 2] - P[k + 2], g = ex * ex + ey * ey + ez * ez; if (g < e) { e = g; at = k; } }
        if (at < 0) { e = 9; at = 0; } else { e = Math.hypot(x[q] - P[at], x[q + 1] - P[at + 1], x[q + 2] - P[at + 2]); at /= 4; }
        const reach = e - P[at * 4 + 3]; if (reach < n1) { n2 = n1; by[v * 2 + 1] = by[v * 2]; node[v * 2 + 1] = node[v * 2]; n1 = reach; by[v * 2] = i; node[v * 2] = at; } else if (reach < n2) { n2 = reach; by[v * 2 + 1] = i; node[v * 2 + 1] = at; }
        n = Math.min(n, e, dT);
        // (round an end that is still going, the skin is new and cannot have set)
        if (s.speed > 0 && dT < 0.03) set[v] = Math.min(set[v], 0.30);
      }
      const dF = Math.hypot(x[q] - front[0], x[q + 1] - front[1], x[q + 2] - front[2]);
      if (plan) b = Math.max(b, 1 - smooth(1.2, 2.6, t), plan.tender(x[q], x[q + 1], x[q + 2]));
      else b = Math.max(b, 1 - smooth(wide + 0.10, wide + 0.44, dF), 1 - smooth(4, 7, t));
      near[v] = plan ? Math.min(n, 0.45 * plan.girth(x[q], x[q + 1], x[q + 2])) : n; nigh[v] = by[v * 2] >= 0 && node[v * 2] > 4 && n1 < 0.08 ? 1 : 0;
      // a point hardens as soon as the strand in it has done thickening there, and not before
      { const s = strands[by[v * 2]], on = s ? (1 - smooth(0.03, 0.09, n1 - SKIN)) * free(s, node[v * 2]) : 0, age = s ? t - s.laid[node[v * 2]] : 9; hold[v] = s ? (1 - smooth(0.02, 0.07, n1 - SKIN)) * smooth(0.10, 0.5, (node[v * 2] - 7) * 0.014 / s.flare) : 0; ripe[v] = on * smooth(2.6, 3.4, age); busy[v] = Math.max(b, on * (1 - smooth(2.4, 3.0, age)));
        if (s) { const g = Math.min(node[v * 2], s.path.length / 4 - 2) * 4, h = [0, 1, 2].map((c) => s.path[g + 4 + c] - s.path[g + c]), l = Math.hypot(h[0], h[1], h[2]) || 1, k = mix(1, habit.drawn, hold[v]), m = Math.sqrt(1 - 1 / (k * k)) / l; for (let c = 0; c < 3; c++) grain[q + c] = h[c] * m; } else grain.fill(0, q, q + 3);
        if (plan) { stick[v] = plan.sticks(x[q], x[q + 1], x[q + 2], way); laid3.set([way[0], way[1], way[2]], q); }
        if (plan && hold[v] < 0.5) { const k = plan.grain(x[q], x[q + 1], x[q + 2], way), m = k > 1 ? Math.sqrt(1 - 1 / (k * k)) : 0; for (let c = 0; c < 3; c++) grain[q + c] = way[c] * m; } }
    }
    // it pulls itself tight, and is blown a little full; what has set does not move
    for (let v = 0; v < count; v++) {
      if (dead[v] || set[v] >= 1) continue;
      const o = v * 3, R = ring[v], n = R.length; let nx = 0, ny = 0, nz = 0, ax = 0, ay = 0, az = 0, len = 0, sum = 0;
      for (let k = 0; k < n; k++) {
        const a = R[k] * 3, b = R[(k + 1) % n] * 3, ex = x[a] - x[o], ey = x[a + 1] - x[o + 1], ez = x[a + 2] - x[o + 2], fx = x[b] - x[o], fy = x[b + 1] - x[o + 1], fz = x[b + 2] - x[o + 2];
        nx += ey * fz - ez * fy; ny += ez * fx - ex * fz; nz += ex * fy - ey * fx;
        const l = Math.hypot(ex, ey, ez); len += l; ax += ex; ay += ey; az += ez; sum++;
      }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
      if (isTip[v]) continue;
      ax /= sum; ay /= sum; az /= sum; len /= n;
      const soft = 1 - smooth(0.45, 1, set[v]), up = ax * nx + ay * ny + az * nz, // (one that can no longer divide is not blown any larger. And a long point is never blown full: it would swell at one end and stay thin at the other, as a long balloon does)
        blown = 0.5 * Math.min(len, pore * 2.5) ** 2 * habit.full * mix(0.2, 1, busy[v]) * smooth(0.07, 0.24, near[v]), wn = habit.tight * soft, wt = 0.32 * soft;
      const m = clamp(up + blown, -0.25 * len, 0.25 * len) * wn;
      let dx = (ax - up * nx) * wt + nx * m, dy = (ay - up * ny) * wt + ny * m, dz = (az - up * nz) * wt + nz * m;
      // (where it has been laid along a strand it sticks: a point grows at its end, where its cells are drawn out and divide, as a root hair does)
      if (hold[v] > 0.01) { const P = strands[by[v * 2]].path, g = Math.min(node[v * 2], P.length / 4 - 2) * 4, hx = P[g + 4] - P[g], hy = P[g + 5] - P[g + 1], hz = P[g + 6] - P[g + 2], w = (dx * hx + dy * hy + dz * hz) / (hx * hx + hy * hy + hz * hz + 1e-12) * hold[v] * 0.94; dx -= hx * w; dy -= hy * w; dz -= hz * w; }
      // (and so it is on the wall of what goes forward: that is laid where its living end passes, and is not drawn after it)
      if (plan && stick[v] > 0.01 && hold[v] < 0.5) { const w = (dx * laid3[o] + dy * laid3[o + 1] + dz * laid3[o + 2]) * stick[v]; dx -= laid3[o] * w; dy -= laid3[o + 1] * w; dz -= laid3[o + 2] * w; }
      x[o] += dx; x[o + 1] += dy; x[o + 2] += dz;
    }
    // it cannot pass through what is inside it
    for (let v = 0; v < count; v++) {
      if (dead[v] || set[v] >= 1 || isTip[v]) continue;
      const o = v * 3, soft = 1 - smooth(0.45, 1, set[v]); let deep = 0, gx = 0, gy = 0, gz = 0, cling = 0, off = 9, cx = 0, cy = 0, cz = 0;
      const M = mass.path;
      if (plan) { const h = plan.push(x[o], x[o + 1], x[o + 2], way); if (h > deep) { deep = h; gx = way[0]; gy = way[1]; gz = way[2]; } else if (way[3] > 0 && h < -0.002 && !nigh[v]) { const m = Math.min(-h, 0.02) * way[3] * 0.45 * soft; x[o] -= way[0] * m; x[o + 1] -= way[1] * m; x[o + 2] -= way[2] * m; } }
      else for (let k = Math.max(0, M.length - 4 * 34); k < M.length; k += 4) { const ex = x[o] - M[k], ey = x[o + 1] - M[k + 1], ez = x[o + 2] - M[k + 2], most = M[k + 3] + 0.045 - deep + 1e-9; if (ex * ex + ey * ey + ez * ez > most * most) continue; const e = Math.hypot(ex, ey, ez), h = M[k + 3] + 0.045 - e; if (h > deep) { deep = h; gx = ex / e; gy = ey / e; gz = ez / e; } }
      for (let i = 0; i < 2; i++) {
        const s = strands[by[v * 2 + i]]; if (!s) continue; const P = s.path, m = node[v * 2 + i], end = Math.min(P.length / 4, m + 6);
        for (let g = Math.max(0, m - 5); g < end; g++) { const k = g * 4, last = k + 4 >= P.length, qx = last ? s.p[0] : P[k + 4], qy = last ? s.p[1] : P[k + 5], qz = last ? s.p[2] : P[k + 6], ux = qx - P[k], uy = qy - P[k + 1], uz = qz - P[k + 2], L = ux * ux + uy * uy + uz * uz + 1e-12, f = clamp(((x[o] - P[k]) * ux + (x[o + 1] - P[k + 1]) * uy + (x[o + 2] - P[k + 2]) * uz) / L), ex = x[o] - P[k] - ux * f, ey = x[o + 1] - P[k + 1] - uy * f, ez = x[o + 2] - P[k + 2] - uz * f, away = Math.sqrt(ex * ex + ey * ey + ez * ez) - Math.max(HUG, (last ? P[k + 3] : Math.max(P[k + 3], P[k + 7])) + SKIN) - 2e-9; if (away > off && away > -deep) continue; // (it is too far off to count)
          const e = Math.hypot(ex, ey, ez) + 1e-9, h = Math.max(HUG, (last ? broad(s, g, t) : mix(broad(s, g, t), broad(s, g + 1, t), f)) + SKIN) - e; if (h > deep) { deep = h; gx = ex / e; gy = ey / e; gz = ez / e; }
          if (-h >= 0 && -h < off && !(last && f >= 1)) { const own = free(s, g) * (1 - smooth(0.02, 0.05, -h)); off = -h; cling = own; cx = ex / e; cy = ey / e; cz = ez / e; } }
      }
      // where a point has left the body behind, its skin clings to the strand all round: it would else be drawn off it, as a sleeve is drawn off a bent arm
      if (deep <= 0 && cling > 0) { const m = Math.min(off, 0.02) * cling * 0.5; x[o] -= cx * m * soft; x[o + 1] -= cy * m * soft; x[o + 2] -= cz * m * soft; }
      if (deep > 0) { const m = Math.min(deep, 0.02) * soft; x[o] += gx * m; x[o + 1] += gy * m; x[o + 2] += gz * m; }
    }
    // Nor can the walls between its cells: in a bend the skin is drawn across its strand, and would slip off it between two cells
    for (let v = 0; v < count; v++) {
      if (dead[v] || !nigh[v] || set[v] >= 1 || isTip[v]) continue; const s = strands[by[v * 2]], P = s.path, o = v * 3, R = ring[v], m = node[v * 2], end = Math.min(P.length / 4 - 1, m + 5);
      for (const r of R) {
        if (isTip[r] || (r < v && nigh[r] && set[r] < 1)) continue; const q = r * 3, ax = x[q] - x[o], ay = x[q + 1] - x[o + 1], az = x[q + 2] - x[o + 2], a = ax * ax + ay * ay + az * az; if (a < 0.0002) continue;
        let deep = 0, gx = 0, gy = 0, gz = 0, at = 0;
        for (let g = Math.max(0, m - 4); g < end; g++) {
          const k = g * 4, bx = P[k + 4] - P[k], by = P[k + 5] - P[k + 1], bz = P[k + 6] - P[k + 2], rx = x[o] - P[k], ry = x[o + 1] - P[k + 1], rz = x[o + 2] - P[k + 2], e = bx * bx + by * by + bz * bz + 1e-12, f = bx * rx + by * ry + bz * rz, c = ax * rx + ay * ry + az * rz, b = ax * bx + ay * by + az * bz, d = a * e - b * b;
          let u = d > 1e-14 ? clamp((b * f - c * e) / d) : 0.5, w = (b * u + f) / e; if (w < 0) { w = 0; u = clamp(-c / a); } else if (w > 1) { w = 1; u = clamp((b - c) / a); } if (u < 0.08 || u > 0.92) continue;
          const dx = rx + ax * u - bx * w, dy = ry + ay * u - by * w, dz = rz + az * u - bz * w, most = Math.max(HUG, Math.max(P[k + 3], P[k + 7]) + SKIN) - deep + 2e-9; if (dx * dx + dy * dy + dz * dz > most * most) continue; const l = Math.hypot(dx, dy, dz) + 1e-9, h = Math.max(HUG, mix(broad(s, g, t), broad(s, g + 1, t), w) + SKIN) - l; if (h > deep) { deep = h; gx = dx / l; gy = dy / l; gz = dz / l; at = u; }
        }
        if (deep <= 0) continue; const h = Math.min(deep, 0.02), p = (1 - smooth(0.45, 1, set[v])) * h * Math.min(1, 1.5 * (1 - at)), n = (1 - smooth(0.45, 1, set[r])) * h * Math.min(1, 1.5 * at);
        x[o] += gx * p; x[o + 1] += gy * p; x[o + 2] += gz * p; x[q] += gx * n; x[q + 1] += gy * n; x[q + 2] += gz * n;
      }
    }
    // the end of a point goes forward as a cap: its last cell, and the ring of cells about that, evenly round the strand. New cells come up behind it
    for (const s of strands) {
      if (s.tip < 0 || set[s.tip] >= 1) continue; const P = s.path, a = Math.max(0, s.at - 2) * 4, b = Math.min(P.length / 4 - 1, s.at) * 4, w = b > a ? unit([s.q[0] - P[a], s.q[1] - P[a + 1], s.q[2] - P[a + 2]]) : s.d, R = ring[s.tip], n = R.length, firm = smooth(0.004, 0.05, s.length);
      const u = s.side[0] * w[0] + s.side[1] * w[1] + s.side[2] * w[2], e = (s.side = unit(s.side.map((v, c) => v - w[c] * u))), f = cross(w, e); let sn = 0, cs = 0; const turn: number[] = [];
      for (let k = 0; k < n; k++) { const o = R[k] * 3, dx = x[o] - s.q[0], dy = x[o + 1] - s.q[1], dz = x[o + 2] - s.q[2], g = Math.atan2(dx * f[0] + dy * f[1] + dz * f[2], dx * e[0] + dy * e[1] + dz * e[2]) - k / n * 2 * Math.PI; sn += Math.sin(g); cs += Math.cos(g); turn.push(k / n * 2 * Math.PI); }
      const g0 = Math.atan2(sn, cs), r = Math.max(HUG, 0.0017 * n);
      for (let k = 0; k < n; k++) { const o = R[k] * 3, c = Math.cos(turn[k] + g0) * r, z = Math.sin(turn[k] + g0) * r; if (set[R[k]] < 1) for (let q = 0; q < 3; q++) x[o + q] = mix(x[o + q], s.q[q] - w[q] * 0.005 + e[q] * c + f[q] * z, firm); }
      for (let c = 0; c < 3; c++) x[s.tip * 3 + c] = s.q[c] + w[c] * 0.012;
    }
    // it hardens where little is going on; the cold hastens it
    for (let v = 0; v < count; v++) if (!dead[v] && set[v] < 1) {
      const quiet = 1 - busy[v];
      if (quiet < 0.5) tformed[v] = t;
      set[v] = Math.min(1, set[v] + dt * ((0.012 + 0.27 * quiet * quiet * (plan?.sets ?? 1)) * (0.8 + 0.6 * cold) + 1.6 * ripe[v]));
    }

    // its cells divide where they have grown too large: across their length, as living cells do. Rain and snow let them grow larger
    if (step % 3 === 0) {
      const here = count;
      for (let v = 0; v < here && count < MOST - 4; v++) {
        if (dead[v] || set[v] > 0.62 || isTip[v]) continue;
        const o = v * 3, R = ring[v], n = R.length; if (n < 4) continue;
        // (how large it may grow is its own, and its neighbourhood's: there are fine patches and coarse ones. A point has no room for large ones.
        // None divides so small that one of its halves would be swallowed by the other at once: they would go on doing that until there was no room for any more)
        const patch = 0.55 + 1.25 * smooth(0.38, 0.72, wander(x[o] * 5.5, x[o + 1] * 5.5, x[o + 2] * 5.5, 61)), fine = plan ? 0.48 * Math.min(pore, Math.max(0.0105, 0.80 * near[v])) : 0, most = Math.max(fine, Math.min(pore * (plan ? mix(Math.min(1.75, want[v] * patch * (0.78 + 0.75 * wet)), Math.min(1.25, Math.sqrt(want[v])), plan.even) : Math.min(1.75, want[v] * patch * (0.78 + 0.75 * wet))) * (plan ? plan.bore(x[o], x[o + 1], x[o + 2]) : 1), Math.max(0.0105, habit.close * (plan?.close ?? 1) * near[v] * clamp(want[v], 0.65, 1.6)))), gx = grain[o], gy = grain[o + 1], gz = grain[o + 2], g2 = gx * gx + gy * gy + gz * gz, A = area(v) * Math.sqrt(1 - g2);
        let ext = 0; for (const r of R) ext = Math.max(ext, span(v, r));
        if (A < most * most * 1.05 && ext < most * 2.1) continue;
        const N = [nor[o], nor[o + 1], nor[o + 2]], e1 = unit(cross(Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], N)), e2 = cross(N, e1);
        let sxx = 0, sxy = 0, syy = 0; const px: number[] = [], py: number[] = [];
        for (const r of R) { let dx = x[r * 3] - x[o], dy = x[r * 3 + 1] - x[o + 1], dz = x[r * 3 + 2] - x[o + 2]; const u = (dx * gx + dy * gy + dz * gz) / (1 + Math.sqrt(1 - g2)); dx -= gx * u; dy -= gy * u; dz -= gz * u; const a = dx * e1[0] + dy * e1[1] + dz * e1[2], b = dx * e2[0] + dy * e2[1] + dz * e2[2]; px.push(a); py.push(b); sxx += a * a; sxy += a * b; syy += b * b; }
        const th = 0.5 * Math.atan2(2 * sxy, sxx - syy) + (rnd() - 0.5) * 0.7, lx = Math.cos(th), ly = Math.sin(th);
        let best = -1, bi = 0, bj = 0;
        for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
          if (i === 0 && j === n - 1) continue;
          const dx = px[j] - px[i], dy = py[j] - py[i], l = Math.hypot(dx, dy) + 1e-9, square = Math.abs(dx * -ly + dy * lx) / l, even = 1 - Math.abs(j - i - n / 2) / n, busyEnds = (ring[R[i]].length + ring[R[j]].length - 10) * 0.10;
          const q = square + 1.3 * even - busyEnds; if (q > best) { best = q; bi = i; bj = j; }
        }
        if (best <= 0) continue;
        const w = divide(v, bi, bj), wo = w * 3;
        // (each half draws back to the middle of its own side)
        for (const [c, from] of [[w, ring[w]], [v, ring[v]]] as [number, number[]][]) { let mx = 0, my = 0, mz = 0; for (const r of from) { const g = r === v || r === w ? o : r * 3; mx += x[g]; my += x[g + 1]; mz += x[g + 2]; } const k = from.length; if (c === w) { x[wo] = mix(x[o], mx / k, 0.8); x[wo + 1] = mix(x[o + 1], my / k, 0.8); x[wo + 2] = mix(x[o + 2], mz / k, 0.8); } else { x[o] = mix(x[o], mx / k, 0.8); x[o + 1] = mix(x[o + 1], my / k, 0.8); x[o + 2] = mix(x[o + 2], mz / k, 0.8); } }
        nor[wo] = nor[o]; nor[wo + 1] = nor[o + 1]; nor[wo + 2] = nor[o + 2];
        born[w] = t; parent[w] = v; set[w] = set[v]; tformed[w] = t; want[w] = unlike(); want[v] = mix(want[v], unlike(), 0.5); near[w] = near[v]; busy[w] = busy[v]; ripe[w] = ripe[v]; hold[w] = hold[v]; nigh[w] = nigh[v]; grain.copyWithin(wo, o, o + 3); dead[w] = 0; by[w * 2] = by[v * 2]; by[w * 2 + 1] = by[v * 2 + 1]; node[w * 2] = node[v * 2]; node[w * 2 + 1] = node[v * 2 + 1];
      }
      // two cells whose wall has grown very short let go of each other, as bubbles in a foam do; and one drawn to nothing is swallowed
      for (let a = 0; a < count; a++) {
        if (dead[a] || set[a] > 0.7) continue;
        const A = ring[a];
        for (let i = 0; i < A.length; i++) {
          const b = A[i]; if (b < a || set[b] > 0.7) continue;
          const n = A.length, c = A[(i + 1) % n], d = A[(i + n - 1) % n], dist = (p: number, q: number) => { const i = a * 3, dx = x[p * 3] - x[q * 3], dy = x[p * 3 + 1] - x[q * 3 + 1], dz = x[p * 3 + 2] - x[q * 3 + 2], g = dx * grain[i] + dy * grain[i + 1] + dz * grain[i + 2]; return Math.sqrt(Math.max(1e-12, dx * dx + dy * dy + dz * dz - g * g)); };
          const ab = dist(a, b), cd = dist(c, d), ac = dist(a, c), bc = dist(b, c), ad = dist(a, d), bd = dist(b, d);
          const cosC = (ac * ac + bc * bc - ab * ab) / (2 * ac * bc), cosD = (ad * ad + bd * bd - ab * ab) / (2 * ad * bd), over = Math.acos(clamp(cosC, -1, 1)) + Math.acos(clamp(cosD, -1, 1)) - Math.PI;
          const ease = ring[a].length + ring[b].length - ring[c].length - ring[d].length;
          if (over > 0.10 - 0.05 * clamp(ease, -3, 3) && cd < ab * 1.2 && ring[c].length < 9 && ring[d].length < 9 && !across(a, c, d)) { if (letGo(a, b)) { i--; continue; } }
          const least = 0.30 * Math.min(pore, Math.max(0.0105, 0.80 * Math.min(near[a], near[b])));
          if (ab < least && !isTip[a] && !isTip[b] && !ring[b].some((q) => q !== a && across(a, a, q))) { if (swallow(a, b)) { i--; } }
        }
      }
    }
    if (keepEvery && step % keepEvery === 0) keep(t);
    if (heard && step % 12 === 0) { let alive = 0; for (let v = 0; v < count; v++) if (!dead[v]) alive++; heard(t, alive, bud); }
  }
  if (keepEvery) keep(nd);
  if (plan) { mass.path = plan.balls.flatMap((q) => q.slice(0, 4)); mass.laid = plan.balls.map((q) => q[4]); }
  // (its normals, as it stands at the last)
  return { skin: { x, born, parent, set, tformed, want, dead, ring, count }, strands, mass, days, moments, quakes, ...(habit.bone && habit.bone !== 1 ? { bone: habit.bone } : {}), ...(plan ? { build: habit.build, mouths: plan.mouths, trunk: plan.trunk } : {}) };
}

/** The first of the new bodies: Grand Prismatic, in Yellowstone. What is set here is what a body from there is made like. Where its points stand, how many there are, how long each is and how it is bent are its month's doing. */
export const GRAND_PRISMATIC: Habit = {
  seed: 202512, pore: 0.068, unlike: 0.9, close: 1.22, drawn: 1.6, run: 120, reach: 1.8, bend: 1.25, drift: 0.8, tail: 1.75, foot: 1.39, full: 0.39, tight: 0.10, mass: 0.72, climb: 1.05, root: 0.101, limb: 0.0168, flare: 1.86, needle: 1.69,
};
