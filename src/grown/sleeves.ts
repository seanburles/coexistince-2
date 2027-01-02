// Each bar in a skin of its own, for as long as it is young.
//
// All bars of a body are one smooth surface (bars.ts). But that is so only once all of them are there. Where two of them part there is a web between them in the end, and no skin on the
// inner sides of the two; and where one is to come out of another, that has no skin at its foot. So while they grow something would always be missing there, or be drawn out from one
// of them to the other. That is why each bar has a skin for itself too: a tube that is closed, and round at both ends. It is seen first. The smooth surface lies inside of it
// until then, and comes up out of it when all is there that it is to go over; and then the tube goes back into the middle of its bar.

import type { Bars } from './bars.ts';
import { clamp } from './sim.ts';

/** how thick such a skin is, against its bar: it is to lie a little below the smooth surface in the end */
const WIDE = 0.98;
/** and how far one of its rings is from the next, by how thick it is there: and no nearer, and no further */
const STEP = 1.1, FINE = 0.5, NEAR = 0.013, FAR = 0.024;
/** an end that is thicker than this is a half ball. (Any other ends in a point) */
const BLUNT = 0.004;

/** `all`: of each bar one place after another (x, y, z, how thick, and the day), and what each comes out of when it is young, if that is not the place itself. `round`: how many corners a ring has round a bar that is so thick (they are always even). `fine`: it is not
 *  rounded once more where it is drawn, so its rings lie closer. (`on`: what belongs to one that comes before it here. Until it is there it lies at the end of that, wherever that has got to) */
