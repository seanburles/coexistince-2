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
/** the side that it is seen from as it is held so, and which way is up in that picture (what lies on its side is held by the line that it lies along) */
export const seenAs = ({ turn, rise, lean }: Stance): { side: V; up: V } => { const { side, up } = sideOf(turn, rise, lean); return { side, up: lean === 90 ? axisOf(lean) : up }; };
/** how it is first seen, wherever it is seen alone */
export const FIRST = { turn: 290, rise: -8, lean: 0, fov: 19, fill: 0.86 };
/** A month that lies on its side is seen lying: its tail to the left and its front to the right, a little from above. So each of its days is over the same day of the chart below it */
export const LYING: Stance = { turn: -22, rise: 4, lean: 90 };
/** Some kinds do not lie along a line: those that are bars and sheets have grown at both their ends, and lie aslant; a net stands aslant on its roots, and one looks into its mouth; foam stands aslant on its tail, for so round a body with thorns below it, laid flat, would be an animal that walks, and is turned so that no two of its openings are seen by themselves; a spiral is seen from the side on which its fine first end shows within its turns (from elsewhere that closes them to a ring, and a ring about a hole is an eye), with its broad end low and its horns up: with those below it, it would stand on legs; and a shell that has cracked from its middle is seen from above. Their days go outward, and a line from the chart shows where each of them is */
const WOUND: Partial<Record<Laid, Stance>> = { rooms: { turn: 185, rise: 0, lean: 30 }, mantle: { turn: 28, rise: 10, lean: 58 }, waist: { turn: -26, rise: 38, lean: 60 }, basket: { turn: -40, rise: 26, lean: 40 }, shield: { turn: 16, rise: -14, lean: 52 }, slit: { turn: 20, rise: 56, lean: 0 } };
export const straight = (kind?: Laid): boolean => !kind || !WOUND[kind];
export const lyingOf = (kind?: Laid): Stance => (kind && WOUND[kind]) || LYING;
/** and how it is held on its own in a high window: its front up, seen from its back */
export const UPRIGHT: Stance = { turn: 0, rise: 18, lean: 0 };
/** How each kind is held where two of them meet: so that what is its own can be seen, and its front, or its mouth, or where it stands open, is toward the other one. These are for the one on the left; the one on the right is held the other way round */
const HELD: Record<Laid, Stance> = { rooms: { turn: 185, rise: 0, lean: 30 }, mantle: { turn: 28, rise: 10, lean: 52 }, waist: { turn: -30, rise: 34, lean: 58 }, basket: { turn: -40, rise: 22, lean: 40 }, shield: { turn: -20, rise: 6, lean: 34 }, slit: { turn: 20, rise: 50, lean: 10 }, ledges: { turn: 0, rise: 10, lean: 46 } };
/** (a spiral is seen from its one face on the left and from its other on the right, so that it winds the other way round there. And a foam is no more the same on both its sides: on either it is seen from where the most of its openings
 * lie side by side, and no two thorns stand over a single one of them) */
const RIGHT: Partial<Record<Laid, Stance>> = { rooms: { turn: -5, rise: 0, lean: -30 }, shield: { turn: -6, rise: 6, lean: -34 } };
export const heldOf = (kind: Laid, left: boolean): Stance => { const h = HELD[kind]; return left ? h : RIGHT[kind] ?? { turn: -h.turn, rise: h.rise, lean: -h.lean }; };
/** Foam is drawn out slantwise, and its openings with it: those stand steep on what leans the one way, if it is slanted so. On one that is slanted the other way they lie level, and then two of them beside each other are eyes, and one below those is a mouth */
export const steepOf = (held: Stance): 1 | -1 => (held.lean < 0 ? -1 : 1);
/** the line that whoever drags it turns it about: the one of the body's three that stands upright in the picture */
export const axisOf = (lean: number): V => { const c = lean * Math.PI / 180; return [-Math.sin(c), Math.cos(c), 0]; };
/** How one that lies on its side lies in its picture, which is a square: how wide it is to its height there, and where its first day is and where its last, from the left edge to the right. (`trunk` has six numbers to a place along it, and begins each with where that is.) One whose days go round, or outward, has its chart under all of it */
export function lying(outline: ArrayLike<number>, centre: V, trunk: ArrayLike<number>, kind?: Laid): { wide: number; span: [number, number] } {
  const { side, up } = seenAs(lyingOf(kind)), right = unit(cross(up, side)), { at, far, wide } = framed(outline, centre, side, up, FIRST.fov, FIRST.fill), t = Math.tan(FIRST.fov * Math.PI / 360);
  const across = (o: number) => { const v: V = [trunk[o] - at[0], trunk[o + 1] - at[1], trunk[o + 2] - at[2]]; return Number((0.5 + dot(v, right) / (far - dot(v, side)) / t / 2).toFixed(4)); };
  if (!straight(kind)) { const half = FIRST.fill * Math.min(1, wide) / 2; return { wide: Number(wide.toFixed(3)), span: [Number((0.5 - half).toFixed(4)), Number((0.5 + half).toFixed(4))] }; }
  return { wide: Number(wide.toFixed(3)), span: [across(0), across(trunk.length - 6)] };
}
