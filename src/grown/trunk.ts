// The trunk of a body that is a month lying on its side.
//
// Its tail is the first day of the month and its front the last: every day lays one slice more on it, all of them equally long. How broad
// that slice is, is the doing of the place's own reading on that day (laid.ts). So the outline of the body and the line in the chart
// below it are one and the same line.
//
// It has a back and a belly, a left and a right. What is said here is only where a place lies on it: on which day, how far out to the
// side, and how far up its back.

import { clamp, mix, smooth } from './sim.ts';

/** what is kept of a slice: x, y, z of its middle, half its breadth, half its height, the day it was laid, how far a sheet reaches out at its sides, and how high the rim of that stands */
export const SLICE = 8;
/** how much flatter its belly is than its back; and how far its two ends stand out beyond the first and the last of its slices, for how high they are */
const BELLY = 0.80, CAP = 0.85;
/** half as thick as a sheet is; in how many days it comes out to its full breadth; and from which day to which it falls in */
const SHEET = 0.026, COMES = 1.2, FALLS = [1.0, 4.6];

/** A shell with ledges goes forward as a bud does: a slice of it is narrow when it is laid, and opens to its full breadth in the days after that. So its living end is a tip. As a great smooth dome, with a first ledge under it, it would look like a head */
const BUD = 0.30, LEAST = 0.085; export const OPENS = 5.4;
const part = (age: number) => mix(BUD, 1, 1 - (1 - clamp(age / OPENS)) ** 1.4);
/** how broad such a slice is at an age, if it is to be so broad; and how broad it is to be, if it is so broad by then */
export const opened = (full: number, age: number): number => Math.max(Math.min(full, LEAST), full * part(age));
export const meant = (now: number, age: number): number => now / part(age);
/** where something on its wall is by a day: it goes outward with the slice it lies on (`rides`: the middle of that, its day, and how broad it is in the end) until that has opened */
export const there = (at: number[], rides: number[] | undefined, day: number): number[] => { if (!rides) return at; const [x, y, z, from, full] = rides, k = opened(full, day - from) / full; return [x + (at[0] - x) * k, y + (at[1] - y) * k, z + (at[2] - z) * k]; };

export interface Spot { /** at which slice, and what part of the way to the next */ at: number; day: number; /** how far out to the right, up the back, and beyond its end (less than nothing: before its beginning) */ side: number; up: number; past: number; /** half as broad and half as high as it is there, how fast that changes, how far its sheets reach and how high their rims stand */ w: number; h: number; dw: number; dh: number; fin: number; fold: number; dfold: number; /** the way it goes, the way to the right, and the way up from its back */ a: number[]; e: number[]; n: number[] }
const S: Spot = { at: 0, day: 0, side: 0, up: 0, past: 0, w: 0, h: 0, dw: 0, dh: 0, fin: 0, fold: 0, dfold: 0, a: [0, 1, 0], e: [1, 0, 0], n: [0, 0, 1] };

/** where a place lies on it. (What it gives back is used again the next time) */
export function spot(T: number[], x: number, y: number, z: number): Spot {
  const last = T.length / SLICE - 1; if (last < 1) { S.at = 0; S.day = T[5]; S.side = x - T[0]; S.past = y - T[1]; S.up = z - T[2]; S.w = T[3]; S.h = T[4]; S.fin = T[6]; S.fold = T[7]; S.dw = S.dh = S.dfold = 0; S.a[0] = S.a[2] = 0; S.a[1] = 1; S.e[0] = 1; S.e[1] = S.e[2] = 0; S.n[0] = S.n[1] = 0; S.n[2] = 1; return S; }
  let f = clamp((y - T[1]) / (T[last * SLICE + 1] - T[1] || 1)) * last;
  for (let turn = 0; ; turn++) {
    const i = Math.min(last - 1, Math.floor(f)), u = f - i, o = i * SLICE, q = o + SLICE, p = Math.max(0, i - 1) * SLICE, r = Math.min(last, i + 2) * SLICE;
    let ax = mix(T[q] - T[p], T[r] - T[o], u), ay = mix(T[q + 1] - T[p + 1], T[r + 1] - T[o + 1], u), az = mix(T[q + 2] - T[p + 2], T[r + 2] - T[o + 2], u); const l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= l; ay /= l; az /= l;
    const dx = x - mix(T[o], T[q], u), dy = y - mix(T[o + 1], T[q + 1], u), dz = z - mix(T[o + 2], T[q + 2], u), s = dx * ax + dy * ay + dz * az, long = Math.hypot(T[q] - T[o], T[q + 1] - T[o + 1], T[q + 2] - T[o + 2]) || 1e-6, to = clamp(f + s / long, 0, last);
    if (turn < 2 && Math.abs(to - f) > 0.05) { f = to; continue; }
    // (the way to the right is always level: it never rolls about itself)
    const k = Math.sqrt(Math.max(1e-9, 1 - ax * ax)), ex = k, ey = -ax * ay / k, ez = -ax * az / k, nx = ey * az - ez * ay, ny = ez * ax - ex * az, nz = ex * ay - ey * ax;
    S.at = f; S.day = mix(T[o + 5], T[q + 5], u); S.side = dx * ex + dy * ey + dz * ez; S.up = dx * nx + dy * ny + dz * nz; S.past = (f <= 0 && s < 0) || (f >= last && s > 0) ? s : 0;
    S.w = mix(T[o + 3], T[q + 3], u); S.h = mix(T[o + 4], T[q + 4], u); S.fin = mix(T[o + 6], T[q + 6], u); S.fold = mix(T[o + 7], T[q + 7], u); S.dw = S.past ? 0 : (T[q + 3] - T[o + 3]) / long; S.dh = S.past ? 0 : (T[q + 4] - T[o + 4]) / long; S.dfold = S.past ? 0 : (T[q + 7] - T[o + 7]) / long;
    S.a[0] = ax; S.a[1] = ay; S.a[2] = az; S.e[0] = ex; S.e[1] = ey; S.e[2] = ez; S.n[0] = nx; S.n[1] = ny; S.n[2] = nz; return S;
  }
}

