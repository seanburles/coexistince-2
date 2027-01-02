// Salt that has set on a body: crystals with flat faces, each of them grown from its middle outward.
//
// There are two sorts, and a crust of small cubes. Where the water rises a crystal has time, and its edges grow sooner than its faces: so it is a cube whose face
// goes down in steps, one square within another. Where the water draws back the salt gets strong, and grows fastest at the corners: a cross, with branches at
// right angles on each of its arms, that are shorter the further out they are. Every edge has a narrow bevel, so that it stays sharp however finely it is drawn.

import type { Bars } from './bars.ts';
import type { V3 } from './sheets.ts';
import { clamp, mix } from './sim.ts';
import { unit } from './raw.ts';
import { faced } from './walled.ts';

/** a crystal: its sort, where its middle is, the way its face looks and the way one of its edges runs; half of how wide it is, and of how high; the day on which it sets, and a number of its own */
export interface Salt { sort: 'steps' | 'cross' | 'cube'; at: V3; up: V3; along: V3; half: number; high: number; day: number; own: number; /** the place on the wall that it stands on: it grows out of that, and is one thing at any time */ foot?: V3; /** which of the branches of a cross are not there, as they would be under the wall (`twigsOf`) */ sunk?: boolean[]; /** and the corner of that wall that it goes along with, as long as that still settles */ on?: number }

/** which way it looks, and its two sides */
export const frameOf = (s: Salt): { n: V3; x: V3; y: V3 } => { const n = unit(s.up), f = s.along[0] * n[0] + s.along[1] * n[1] + s.along[2] * n[2], x = unit([s.along[0] - n[0] * f, s.along[1] - n[1] * f, s.along[2] - n[2] * f]); return { n, x, y: [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]] }; };
/** the branches on the four arms of a cross that goes out so far, the longest nearest to its middle: which arm it is on (`cx`, `cy`), how far out it leaves that, to which side, how far it goes, and how thick and how high it is */
export const twigsOf = (a: number, w = 0.085 * a) => { const many = a > 0.075 ? 4 : 3; return [[1, 0], [0, 1], [-1, 0], [0, -1]].flatMap(([cx, cy]) => Array.from({ length: many }, (_, k) => { const d = mix(0.30, 0.90, k / (many - 1)) * a; return [1, -1].map((side) => ({ cx, cy, d, side, reach: 0.62 * (a - d) + 0.10 * a, thin: mix(0.74, 0.52, k / (many - 1)) * w, high: mix(0.82, 0.64, k / many) })); }).flat()); };

/** how a flake stands on a ridge: on its corner, and leaning over along it. (A square goes into the ridge by that corner, so far of its size (`deep`); and a cross by the ends of two of its arms, that lie less deep, so it stands lower) */
export function flakeOn(on: { out: (a: number, t: number) => V3; along: (a: number, t: number) => V3; mid: (a: number, t: number) => V3; half: (a: number, t: number) => number }, a: number, t: number, size: number, lean: number, sort: Salt['sort'], deep: number, turn = 0): Pick<Salt, 'at' | 'up' | 'along' | 'half' | 'high' | 'foot'> {
  const n = on.out(a, t), g = on.along(a, t), o = unit([n[1] * g[2] - n[2] * g[1], n[2] * g[0] - n[0] * g[2], n[0] * g[1] - n[1] * g[0]]), up = unit([0, 1, 2].map((c) => g[c] * Math.cos(lean) + n[c] * Math.sin(lean))), p = unit([up[1] * o[2] - up[2] * o[1], up[2] * o[0] - up[0] * o[2], up[0] * o[1] - up[1] * o[0]]), m = on.mid(a, t), h = on.half(a, t), w = Math.PI / 4 + turn, s = Math.sign(p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) || 1;
  return { at: [0, 1, 2].map((c) => m[c] + n[c] * h * 0.6 + s * p[c] * (sort === 'cross' ? 0.34 : deep) * size) as V3, up, along: [0, 1, 2].map((c) => p[c] * Math.cos(w) + o[c] * Math.sin(w)) as V3, half: size, high: Math.max(0.0035, 0.085 * size), foot: [0, 1, 2].map((c) => m[c] + n[c] * h * 0.4) as V3 };
}

