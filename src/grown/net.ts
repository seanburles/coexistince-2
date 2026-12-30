// The net of a grown body: what its skeleton is made of, before it has any thickness.
//
// Every wall between two cells is a thread, and three threads meet at every junction, as they do in a foam. The cells
// press on one another and the threads pull, so that no two pores come out alike; and what the rain has melted, and what
// an earthquake has marked, is written into it here.

import { innerOf, type Inner } from './inner.ts';
import { chance, clamp, clear, mix, ownWander, smooth, type Grown } from './sim.ts';
import { SHELLS } from './laid.ts';
import { wallOf } from './walls.ts';
import { spot } from './trunk.ts';

/** How the net stands at one moment: its junctions, the middle of each thread (which lets it bow), and how stout and how soft each thread is. */
export interface Pose {
  /** by junction: where it is, and the way out */
  J: Float32Array; Jn: Float32Array;
  /** by thread: its middle, the way out there, half its width and half its depth; how soft it still is, and how old */
  M: Float32Array; Mn: Float32Array; wide: Float32Array; deep: Float32Array; tender: Float32Array; old: Float32Array;
  /** by thread that melts away in the end: how much of it still stands (nothing, where this is left out). And by thread: how far it has come up, from nothing to one (all the way, where this is left out) */
  left?: Float32Array; up?: Float32Array;
  /** by junction: how near the warm mass it is. And by cell: how far silica has filled its pore in from the rim, from nothing to one */
  warm?: Float32Array; fill: Float32Array;
  /** the cells that points end in, and the way the needle goes from each: x, y, z, node by node (nothing, before the point is begun) */
  needles: Map<number, number[]>;
  /** the day it is (all of it is grown, where this is left out) */ day?: number;
  /** half the least that anything may be thick, for a printer (nothing, where this is left out) */ least?: number;
  /** whether its corners are to be kept from passing one another, which they do where a thread is stouter than it is long. Nothing of it can be seen, but a printer would find little flaps there */
  tidy?: boolean;
}
export interface Net extends Pose {
  cells: number[]; junctions: number; threads: number;
  /** by thread: the two cells it parts, and the two junctions it joins (going from the second to the first, the first cell is on the left) */
  between: Int32Array; ends: Int32Array;
  /** by thread: the day its two cells became two, the day they set, how stout it is by nature, the most there is room for, and how far it is from the middle of a point */
  since: Float32Array; form: Float32Array; fat: Float32Array; most: Float32Array; thin: Float32Array;
  /** by cell: the day it set; and the day from which a point goes through it, and it is solid */
  firm: Float32Array; solid: Float32Array;
  /** by thread: how hard an earthquake marked it, and on which day; and the day the rain melted it */
  jolt: Float32Array; shook: Float32Array; melt: Float32Array;
  /** by thread: whether it still stands (0), has melted away (1), has left a stump at its second junction (2) or its first (3), or is not there yet (9). By cell: the first of those it is one pore with; and the day a point was begun from it */
  gone: Uint8Array; one: Int32Array; begun: Map<number, number>;
  /** by cell, in the order of `cells`: its middle, the way out, how large its pore is across, and whether that is open, shut, or solid through */
  C: Float32Array; Cn: Float32Array; bore: Float32Array; shut: Uint8Array;
  /** by cell: its junctions and its threads in order round it (a thread's index is negative, less one, where it runs the other way) */
  loop: Int32Array[]; walls: Int32Array[];
  /** by junction: how far silica has gathered in its corners, which rounds the pores; and whether a fine hole goes through it */
  round: Float32Array; pin: Uint8Array;
  /** what there is of a second wall inside this one */
  inner: Inner;
  /** the few wide openings that what lives in it has pressed through its wall */
  gates: Gate[];
  /** how stout its threads are, against what its days make them */
  bone?: number;
  /** by cell, where a body is a month on its side: how thick its wall is there, from clear lace to a closed plate */
  coat?: Float32Array; /** and whether it was closed from the first, as a shell is */ plate?: Uint8Array;
  /** which of the lines that its growing left runs through a junction (walls.ts) */ lines?: Float32Array;
  /** by junction: the arm on whose fine part it lies, and less than nothing where it lies on none */ arm: Int16Array;
  /** what stands up from its wall (walls.ts): by junction and by thread how far, and which way, and the day it was laid */
  lift?: { J: Float32Array; M: Float32Array; ofJ: Float32Array; ofM: Float32Array };
}
/** a wide opening: the cells that were there, the day the walls between them had given way, and how wide it is: half of it */
export interface Gate { cells: number[]; day: number; wide: number; /** it is one that the way the body is built leaves it: the mouth of a basket, a shell or a tube */ mouth?: boolean }

/** how far a pore that has dried shut is filled: nothing is left of it but a pinhole */
export const SHUT = 0.985;
/** whether one of its cells is a pore, when all is done: it is not closed by a plate, nor has it grown shut; and of those that have run together one stands for all */
export const isPore = ({ shut, fill, one }: Net, i: number): boolean => !shut[i] && fill[i] <= 0.9 && one[i] === i;

/** half the width of a thread just made, and what age adds; its depth to its width; and how readily rain takes a young wall away */
export interface Look { thread: number; age: number; depth: number; melt: number }
export const FULL: Look = { thread: 0.0034, age: 0.0040, depth: 1.18, melt: 1 };
/** how many days later what stands up from a wall may rise, for how far away it is */
const APART = 35;
/** how much a thread that comes to the lip of a wide opening from outside holds it back, against how the lip pulls along itself */
const HOLDS = 0.22;

