// Where to look at a body from, for all of it to be in the picture.

import type { Laid } from './laid.ts';

type V = [number, number, number];
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

/** from which side it is seen, and which way is up there: so many degrees round, so many up, and leaning by so many */
export function sideOf(turn: number, rise: number, lean = 0): { side: V; up: V } {
  const a = turn * Math.PI / 180, b = rise * Math.PI / 180, c = lean * Math.PI / 180, side: V = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], across: V = [Math.cos(a), 0, -Math.sin(a)], up = cross(side, across);
  return { side, up: [0, 1, 2].map((i) => up[i] * Math.cos(c) - across[i] * Math.sin(c)) as V };
}
/** Of `all` (x, y, z, one after another) what its middle is in the picture, and from how far off it takes up `fill` of it, by the longer of its two sides. `wide` is how wide it is to its height there */
export function framed(all: ArrayLike<number>, centre: V, side: V, upward: V, fov: number, fill: number): { at: V; far: number; wide: number } {
  const right = unit(cross(upward, side)), up = cross(side, right), at: V = [...centre], v: V = [0, 0, 0], t = Math.tan(fov * Math.PI / 360); let far = 8, wide = 1;
  for (let k = 0; k < 8; k++) {
    let l = 9, r = -9, b = 9, u = -9; for (let i = 0; i < all.length; i += 3) { for (let c = 0; c < 3; c++) v[c] = all[i + c] - at[c]; const z = far - dot(v, side), x = dot(v, right) / z / t, y = dot(v, up) / z / t; l = Math.min(l, x); r = Math.max(r, x); b = Math.min(b, y); u = Math.max(u, y); }
    for (let c = 0; c < 3; c++) at[c] += (right[c] * (l + r) + up[c] * (b + u)) / 2 * far * t; wide = (r - l) / (u - b); far *= Math.max(u - b, r - l) / 2 / fill;
  }
  return { at, far, wide };
}
/** from which side a body is seen, and how it is held there: so many degrees round, so many up, and leaning by so many */
export interface Stance { turn: number; rise: number; lean: number }
/** how it is first seen, wherever it is seen alone */
export const FIRST = { turn: 290, rise: -8, lean: 0, fov: 19, fill: 0.86 };
/** A month that lies on its side is seen lying: its tail to the left and its front to the right, a little from above. So each of its days is over the same day of the chart below it */
export const LYING: Stance = { turn: -22, rise: 4, lean: 90 };
/** Two kinds do not lie along a line. A shell that winds is seen from its side, and a round shield from over its plates: their days go round, or outward, and a line from the chart shows where each of them is */
const WOUND: Partial<Record<Laid, Stance>> = { ledges: { turn: 78, rise: 6, lean: 0 }, shield: { turn: 25, rise: -48, lean: 0 } };
export const straight = (kind?: Laid): boolean => !kind || !WOUND[kind];
export const lyingOf = (kind?: Laid): Stance => (kind && WOUND[kind]) || LYING;
/** and how it is held on its own in a high window: its front up, seen from its back */
export const UPRIGHT: Stance = { turn: 0, rise: 18, lean: 0 };
/** How each kind is held where two of them meet: so that what is its own can be seen, and its front, or its mouth, or where it stands open, is toward the other one. These are for the one on the left; the one on the right is held the other way round */
const HELD: Record<Laid, Stance> = { rooms: { turn: 20, rise: 8, lean: 0 }, mantle: { turn: -10, rise: 10, lean: 35 }, waist: { turn: 20, rise: 10, lean: 0 }, basket: { turn: 20, rise: 14, lean: 0 }, shield: { turn: 25, rise: -48, lean: 0 }, slit: { turn: -36, rise: 12, lean: 8 }, ledges: { turn: 78, rise: 6, lean: 0 } };
export const heldOf = (kind: Laid, left: boolean): Stance => { const h = HELD[kind]; return left ? h : { turn: -h.turn, rise: h.rise, lean: -h.lean }; };
/** the line that whoever drags it turns it about: the one of the body's three that stands upright in the picture */
export const axisOf = (lean: number): V => { const c = lean * Math.PI / 180; return [-Math.sin(c), Math.cos(c), 0]; };
/** How one that lies on its side lies in its picture, which is a square: how wide it is to its height there, and where its first day is and where its last, from the left edge to the right. (`trunk` has six numbers to a place along it, and begins each with where that is.) One whose days go round, or outward, has its chart under all of it */
export function lying(outline: ArrayLike<number>, centre: V, trunk: ArrayLike<number>, kind?: Laid): { wide: number; span: [number, number] } {
  const { turn, rise, lean } = lyingOf(kind), { side } = sideOf(turn, rise, lean), up = axisOf(lean), right = unit(cross(up, side)), { at, far, wide } = framed(outline, centre, side, up, FIRST.fov, FIRST.fill), t = Math.tan(FIRST.fov * Math.PI / 360);
  const across = (o: number) => { const v: V = [trunk[o] - at[0], trunk[o + 1] - at[1], trunk[o + 2] - at[2]]; return Number((0.5 + dot(v, right) / (far - dot(v, side)) / t / 2).toFixed(4)); };
  if (!straight(kind)) { const half = FIRST.fill * Math.min(1, wide) / 2; return { wide: Number(wide.toFixed(3)), span: [Number((0.5 - half).toFixed(4)), Number((0.5 + half).toFixed(4))] }; }
  return { wide: Number(wide.toFixed(3)), span: [across(0), across(trunk.length - 6)] };
}