/** how far one line is from the next on its faces */
const LINE = 0.0062;
/** (A flake of steps is one closed piece. A cross is several, that go into one another: its middle, its arms and their branches) */
export function saltsOf(all: Salt[], least = 0): Bars & { parts: number } {
  let parts = 0; const P: number[] = [], C: number[] = [], day: number[] = [], lines: number[] = [], broad: number[] = [], clear: number[] = [], rides: number[] = [], quads: number[] = [];
  for (const s of all) {
    const { n, x, y } = frameOf(s);
    /** round a square whose middle is at (u, v), with its corners taken off by `c`: eight corners, at a height; laid so many days after the crystal had set */
    const round = (u: number, v: number, a: number, b: number, c: number, z: number, wait: number): number[] => [[a, -b + c], [a, b - c], [a - c, b], [c - a, b], [-a, b - c], [-a, c - b], [c - a, -b], [a - c, -b]].map(([p, q]) => { const X = u + p, Y = v + q; P.push(...[0, 1, 2].map((k) => s.at[k] + x[k] * X + y[k] * Y + n[k] * z)); C.push(...(s.foot ?? [0, 1, 2].map((k) => s.at[k] + x[k] * u + y[k] * v))); day.push(s.day + wait); lines.push(Math.max(Math.abs(X), Math.abs(Y)) / LINE + s.own * 3); broad.push(0.02); clear.push(mix(0.45, 0.80, s.own)); rides.push(s.on ?? -1); return day.length - 1; });
    const strip = (a: number[], b: number[]) => { for (let e = 0; e < 8; e++) { const g = (e + 1) % 8; quads.push(a[e], a[g], b[g], b[e]); } }, lid = (l: number[], up: boolean) => { for (const q of [[1, 2, 3, 4], [0, 1, 4, 5], [5, 6, 7, 0]]) { const w = q.map((i) => l[i]); quads.push(...(up ? w : w.reverse())); } };
    /** a solid with square rounds: said from the middle of its under side outward, up, and in again to the middle of its upper one, corner by corner (how wide, and how high) */
    const turned = (u: number, v: number, a: number, b: number, side: [number, number, number?][]) => {
      parts++; const bevel = Math.min(0.05 * Math.min(a, b) + 0.0006, 0.004), rounds: number[][] = [], put = (w: number, z: number, wait: number) => rounds.push(round(u, v, a - w, b - w, Math.min(bevel, 0.4 * Math.min(a - w, b - w)), z, wait));
      side.forEach(([w, z, wait = 0], i) => { const [w0, z0] = side[i - 1] ?? [Math.min(a, b), z], [w1, z1] = side[i + 1] ?? [Math.min(a, b), z], step = (w2: number, z2: number): [number, number] => { const l = Math.hypot(w2 - w, z2 - z) || 1, k = Math.min(bevel, 0.35 * l) / l; return [w + (w2 - w) * k, z + (z2 - z) * k]; }; put(...step(w0, z0), wait); put(...step(w1, z1), wait); });
      for (let k = 0; k + 1 < rounds.length; k++) strip(rounds[k], rounds[k + 1]); lid(rounds[0], false); lid(rounds[rounds.length - 1], true);
    };
    const a = Math.max(s.half, 1.6 * least), h = Math.max(s.high, 1.3 * least);
    if (s.sort === 'steps') { const many = a > 0.07 ? 4 : a > 0.04 ? 3 : 2, side: [number, number, number?][] = [[0, -h], [0, h]], wide = 0.80 * a / many, deep = Math.min(0.95 * h / many, 0.60 * wide); for (let k = 1; k <= many; k++) side.push([k * wide * (1.06 - 0.06 * k), h - (k - 1) * deep], [k * wide * (1.06 - 0.06 * k), h - k * deep]); turned(0, 0, a, a, side); }
    else if (s.sort === 'cube') turned(0, 0, a, a * mix(0.8, 1, s.own), [[0, -h], [0, h]]);
    else {
      // (its arms, the thickest in the middle; and on each of them branches, the longest nearest to the middle)
      const w = Math.max(0.085 * a, 1.1 * least), z = Math.max(0.45 * h, least), box = (u: number, v: number, p: number, q: number, high: number) => turned(u, v, p, q, [[0, -high], [0, high]]); box(0, 0, 1.9 * w, 1.9 * w, 1.25 * z);
      const from = 1.5 * w, mid = (from + a) / 2, l = (a - from) / 2; for (const [cx, cy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) box(cx * mid, cy * mid, cx ? l : w, cx ? w : l, z);
      twigsOf(a, w).forEach(({ cx, cy, d, side, reach, thin, high }, i) => { if (s.sunk?.[i] || reach < 1.6 * thin) return; const off = side * (w * 0.6 + reach / 2); box(cx * d + (cx ? 0 : off), cy * d + (cx ? off : 0), cx ? thin : reach / 2, cx ? reach / 2 : thin, z * high); });
    }
  }
  const n = day.length, F = (a: number[]) => Float32Array.from(a), b: Bars & { parts: number } = { parts, corners: n, quads: Uint32Array.from(quads), P: F(P), C: F(C), A: F(C), N: new Float32Array(n * 3), day: F(day), broad: F(broad), clear: F(clear), lines: F(lines), ...(rides.some((v) => v >= 0) ? { rides: Int32Array.from(rides) } : {}), from: Int32Array.from({ length: n }, (_, i) => i), order: Uint32Array.from({ length: n }, (_, i) => i) }; faced(b); void clamp; return b;
}