export function sleevesOf(all: { at: ArrayLike<number>; axis?: ArrayLike<number>; clear?: number; on?: number }[], round: (r: number) => number, fine = false): Bars {
  const P: number[] = [], C: number[] = [], A: number[] = [], N: number[] = [], day: number[] = [], broad: number[] = [], clear: number[] = [], from: number[] = [], order: number[] = [], quads: number[] = [], made: { first: number; sides: number; rings: number[][] }[] = [];
  for (const [i, s] of all.entries()) {
    const { at } = s, n = at.length / 5, far = new Float64Array(n); let most = 0; for (let k = 0; k < n; k++) { most = Math.max(most, at[k * 5 + 3]); if (k) far[k] = far[k - 1] + Math.hypot(at[k * 5] - at[k * 5 - 5], at[k * 5 + 1] - at[k * 5 - 4], at[k * 5 + 2] - at[k * 5 - 3]); }
    const long = far[n - 1]; if (n < 2 || long < 1e-5) continue;
    // --- its rings, one after another along it: x, y, z, how thick, the day, and what it comes out of ---
    const rings: number[][] = []; let j = 0; const ring = (d: number) => { while (j + 2 < n && far[j + 1] < d) j++; const u = clamp((d - far[j]) / (far[j + 1] - far[j] || 1)), a = s.axis ?? at, w = s.axis ? 3 : 5, r: number[] = []; for (let c = 0; c < 5; c++) r.push(at[j * 5 + c] + (at[j * 5 + 5 + c] - at[j * 5 + c]) * u); for (let c = 0; c < 3; c++) r.push(a[j * w + c] + (a[j * w + w + c] - a[j * w + c]) * u); rings.push(r); return r[3]; };
    for (let d = 0; ;) { const step = clamp((fine ? FINE : STEP) * ring(d), fine ? 0.6 * NEAR : NEAR, FAR); if (d >= long) break; d = long - d < 1.5 * step ? long : d + step; }
    const m = rings.length, sides = round(most), first = P.length / 3, way = rings.map((_, k) => { const a = rings[Math.max(0, k - 1)], b = rings[Math.min(m - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; });
    // (which way its first corner lies from the middle: that is handed on from ring to ring, and never turns)
    let u = Math.abs(way[0][1]) < 0.8 ? [-way[0][2], 0, way[0][0]] : [0, way[0][2], -way[0][1]]; const side: number[][][] = way.map((t) => { const q = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = [u[0] - q * t[0], u[1] - q * t[1], u[2] - q * t[2]]; const l = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / l, u[1] / l, u[2] / l]; return [u, [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]]; });
    const put = (k: number, x: number, y: number, z: number, of: number) => { const r = rings[k], l = Math.hypot(x, y, z) || 1; for (const [to, v] of [[P, [x, y, z]], [C, null], [A, null], [N, [x / l, y / l, z / l]]] as const) for (let c = 0; c < 3; c++) to.push(to === P ? r[c] + WIDE * r[3] * v![c] : to === C ? r[c] : to === A ? r[5 + c] : v![c]); day.push(r[4]); broad.push(r[3]); clear.push(s.clear ?? 0); from.push(of); };
    const about = (k: number, on: number, out: number, of: (q: number) => number) => { const o = P.length / 3, [a, b] = side[k], t = way[k]; for (let q = 0; q < sides; q++) { const x = out * Math.cos(2 * Math.PI * q / sides), y = out * Math.sin(2 * Math.PI * q / sides); put(k, a[0] * x + b[0] * y + t[0] * on, a[1] * x + b[1] * y + t[1] * on, a[2] * x + b[2] * y + t[2] * on, of(q)); } return o; };
    const wall = (a: number, b: number) => { for (let q = 0; q < sides; q++) { const w = (q + 1) % sides; quads.push(a + q, a + w, b + w, b + q); } };
    // (each ring lies in the one beside it that was there before it, until it is there itself)
    const turn = rings.map((_, k) => k).sort((a, b) => rings[a][4] - rings[b][4] || a - b), rank = new Int32Array(m); turn.forEach((k, i) => (rank[k] = i)); const before = (k: number) => { const a = k > 0 ? rank[k - 1] : m, b = k + 1 < m ? rank[k + 1] : m, l = Math.min(a, b); return l < rank[k] ? turn[l] : k; };
    made[i] = { first, sides, rings }; const own = s.on === undefined ? undefined : made[s.on], tip = (k: number) => { const [x, y, z, , t] = rings[k]; let best = -1, d = Infinity; own!.rings.forEach((r, j) => { const e = (r[0] - x) ** 2 + (r[1] - y) ** 2 + (r[2] - z) ** 2; if (r[4] <= t + 1e-6 && e < d) { d = e; best = j; } }); return best; };
    for (let k = 0; k < m; k++) { const b = before(k), j = own && b === k ? tip(k) : -1; about(k, 0, 1, j < 0 ? (q) => first + b * sides + q : (q) => own!.first + j * own!.sides + Math.round(q * own!.sides / sides) % own!.sides); } for (let k = 0; k + 1 < m; k++) wall(first + k * sides, first + (k + 1) * sides); for (const k of turn) for (let q = 0; q < sides; q++) order.push(first + k * sides + q);
    for (const [k, to] of [[0, -1], [m - 1, 1]]) {
      const rim = first + k * sides; let last = rim; const join = (o: number) => { if (to > 0) wall(last, o); else wall(o, last); for (let q = 0; q < sides; q++) order.push(o + q); last = o; };
      if (rings[k][3] > BLUNT) for (const a of fine ? [0.40, 0.80, 1.18] : [0.62, 1.12]) join(about(k, to * Math.sin(a), Math.cos(a), (q) => rim + q));
      const top = P.length / 3; put(k, way[k][0] * to, way[k][1] * to, way[k][2] * to, rim); order.push(top); for (let q = 0; q < sides; q += 2) { const a = last + q, b = last + q + 1, c = last + (q + 2) % sides; if (to > 0) quads.push(top, a, b, c); else quads.push(top, c, b, a); }
    }
  }
  const corners = P.length / 3, f = (a: number[]) => Float32Array.from(a); return { corners, quads: Uint32Array.from(quads), P: f(P), C: f(C), A: f(A), N: f(N), day: f(day), broad: f(broad), clear: f(clear), from: Int32Array.from(from), order: Uint32Array.from(order) };
}