/** Half the width of a thread on a day: thin when new, stouter as it ages, and stouter for good where an earthquake caught it setting. A wall between two old lines of cells is a rib, and one that came up just before all set stays a thread. */
export function girth(n: Pick<Net, 'form' | 'since' | 'fat' | 'most' | 'jolt' | 'shook' | 'bone'>, e: number, t: number, tender: number, look = FULL): number {
  const old = smooth(4, 17, t - n.form[e]), wall = smooth(0, 14, t - n.since[e]);
  const rib = smooth(2, 13, n.form[e] - n.since[e]);
  return clamp((n.bone ?? 1) * (look.thread * n.fat[e] + look.age * (0.20 * old + 0.35 * wall * wall * old + 0.95 * rib * rib * old)) + 0.0022 * n.jolt[e] * smooth(n.shook[e], n.shook[e] + 0.5, t) - 0.0012 * tender, 0, n.most[e]);
}

export function netOf(g: Grown, now = 31, look: Look = FULL): Net {
  const { x, ring, count, dead, set, tformed, parent, born, want } = g.skin, wander = ownWander(g.build?.lot);
  const cells: number[] = [], index = new Int32Array(count).fill(-1);
  for (let v = 0; v < count; v++) if (!dead[v]) { index[v] = cells.length; cells.push(v); }
  // junctions: one to each three cells that touch
  const left = new Map<number, number>(), key = (a: number, b: number) => a * 65536 + b, tri: number[] = [];
  for (const v of cells) { const R = ring[v], n = R.length; for (let k = 0; k < n; k++) { const b = R[k], c = R[(k + 1) % n]; if (v < b && v < c) { const j = tri.length / 3; tri.push(v, b, c); left.set(key(v, b), j); left.set(key(b, c), j); left.set(key(c, v), j); } } }
  const nc = cells.length, nj = tri.length / 3, J = new Float32Array(nj * 3), Jn = new Float32Array(nj * 3), between: number[] = [], ends: number[] = [], thread = new Map<number, number>();
  for (const a of cells) for (const b of ring[a]) if (a < b) { thread.set(key(a, b), between.length / 2); between.push(a, b); ends.push(left.get(key(a, b))!, left.get(key(b, a))!); }
  const nk = between.length / 2;
  // the way out, at each cell and each junction
  const cn = new Float32Array(count * 3);
  for (let j = 0; j < nj; j++) { const [a, b, c] = [tri[j * 3] * 3, tri[j * 3 + 1] * 3, tri[j * 3 + 2] * 3], ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) cn[q + k] += n[k]; }
  const norm = (A: Float32Array, i: number) => { const l = Math.hypot(A[i], A[i + 1], A[i + 2]) || 1; A[i] /= l; A[i + 1] /= l; A[i + 2] /= l; };
  for (const v of cells) norm(cn, v * 3);
  for (let j = 0; j < nj; j++) { for (let k = 0; k < 3; k++) { J[j * 3 + k] = (x[tri[j * 3] * 3 + k] + x[tri[j * 3 + 1] * 3 + k] + x[tri[j * 3 + 2] * 3 + k]) / 3; Jn[j * 3 + k] = cn[tri[j * 3] * 3 + k] + cn[tri[j * 3 + 1] * 3 + k] + cn[tri[j * 3 + 2] * 3 + k]; } norm(Jn, j * 3); }
  // the cells, by what is round them
  const C = new Float32Array(nc * 3), Cn = new Float32Array(nc * 3), bore = new Float32Array(nc), shut = new Uint8Array(nc), loop: Int32Array[] = [], walls: Int32Array[] = [], next = new Int32Array(nj * 3).fill(-1), by = new Int32Array(nj * 3), used = new Uint8Array(nj);
  for (let e = 0; e < nk; e++) { const p = ends[e * 2], q = ends[e * 2 + 1]; by[p * 3 + used[p]] = e; next[p * 3 + used[p]++] = q; by[q * 3 + used[q]] = e; next[q * 3 + used[q]++] = p; }
  cells.forEach((v, i) => {
    const R = ring[v], n = R.length, js = new Int32Array(n), ws = new Int32Array(n);
    // (round it: the thread it shares with R[k] runs from the junction before R[k] to the one after it)
    for (let k = 0; k < n; k++) { js[k] = left.get(key(v, R[k]))!; const e = thread.get(v < R[k] ? key(v, R[k]) : key(R[k], v))!; ws[k] = v < R[k] ? e : -e - 1; }
    loop.push(js); walls.push(ws); for (let k = 0; k < 3; k++) Cn[i * 3 + k] = cn[v * 3 + k];
  });
  const areas = new Float32Array(nc), measure = () => { for (let i = 0; i < nc; i++) {
    const js = loop[i], n = js.length, c = i * 3; let sx = 0, sy = 0, sz = 0, A = 0, P = 0; for (const j of js) { sx += J[j * 3]; sy += J[j * 3 + 1]; sz += J[j * 3 + 2]; } C[c] = sx / n; C[c + 1] = sy / n; C[c + 2] = sz / n;
    for (let k = 0; k < n; k++) { const a = js[k] * 3, b = js[k + 1 < n ? k + 1 : 0] * 3, ux = J[a] - C[c], uy = J[a + 1] - C[c + 1], uz = J[a + 2] - C[c + 2], wx = J[b] - C[c], wy = J[b + 1] - C[c + 1], wz = J[b + 2] - C[c + 2]; A += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2; P += Math.hypot(J[a] - J[b], J[a + 1] - J[b + 1], J[a + 2] - J[b + 2]); }
    areas[i] = A; bore[i] = 2 * A / (P + 1e-9); // (the radius of the round hole that would sit in it)
  } };
  // how far each cell is from the middle of a point: where that is little, there is no room for a pore
  const slim = new Float32Array(nc).fill(9), solid = new Float32Array(nc).fill(1e9);
  cells.forEach((v, i) => { for (const s of g.strands) { const P = s.path; for (let k = 28; k < P.length; k += 4) { const d = Math.hypot(x[v * 3] - P[k], x[v * 3 + 1] - P[k + 1], x[v * 3 + 2] - P[k + 2]); if (d < slim[i]) slim[i] = d; if (d < 0.0150 && s.laid[k / 4] < solid[i]) solid[i] = s.laid[k / 4]; } } });
  // (While an arm grows, most of what will line it is still close behind its end, and has no room for a pore there either. So a cell is closed from the day on which what it comes of lay that near to the strand, and not only once that has come as far as where it will lie: its skin would stand open all round behind its end)
  { const fine = g.moments.map((m) => new Int8Array(m.count)), by1 = (w: number, v: number) => { const { day, x } = g.moments[w]; for (const { path: P, laid } of g.strands) for (let k = 28; k < P.length && laid[k / 4] <= day; k += 4) { const a = x[v * 3] - P[k], b = x[v * 3 + 1] - P[k + 1], c = x[v * 3 + 2] - P[k + 2]; if (a * a + b * b + c * c < 0.000225) return 1; } return 2; };
    cells.forEach((v, i) => { if (slim[i] >= 0.0150) return; for (let w = 0; w < g.moments.length && g.moments[w].day < solid[i]; w++) { let u = v; while (u >= g.moments[w].count) u = parent[u]; if ((fine[w][u] ||= by1(w, u)) === 1) solid[i] = g.moments[w].day; } }); }

  // The cells press on one another and their walls pull, as in a foam: a cell that was let grow large pushes its walls out
  // until the push and the pull are even. All of it goes along the skin, and hardly out of it.
  const gone = new Uint8Array(nk), group = new Int32Array(nc).map((_, i) => i), size = new Uint8Array(nc).fill(1), root = (i: number): number => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; }, press = new Float32Array(nc), push = new Float32Array(nj * 3), aim = new Float32Array(nc);
  measure();
  { const own = cells.map((v) => Math.pow(want[v], 1.15)); cells.forEach((v, i) => { let s = own[i], a = areas[i]; const R = ring[v]; for (const r of R) { s += own[index[r]]; a += areas[index[r]]; } const n = R.length + 1; aim[i] = a / n * clamp(own[i] * n / s, 0.32, 3.4); }); }
  // (none of them goes further than about its own width from where it was: a fold in the skin would else run away)
  // (the pores of a basket are drawn out along the way it went, in rows; and on its arms they are not. `drawn` is by cell that way, and how many times longer than wide a pore comes to be)
  const drawn = new Float32Array(nc * 4), rows = g.build?.kind === 'basket' ? mix(1.6, 3.4, g.build.rows) : 1; if (rows > 1) for (let i = 0; i < nc; i++) { const o = i * 3, { a } = spot(g.trunk!, C[o], C[o + 1], C[o + 2]), u = a[0] * Cn[o] + a[1] * Cn[o + 1] + a[2] * Cn[o + 2], w = a.map((v, c) => v - u * Cn[o + c]), l = Math.hypot(...w) || 1; drawn.set(w.map((v) => v / l), i * 4); drawn[i * 4 + 3] = mix(1, rows, smooth(0.25, 0.75, l) * smooth(0.03, 0.09, slim[i])); }
  const from = J.slice(), leash = new Float32Array(nj); for (let j = 0; j < nj; j++) for (let s = 0; s < 3; s++) { const q = next[j * 3 + s] * 3, o = j * 3; leash[j] += Math.hypot(J[q] - J[o], J[q + 1] - J[o + 1], J[q + 2] - J[o + 2]) * 0.65; }
  // (Where an arm is too fine for pores its cells do not press on one another. They grew evenly round its strand, and stay so: that few round so narrow a thing would only be pushed past each other, and its end would be twisted off)
  for (let j = 0; j < nj; j++) leash[j] *= smooth(0.0150, 0.0300, Math.min(slim[index[tri[j * 3]]], slim[index[tri[j * 3 + 1]]], slim[index[tri[j * 3 + 2]]]));
  // (the rim of a wide opening: by thread and by junction. It is known when the openings are)
  const edge = new Uint8Array(nk), lip = new Uint8Array(nj);
  const settle = (times: number) => { for (let pass = 0; pass < times; pass++) {
    if (pass) measure(); push.fill(0);
    const has = new Float32Array(nc), due = new Float32Array(nc); for (let i = 0; i < nc; i++) { const r = root(i); has[r] += areas[i]; due[r] += aim[i]; }
    for (let i = 0; i < nc; i++) {
      const r = root(i), p = (press[i] = clamp(due[r] / (has[r] + 1e-9) - 1, -0.7, 1.4)) * 0.5, js = loop[i], n = js.length, N = i * 3, D = i * 4, far = drawn[D + 3];
      for (let k = 0; k < n; k++) { const a = js[k ? k - 1 : n - 1] * 3, b = js[k + 1 < n ? k + 1 : 0] * 3, o = js[k] * 3, ex = J[b] - J[a], ey = J[b + 1] - J[a + 1], ez = J[b + 2] - J[a + 2]; let x = p * (ey * Cn[N + 2] - ez * Cn[N + 1]), y = p * (ez * Cn[N] - ex * Cn[N + 2]), z = p * (ex * Cn[N + 1] - ey * Cn[N]);
        if (far > 1) { const u = (x * drawn[D] + y * drawn[D + 1] + z * drawn[D + 2]) * (far - 1 / far); x = x / far + drawn[D] * u; y = y / far + drawn[D + 1] * u; z = z / far + drawn[D + 2] * u; }
        push[o] += x; push[o + 1] += y; push[o + 2] += z; }
    }
    const was = J.slice();
    for (let j = 0; j < nj; j++) {
      if (!leash[j]) continue; const o = j * 3; let dx = 0, dy = 0, dz = 0, m = 0, l = 0; for (let s = 0; s < 3; s++) { const q = next[o + s] * 3, f = gone[by[o + s]] ? 0.06 : lip[j] && !edge[by[o + s]] ? HOLDS : 1, ex = was[q] - was[o], ey = was[q + 1] - was[o + 1], ez = was[q + 2] - was[o + 2]; dx += ex * f; dy += ey * f; dz += ez * f; m += f; l += Math.hypot(ex, ey, ez) / 3; }
      dx = dx / m * 0.36 + push[o] * 0.42; dy = dy / m * 0.36 + push[o + 1] * 0.42; dz = dz / m * 0.36 + push[o + 2] * 0.42;
      const u = (dx * Jn[o] + dy * Jn[o + 1] + dz * Jn[o + 2]) * 0.86; dx -= u * Jn[o]; dy -= u * Jn[o + 1]; dz -= u * Jn[o + 2]; const d = Math.hypot(dx, dy, dz), f = d > 0.22 * l ? 0.22 * l / d : 1;
      J[o] = was[o] + dx * f; J[o + 1] = was[o + 1] + dy * f; J[o + 2] = was[o + 2] + dz * f;
      { const x = J[o] - from[o], y = J[o + 1] - from[o + 1], z = J[o + 2] - from[o + 2], d = Math.hypot(x, y, z); if (d > leash[j]) { const f = leash[j] / d; J[o] = from[o] + x * f; J[o + 1] = from[o + 1] + y * f; J[o + 2] = from[o + 2] + z * f; } }
    }
  } measure(); };
  settle(16);

  // how long two cells have been two: since the division that parted the lines they come of
  const parted = (a: number, b: number) => { let t = 0; for (let p = a, q = b; p !== q;) { if (born[p] >= born[q]) { t = born[p]; p = parent[p]; } else { t = born[q]; q = parent[q]; } if (p < 0 || q < 0) return 0; if (p === q) return t; } return t; };
  const M = new Float32Array(nk * 3), Mn = new Float32Array(nk * 3), wide = new Float32Array(nk), deep = new Float32Array(nk), since = new Float32Array(nk), form = new Float32Array(nk), tender = new Float32Array(nk), old = new Float32Array(nk), fat = new Float32Array(nk), most = new Float32Array(nk), thin = new Float32Array(nk), jolt = new Float32Array(nk), shook = new Float32Array(nk), melt = new Float32Array(nk).fill(99), rnd = chance(9173), lot = Float32Array.from({ length: nk }, () => rnd());
  for (let e = 0; e < nk; e++) { const a = between[e * 2], b = between[e * 2 + 1]; since[e] = parted(a, b); form[e] = (tformed[a] + tformed[b]) / 2; tender[e] = 1 - smooth(0.25, 0.95, (set[a] + set[b]) / 2); old[e] = smooth(4, 17, now - form[e]); }
  // Where what lives in it lies close under a broad piece of skin it presses on it, and the more so the wetter and warmer its days are and the
  // higher its water runs. There a few cells in a row give way, each wall as soon as it has been up for a while, and they are one wide opening
  const gates: Gate[] = [], gate = new Int16Array(nc).fill(-1);
  // (an arm keeps its wall, and a ring of bone round its foot: a window that opens beside it goes no further than to that)
  const limb = new Uint8Array(nc); if (g.trunk && g.mouths?.length) cells.forEach((_, i) => { for (const s of g.strands) { const P = s.path; for (let k = 28; k < P.length; k += 4) if (Math.hypot(C[i * 3] - P[k], C[i * 3 + 1] - P[k + 1], C[i * 3 + 2] - P[k + 2]) < 1.5 * P[k + 3] + 0.012) { limb[i] = 1; return; } } });
  // The mouths that its way of building leaves: all the cells that lie before one, in one piece. They were never closed: a wall in there is gone as soon as it comes up, from the middle outward, so that none of them is ever left hanging loose; and one that would come up in a mouth that is open already never does (it would only ever be a hair, and a row of white specks)
  for (const m of g.mouths ?? []) {
    const L = m.line, lies = (i: number) => { if (L) { let e = 9; for (let k = 0; k < L.length; k += 4) e = Math.min(e, Math.hypot(C[i * 3] - L[k], C[i * 3 + 1] - L[k + 1], C[i * 3 + 2] - L[k + 2]) / L[k + 3] * m.wide); return { u: 0, side: e }; } const d = [0, 1, 2].map((c) => C[i * 3 + c] - m.at[c]), u = d[0] * m.way[0] + d[1] * m.way[1] + d[2] * m.way[2]; const l = m.along ? d[0] * m.along[0] + d[1] * m.along[1] + d[2] * m.along[2] : 0; return { u, side: Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - u * u - l * l * (1 - 1 / (m.longer ?? 1) ** 2))) }; };
    let first = -1, best = 9; for (let i = 0; i < nc; i++) { if (limb[i]) continue; const { u, side } = lies(i), d = Math.hypot(u, side); if (d < best) { best = d; first = i; } } if (first < 0 || best > m.wide) continue;
    const all = new Set([first]); for (const i of all) for (const r of ring[cells[i]]) { const q = index[r]; if (all.has(q) || gate[q] >= 0 || slim[q] < 0.05 || limb[q]) continue; const { u, side } = lies(q); if (side < m.wide && u > -1.1 * m.wide) all.add(q); }
    for (const q of [...all].flatMap((i) => ring[cells[i]].map((v) => index[v]))) if (!all.has(q) && gate[q] < 0 && !limb[q]) { const r = ring[cells[q]]; if (r.filter((v) => all.has(index[v])).length > r.length / 2) all.add(q); }
    const own = [...all]; if (own.length < 3) continue; const wide = own.reduce((w, i) => Math.max(w, Math.hypot(C[i * 3] - C[first * 3], C[i * 3 + 1] - C[first * 3 + 1], C[i * 3 + 2] - C[first * 3 + 2])), 0) + bore[first];
    for (const i of own) for (const w of walls[i]) { const e = w < 0 ? -w - 1 : w; if (w >= 0 && all.has(index[between[e * 2]]) && all.has(index[between[e * 2 + 1]])) { gone[e] = 1; melt[e] = since[e] < m.day ? m.day + 0.2 + 0.6 * clamp(Math.min(lies(index[between[e * 2]]).side, lies(index[between[e * 2 + 1]]).side) / m.wide) : since[e] - 1; } }
    for (const i of own) { gate[i] = gates.length; group[i] = first; size[i] = 1; } size[first] = Math.min(255, own.length); gates.push({ cells: own, day: m.day, wide, mouth: true });
  }
  const mouths = gates.length;
  // (a body that lies on its side has none of them: its days open its windows, and say where)
  { const S = g.mass.path, mean = (k: 'wet' | 'flow' | 'warm') => g.days.reduce((a, d) => a + d[k], 0) / g.days.length, much = clamp(0.2 + 0.9 * mean('wet') + 0.45 * mean('warm') + 0.25 * mean('flow')), many = g.trunk ? 0 : Math.round(3 + 9 * much), at = (i: number) => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], far = (a: number, b: number) => Math.hypot(C[a * 3] - C[b * 3], C[a * 3 + 1] - C[b * 3 + 1], C[a * 3 + 2] - C[b * 3 + 2]), end = g.days.length;
    const under = Float32Array.from({ length: nc }, (_, i) => { let d = 9; for (let k = 0; k < S.length; k += 4) d = Math.min(d, Math.hypot(C[i * 3] - S[k], C[i * 3 + 1] - S[k + 1], C[i * 3 + 2] - S[k + 2]) - S[k + 3]); return d; }), beside = (i: number) => ring[cells[i]].map((v) => index[v]);
    const good = under.map((d, i) => { const [x, y, z] = at(i); return slim[i] < 0.10 || d > 0.20 ? 99 : d - 0.13 * wander(x * 3.4, y * 3.4, z * 3.4, 211) - 1.6 * bore[i]; });
    for (const c of Array.from(good, (_, i) => i).filter((i) => good[i] < 90).sort((a, b) => good[a] - good[b])) {
      if (gates.length - mouths >= many) break; const [x, y, z] = at(c), broad = Math.min(0.088, mix(2.5, 4.3, smooth(0.35, 0.72, wander(x * 9, y * 9, z * 9, 223))) * bore[c]);
      // (it is as round as its cells let it be: all of those that lie so near to the one in its middle, and what those leave no room for)
      const all = new Set([c]); for (const i of all) for (const q of beside(i)) if (far(q, c) < broad) all.add(q); for (const q of [...all].flatMap(beside)) if (!all.has(q)) { const r = beside(q); if (r.filter((k) => all.has(k)).length > r.length / 2) all.add(q); }
      const own = [...all], wide = own.reduce((m, i) => Math.max(m, far(i, c)), 0) + bore[c]; if (own.length < 6 || wide > 0.135 || own.some((i) => slim[i] < 0.075 || gate[i] >= 0 || Cn[i * 3] * Cn[c * 3] + Cn[i * 3 + 1] * Cn[c * 3 + 1] + Cn[i * 3 + 2] * Cn[c * 3 + 2] < 0.62)) continue;
      if (gates.some((o) => far(o.cells[0], c) < o.wide + wide + 0.10) || own.flatMap(beside).some((i) => gate[i] >= 0)) continue;
      const inside: number[] = []; for (const i of own) for (const w of walls[i]) { const e = w < 0 ? -w - 1 : w; if (w >= 0 && all.has(index[between[e * 2]]) && all.has(index[between[e * 2 + 1]])) inside.push(e); }
      // (on the day after the last of them was up on which it pressed the hardest; and one after the other, from the middle)
      const up = Math.max(...inside.map((e) => since[e])) + 1; if (up > end - 3) continue; let day = up, most = -1; for (let d = Math.ceil(up); d < Math.min(end - 2.4, up + 6); d++) { const q = g.days[d], p = q.wet + 0.6 * q.flow + 0.5 * q.warm - 0.04 * (d - up); if (p > most) { most = p; day = d; } }
      for (const e of inside) { gone[e] = 1; melt[e] = day + 1.1 * lot[e] * 0.4 + 0.66 * far(index[between[e * 2]], c) / wide; } for (const i of own) { gate[i] = gates.length; group[i] = c; size[i] = 1; aim[i] *= 1.45; } size[c] = own.length; gates.push({ cells: own, day: day + 1.2, wide });
    } }
  // What the days about it were like when a cell set: how damp they were, and what the water was made of, from full of lime (less one) to sour (one). Days of which that is not known say nothing
  const about = (t: number, k: 'moist' | 'acid', none: number) => { let s = 0, m = 0; for (let d = Math.max(0, Math.floor(t - 1)); d <= Math.min(g.days.length - 1, Math.floor(t + 3)); d++) { const v = g.days[d][k]; if (v !== undefined) { s += v; m++; } } return m ? s / m : none; };
  const wall = g.trunk && wallOf(g.trunk, g.days, g.build!, g.bone), coat = wall && Float32Array.from({ length: nc }, (_, i) => wall.coat(C[i * 3], C[i * 3 + 1], C[i * 3 + 2])), shell = !!wall && SHELLS.has(g.build!.wall ?? g.build!.kind);
  // (what is a shell is closed from the first. No pore of it is, that lies in a wide opening, or on an arm)
  const plate = new Uint8Array(nc); if (shell) for (let i = 0; i < nc; i++) if (gate[i] < 0 && slim[i] > 0.05 && lot[(cells[i] * 3571) % nk] < wall!.shut(C[i * 3], C[i * 3 + 1], C[i * 3 + 2])) plate[i] = 1;
  const lost = new Uint8Array(nc); // (how many of a cell's corners have lost their third thread: a pore must keep its hold on the rest)
  // Rain and snow open the pores: a young wall that is wetted before it has set may melt away, and two pores are one. Some leave a stump
  for (const e of Array.from({ length: nk }, (_, i) => i).sort((p, q) => lot[p] - lot[q])) {
    const a = index[between[e * 2]], b = index[between[e * 2 + 1]], p = ends[e * 2], q = ends[e * 2 + 1], m = J.subarray(p * 3, p * 3 + 3);
    if (tender[e] > 0.75 || Math.min(slim[a], slim[b]) < 0.045 || next[p * 3] < 0 || (coat && Math.max(coat[a], coat[b]) > 0.34) || plate[a] || plate[b]) continue;
    let wet = 0, day = 0; for (let d = Math.max(0, Math.floor(Math.max(since[e], form[e] - 3))); d <= Math.min(g.days.length - 1, Math.floor(form[e] + 3)); d++) if (g.days[d].wet >= wet) { wet = g.days[d].wet; day = d; }
    const patch = smooth(0.54, 0.74, wander(m[0] * 4.4, m[1] * 4.4, m[2] * 4.4, 81)), many = 2 + Math.round(3 * patch), ra = root(a), rb = root(b);
    // (and sour water eats at them too)
    if (lot[(e * 7919) % nk] > look.melt * (1 + 1.3 * Math.max(0, about(form[e], 'acid', 0))) * (0.006 + 0.07 * wet + 0.36 * patch * (0.25 + 0.75 * wet))) continue;
    if (ra === rb || size[ra] + size[rb] > many || [0, 1, 2].some((s) => gone[by[p * 3 + s]] || gone[by[q * 3 + s]])) continue;
    const over = [p, q].map((j) => index[[0, 1, 2].map((s) => tri[j * 3 + s]).find((v) => v !== between[e * 2] && v !== between[e * 2 + 1])!]); if (over.some((c) => lost[c] > 1 || (size[root(c)] > 1 && lost[c] > 0)) || lost[a] > 1 || lost[b] > 1) continue; for (const c of over) lost[c]++;
    group[rb] = ra; size[ra] += size[rb]; melt[e] = Math.max(day + 0.4, since[e] + 0.8); gone[e] = lot[(e * 104729) % nk] < 0.78 ? 1 : lot[(e * 15485863) % nk] < 0.5 ? 2 : 3;
  }
  // A wide opening among small pores would have a corner wherever two of those meet, as a large bubble has in a foam. But bone goes from where it stands
  // out and gathers in the corners: its rim is a lip that draws itself round, and what comes to it from outside hardly holds it back
  if (g.trunk) for (let e = 0; e < nk; e++) if ((gate[index[between[e * 2]]] >= 0) !== (gate[index[between[e * 2 + 1]]] >= 0)) edge[e] = lip[ends[e * 2]] = lip[ends[e * 2 + 1]] = 1;
  settle(gates.length ? 18 : 9);
  // (Nor does a wall of an arm come nearer to its strand than the cells do that it stands between: those are so few round so narrow a thing that it would go straight across, and pinch it in)
  const arm = Int16Array.from({ length: nj }, (_, j) => { if (Math.min(slim[index[tri[j * 3]]], slim[index[tri[j * 3 + 1]]], slim[index[tri[j * 3 + 2]]]) > 0.030) return -1; let near = 9, best = -1; g.strands.forEach(({ path: P }, i) => { for (let k = 28; k < P.length; k += 4) { const d = Math.hypot(J[j * 3] - P[k], J[j * 3 + 1] - P[k + 1], J[j * 3 + 2] - P[k + 2]); if (d < near) { near = d; best = i; } } }); return best; });
  { const to = [0, 0, 0]; for (let j = 0; j < nj; j++) { if (arm[j] < 0) continue; const s = g.strands[arm[j]], o = j * 3, m = clear(s, g.days.length, s.p, s.at, J[o], J[o + 1], J[o + 2], to); for (let k = 0; k < 3; k++) J[o + k] += to[k] * m; } }
  // (such an opening is as wide as all of it is, for whatever stands round it)
  for (const o of gates) { let A = 0, P = 0; for (const i of o.cells) { A += areas[i]; for (const w of walls[i]) { const e = w < 0 ? -w - 1 : w; if (gone[e]) continue; const p = ends[e * 2] * 3, q = ends[e * 2 + 1] * 3; P += Math.hypot(J[p] - J[q], J[p + 1] - J[q + 1], J[p + 2] - J[q + 2]); } } o.wide = 2 * A / P; for (const i of o.cells) bore[i] = o.wide; }

  for (let e = 0; e < nk; e++) {
    const a = between[e * 2], b = between[e * 2 + 1], ia = index[a], ib = index[b], p = ends[e * 2] * 3, q = ends[e * 2 + 1] * 3, m = e * 3, len = Math.hypot(J[p] - J[q], J[p + 1] - J[q + 1], J[p + 2] - J[q + 2]);
    for (let k = 0; k < 3; k++) { M[m + k] = (J[p + k] + J[q + k]) / 2; Mn[m + k] = Jn[p + k] + Jn[q + k]; } norm(Mn, m);
    // (its middle stands on the curve of the skin; and it bows away from the cell that presses harder. No thread is ruled)
    let lift = 0; for (const o of [p, q]) lift += (J[o] - M[m]) * Jn[o] + (J[o + 1] - M[m + 1]) * Jn[o + 1] + (J[o + 2] - M[m + 2]) * Jn[o + 2];
    const ux = (J[q] - J[p]) / (len + 1e-9), uy = (J[q + 1] - J[p + 1]) / (len + 1e-9), uz = (J[q + 2] - J[p + 2]) / (len + 1e-9); let sx = Mn[m + 1] * uz - Mn[m + 2] * uy, sy = Mn[m + 2] * ux - Mn[m] * uz, sz = Mn[m] * uy - Mn[m + 1] * ux;
    if (sx * (C[ib * 3] - C[ia * 3]) + sy * (C[ib * 3 + 1] - C[ia * 3 + 1]) + sz * (C[ib * 3 + 2] - C[ia * 3 + 2]) < 0) { sx = -sx; sy = -sy; sz = -sz; }
    let way = (clamp(0.20 * (press[ia] - press[ib]), -0.15, 0.15) + (lot[e] - 0.5) * 0.07) * len;
    // (a lip goes on round as the threads before and after it do)
    if (edge[e]) { const on = (j: number) => { for (let s = 0; s < 3; s++) { const w = by[j * 3 + s]; if (w !== e && edge[w]) return next[j * 3 + s] * 3; } return j * 3; }, a = on(ends[e * 2]), b = on(ends[e * 2 + 1]); way = clamp([sx, sy, sz].reduce((t, v, k) => t + v * (J[p + k] + J[q + k] - J[a + k] - J[b + k]) / 16, 0), -0.2 * len, 0.2 * len); }
    M[m] += Mn[m] * lift * 0.25 + sx * way; M[m + 1] += Mn[m + 1] * lift * 0.25 + sy * way; M[m + 2] += Mn[m + 2] * lift * 0.25 + sz * way;
    const room = Math.min(bore[ia], bore[ib]), day = clamp(Math.floor(form[e] + 1), 0, g.days.length - 1); thin[e] = Math.min(slim[ia], slim[ib]);
    // (an earthquake leaves a seam in whatever is setting that day: its threads come out thicker, and stay so)
    for (const k of g.quakes) { const s = k.magnitude / 2.5 * Math.exp(-Math.pow((form[e] + 1.5 - k.day) / 0.30, 2)); if (s > jolt[e]) { jolt[e] = s; shook[e] = k.day; } }
    // (the cold thickens what sets in it a little. And toward the end of a point the threads take up more of what room there is, till the last of it is solid)
    { const w = wander(M[m] * 7, M[m + 1] * 7, M[m + 2] * 7, 5); const sour = about(form[e], 'acid', 0); fat[e] = (0.42 + 1.05 * w * w + 0.42 * lot[(e * 6151) % nk] ** 3) * (1 + 0.40 * g.days[day].cold) * (1 - 0.24 * Math.max(0, sour) + 0.18 * Math.max(0, -sour)); if (coat) fat[e] = fat[e] / (1 + 0.40 * g.days[day].cold) * mix(0.62, 1.9, (coat[ia] + coat[ib]) / 2); }
    // (what runs along a basket is a rib, and what goes across between two of those only a thin bar)
    if (rows > 1) { const o = ia * 4, along = Math.abs(ux * drawn[o] + uy * drawn[o + 1] + uz * drawn[o + 2]), free = smooth(1.2, 2, drawn[o + 3]); fat[e] *= mix(1, mix(0.62, 1.45, along * along), free); }
    // (and most of it gathers round a wide opening, as a lip)
    if ((gate[ia] >= 0) !== (gate[ib] >= 0)) fat[e] = 0.8 * fat[e] + 0.95; most[e] = mix(0.50, 0.38, smooth(0.02, 0.06, thin[e])) * room;
    wide[e] = Math.max(0.0016, girth({ form, since, fat, most, jolt, shook, bone: g.bone }, e, now, tender[e], look) * smooth(-0.3, 0.6, now - since[e])); deep[e] = Math.min(Math.max(wide[e], 0.0024) * look.depth, 0.55 * thin[e]);
  }
  // Silica goes on being laid down where the skin has set, and fills the pores in from their rims: little of it over the
  // body, and more and more toward the end of a point, which so becomes a smooth plate with holes of every size in it
  const firm = Float32Array.from(cells, (v) => tformed[v]), fill = Float32Array.from(cells, (v, i) => { if (gate[i] >= 0 || plate[i]) return 0; const r = lot[(v * 6007) % nk], o = i * 3, near = 1 - smooth(0.014, 0.080, slim[i]), patch = smooth(0.50, 0.75, wander(C[o] * 5, C[o + 1] * 5, C[o + 2] * 5, 23)), some = clamp(near * (0.08 + 0.56 * r * r) + (1 - near) * 0.34 * r * r * patch, 0, 0.74), come = smooth(-0.5, 5, now - firm[i]);
    // (On a body that is a month on its side its thickness says how far: from clear lace to a plate with holes of every size in it, and at the thickest shut)
    if (coat) { const c = coat[i], q = smooth(0.40, 0.98, c + 0.34 * (r - 0.5)); return (size[root(i)] < 2 && lot[(v * 7841) % nk] < 0.62 * smooth(0.74, 0.96, c) ? SHUT : clamp(Math.max(0.86 * q, 0.4 * near * r), 0, 0.86)) * come; }
    // (What sets in the rain stays open. What sets in a drought dries shut, one pore after another, until it is a shell with a few holes in it; and sour water keeps some of those open. So the weeks of a month lie in it as bands)
    const dry = smooth(0.40, 0.04, about(firm[i], 'moist', 1)); if (dry <= 0) return some * come; const sour = about(firm[i], 'acid', 0), q = 0.6 * lot[(v * 7841) % nk] + 0.4 * wander(C[o] * 9, C[o + 1] * 9, C[o + 2] * 9, 29);
    return (size[root(i)] < 2 && q < 0.80 * dry * (1 - 0.30 * Math.max(0, sour)) ? SHUT : clamp(Math.max(some, dry * (0.20 + 0.55 * r)), 0, 0.74)) * come; });
  cells.forEach((_, i) => {
    let w = 0; for (const e of walls[i]) w += wide[e < 0 ? -e - 1 : e]; w /= walls[i].length;
    shut[i] = slim[i] < 0.0150 ? 2 : size[root(i)] < 2 && (plate[i] || bore[i] - w < 0.0022) ? 1 : 0;
  });
  const needles = new Map<number, number[]>(), begun = new Map<number, number>();
  for (const s of g.strands) { const P = s.path, way: number[] = [...s.q]; let k = P.length - 4; while (k > 28 && Math.hypot(P[k] - s.p[0], P[k + 1] - s.p[1], P[k + 2] - s.p[2]) < Math.hypot(s.q[0] - s.p[0], s.q[1] - s.p[1], s.q[2] - s.p[2])) k -= 4; for (k += 4; k < P.length; k += 4) way.push(P[k], P[k + 1], P[k + 2]); way.push(...s.p); if (index[s.tip] >= 0) { needles.set(index[s.tip], way); begun.set(index[s.tip], s.born); shut[index[s.tip]] = 2; } }
    // silica gathers first in the corners, as water does: in some places more of it than in others. And a broad junction is not always whole
  const round = Float32Array.from({ length: nj }, (_, j) => clamp(0.25 + 1.5 * (wander(J[j * 3] * 6, J[j * 3 + 1] * 6, J[j * 3 + 2] * 6, 151) - 0.35) + 0.5 * (lot[(j * 8191) % nk] - 0.5))), pin = Uint8Array.from({ length: nj }, (_, j) => +(round[j] > 0.45 && lot[(j * 131071) % nk] < 0.16 && ![0, 1, 2].some((q) => gone[by[j * 3 + q]] || shut[index[tri[j * 3 + q]]] || slim[index[tri[j * 3 + q]]] < 0.05)));
  // (and behind a wide opening there is no second wall)
  const free = Uint8Array.from({ length: nj }, (_, j) => +gates.some((o) => { let x = 0, y = 0, z = 0; for (const i of o.cells) { x += C[i * 3] / o.cells.length; y += C[i * 3 + 1] / o.cells.length; z += C[i * 3 + 2] / o.cells.length; } return Math.hypot(J[j * 3] - x, J[j * 3 + 1] - y, J[j * 3 + 2] - z) < o.wide * 1.35 + 0.045; }));
  const inner = innerOf({ junctions: nj, threads: nk, ends: Int32Array.from(ends), J, Jn, form, since, gone, bore, shut, fill, deep, loop, C, free }, slim, g.days, coat ? -2 : 1); for (let j = 0; j < nj; j++) if (inner.strut[j]) pin[j] = 0;
  const lift = wall && { J: new Float32Array(nj * 3), M: new Float32Array(nk * 3), ofJ: new Float32Array(nj), ofM: new Float32Array(nk) }; if (lift) {
    // (a cell that lies across a step is the step: all its corners are drawn onto that edge, those of the one piece above and those of the other below)
    const piece = Int16Array.from({ length: nj }, (_, j) => wall!.piece(J[j * 3], J[j * 3 + 1], J[j * 3 + 2])), other = new Int16Array(nj).fill(-1), near = new Float32Array(nj).fill(9);
    for (let i = 0; i < nc; i++) for (const j of loop[i]) for (const q of loop[i]) if (piece[q] !== piece[j]) { const d = Math.hypot(J[j * 3] - J[q * 3], J[j * 3 + 1] - J[q * 3 + 1], J[j * 3 + 2] - J[q * 3 + 2]); if (d < near[j]) { near[j] = d; other[j] = piece[q]; } }
    for (let j = 0; j < nj; j++) lift.ofJ[j] = wall!.raise(J[j * 3], J[j * 3 + 1], J[j * 3 + 2], lift.J.subarray(j * 3, j * 3 + 3), piece[j], other[j]);
    // (A plate rises as one, once the last of it is laid. And beside whatever rises late nothing is up long before it: or what lies between the two would be drawn out into a splinter)
    { const late = new Map<number, number>(), end = g.days.length - 1.9; if ((g.build!.wall ?? g.build!.kind) === 'ledges') { for (let j = 0; j < nj; j++) if (piece[j] >= 0 && lift.ofJ[j] >= 0) late.set(piece[j], Math.max(late.get(piece[j]) ?? 0, Math.min(end, lift.ofJ[j]))); for (let j = 0; j < nj; j++) if (piece[j] >= 0 && lift.ofJ[j] >= 0) lift.ofJ[j] = late.get(piece[j])!; }
      for (let more = 1, k = 0; more && k < 60; k++) { more = 0; for (let e = 0; e < nk; e++) for (let s = 0; s < 2; s++) { const p = ends[e * 2 + s], q = ends[e * 2 + 1 - s]; if (lift.ofJ[p] < 0 || lift.ofJ[q] < 0 || (piece[p] >= 0 && piece[p] !== piece[q])) continue; const t = lift.ofJ[p] - APART * Math.hypot(J[p * 3] - J[q * 3], J[p * 3 + 1] - J[q * 3 + 1], J[p * 3 + 2] - J[q * 3 + 2]); if (t > lift.ofJ[q] + 1e-3) { lift.ofJ[q] = t; more = 1; } } } }
    for (let e = 0; e < nk; e++) {
      const p = ends[e * 2], q = ends[e * 2 + 1]; if (piece[p] < 0 || piece[q] < 0 || lift.ofJ[p] < 0 || lift.ofJ[q] < 0) { lift.ofM[e] = piece[p] < 0 && piece[q] < 0 ? wall!.raise(M[e * 3], M[e * 3 + 1], M[e * 3 + 2], lift.M.subarray(e * 3, e * 3 + 3)) : -1; continue; }
      // (a thread goes with its two ends; and one that runs along such an edge runs straight)
      const on = piece[p] === piece[q] && other[p] >= 0 && other[q] === other[p] ? 1 : 0; lift.ofM[e] = Math.max(lift.ofJ[p], lift.ofJ[q]); for (let c = 0; c < 3; c++) lift.M[e * 3 + c] = (lift.J[p * 3 + c] + lift.J[q * 3 + c]) / 2 + on * ((J[p * 3 + c] + J[q * 3 + c]) / 2 - M[e * 3 + c]);
    }
  }
  // (the lines in it. An arm has none: it has not grown from edge to edge, but on from its end)
  const lines = wall && Float32Array.from({ length: nj }, (_, j) => wall.lines(J[j * 3], J[j * 3 + 1], J[j * 3 + 2]));
  return { arm, ...(g.bone ? { bone: g.bone } : {}), ...(coat ? { coat } : {}), ...(lift ? { lift } : {}), ...(lines ? { lines } : {}), ...(shell ? { plate } : {}), round, pin, inner, gates, cells, junctions: nj, threads: nk, needles, begun, firm, solid, fill, gone, one: group.map((_, i) => root(i)), J, Jn, between: Int32Array.from(between, (v) => index[v]), ends: Int32Array.from(ends), M, Mn, wide, deep, since, form, fat, most, thin, jolt, shook, melt, tender, old, C, Cn, bore, shut, loop, walls };
}
