// Where to look at a body from, for all of it to be in the picture.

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
/** how it is first seen, wherever it is seen alone */
export const FIRST = { turn: 290, rise: -8, lean: 0, fov: 19, fill: 0.86 };