/** how far out on the sheet at its side a place lies, for how far that reaches by a day: nothing by the trunk, one at the rim, and more beyond it. Less than nothing where there is none */
export const onSheet = (s: Spot, now: number): number => { if (s.fin <= 0.001 || s.past) return -1; const reach = s.fin * smooth(0, COMES, now - s.day), out = Math.abs(s.side) - 0.88 * s.w; return out < 0 || reach < 0.004 ? -1 : out / reach; };

/** How deep a place lies in it on a day (less than nothing: outside), and which way is out from there. The fourth number of that is how fast the skin clings to it: a sheet holds it on both its faces, or it would span the folds as a tent does */
export function sunk(T: number[], x: number, y: number, z: number, out: number[], now = 1e9): number {
  const s = spot(T, x, y, z), h = s.up < 0 ? s.h * BELLY : s.h, c = CAP * Math.min(s.w, s.h), a = s.side / s.w, b = s.up / h, p = s.past / c, f = Math.sqrt(a * a + b * b + p * p); out[3] = 0;
  let deep = -9; if (f <= 1.5) {
    // (as far as the place on it that has the same slope: true near its wall, and near enough in the middle)
    const gx = a / s.w, gy = b / h, gz = s.past ? p / c : -(a * a * s.dw / s.w + b * b * s.dh / h), l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1e-9; for (let q = 0; q < 3; q++) out[q] = (s.e[q] * gx + s.n[q] * gy + s.a[q] * gz) / l; deep = (1 - f) * Math.max(f, 0.25) / l;
  }
  if (s.fin <= 0.001 || s.past) return deep;
  // (Its sides come out full, as those of a ray are. Then they fall in, day by day, until they are thin sheets; and as they do they fold)
  const age = now - s.day, reach = s.fin * smooth(0, COMES, age), R = 0.88 * s.w + reach, L = mix(Math.min(0.9 * s.h, 0.42 * R), SHEET, smooth(FALLS[0], FALLS[1], age)), side = Math.abs(s.side), sx = s.side < 0 ? -1 : 1, t = reach > 0.004 ? clamp((side - 0.88 * s.w) / reach) : 0, wave = smooth(FALLS[0], FALLS[1] + 0.6, age), rim = Math.pow(t, 1.3) * wave, off = s.up - s.fold * rim, u = side / R, v = off / L, F = u * u * u * u + v * v; if (F > 6) return deep;
  const slope = t > 0 && t < 1 ? 1.3 * Math.pow(t, 0.3) * s.fold * wave / Math.max(0.02, reach) : 0, along = s.dfold * rim, gy = 2 * v / L, gx = 4 * u * u * u / R - gy * slope, gz = -gy * along, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1e-9, in2 = Math.min(L, (1 - F) / l); if (in2 < -0.09) return deep;
  if (in2 > deep) { for (let q = 0; q < 3; q++) out[q] = (s.e[q] * sx * gx + s.n[q] * gy + s.a[q] * gz) / l; out[3] = smooth(0.02, 0.25, t); return in2; }
  return deep;
}
