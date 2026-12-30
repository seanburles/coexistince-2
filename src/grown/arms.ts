// The end of an arm while it goes out.
//
// How the skin lay on each day is known from the growth itself. But just behind the end of an arm there are only a few cells at first, long
// drawn, and they do not always go all round its strand: they slip to one side of it, and find their way back later. In the end that is
// not to be seen any more; while it grows it would be, as an arm that is broken behind its tip.
//
// So there the skin is laid out from how it lies in the end: every junction keeps its own side of the strand all the time. What lies behind
// the end already is where it stays. What is to come is still close together in a short neck behind the end, in the same order, and is left
// behind there one after the other as the end goes on. And the last cell goes with the end.

import type { Net } from './net.ts';
import { clamp, mix, smooth, stands, type Grown, type Moment } from './sim.ts';
import { sunk } from './trunk.ts';

/** how long the neck is, and how much of that its last cell takes; how far behind it the skin is as it grew; and how far out of the body an arm has to be before it has a neck */
const NECK = 0.050, CAP = 0.010, BEHIND = 0.045, OUT = [0.020, 0.070];
interface Arm { /** along its strand: how far each node is, and two ways to the side there, that turn as little as they can */ run: number[]; side: number[][]; over: number[][]; /** where it comes out of the body, and where its skin ends */ wall: number; whole: number; /** its junctions: how far along each lies, how far off the strand for how far the skin stands off there, as two sides; and which way is out there */ js: number[]; at: number[]; x: number[]; y: number[]; n: number[][] }

const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** gives what puts the junctions behind the ends of its arms in their places on a day: `ends` is where those were then; `J` and `N` are where all of them stand, and the way out there */
export function armsOf(g: Grown, net: Pick<Net, 'J' | 'Jn' | 'junctions'>): (t: number, ends: Moment['ends'], J: Float32Array, N: Float32Array) => void {
  const last = g.days.length, arms = g.strands.map((s): Arm => {
    const P = s.path, n = P.length / 4, node = (k: number) => (k < n ? [P[k * 4], P[k * 4 + 1], P[k * 4 + 2]] : [...s.p]), run = [0], side: number[][] = [], over: number[][] = []; let e = [0, 0, 0]; for (let k = 0; k <= n; k++) {
      const a = node(k), b = node(k + 1), c = node(k - 1 < 0 ? 0 : k - 1); if (k) run.push(run[k - 1] + Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])); const t = unit(k < n ? [b[0] - c[0], b[1] - c[1], b[2] - c[2]] : [a[0] - c[0], a[1] - c[1], a[2] - c[2]]); if (!k) e = cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); const u = dot(e, t); e = unit([e[0] - u * t[0], e[1] - u * t[1], e[2] - u * t[2]]); side.push(e); over.push(cross(t, e)); }
    let wall = run[7]; if (g.trunk) { const to = [0, 0, 0, 0]; for (let k = 7; k < n; k++) if (sunk(g.trunk, P[k * 4], P[k * 4 + 1], P[k * 4 + 2], to, 99) > 0) wall = run[k]; }
    return { run, side, over, wall, whole: along(run, s.at, s.q, node), js: [], at: [], x: [], y: [], n: [] };
  });
  for (let j = 0; j < net.junctions; j++) {
    const x = net.J[j * 3], y = net.J[j * 3 + 1], z = net.J[j * 3 + 2]; let best = 1, i = -1, k = 0, f = 0, dx = 0, dy = 0, dz = 0; g.strands.forEach(({ path: P, p }, q) => { const n = P.length / 4; for (let h = 7; h < n; h++) {
      const o = h * 4, end = h + 1 >= n, ux = (end ? p[0] : P[o + 4]) - P[o], uy = (end ? p[1] : P[o + 5]) - P[o + 1], uz = (end ? p[2] : P[o + 6]) - P[o + 2], rx = x - P[o], ry = y - P[o + 1], rz = z - P[o + 2], w = clamp((rx * ux + ry * uy + rz * uz) / (ux * ux + uy * uy + uz * uz + 1e-12)), a = rx - ux * w, b = ry - uy * w, c = rz - uz * w, d = Math.sqrt(a * a + b * b + c * c) / (1.6 * P[o + 3] + 0.014); if (d < best) { best = d; i = q; k = h; f = w; dx = a; dy = b; dz = c; } } });
    if (i < 0) continue; const A = arms[i], s = g.strands[i], e = frame(A, k, f), h = stands(s, k, f, last, s.at), d = [dx, dy, dz], n = net.Jn.subarray(j * 3, j * 3 + 3); A.js.push(j); A.at.push(mix(A.run[k], A.run[k + 1], f)); A.x.push(dot(d, e[0]) / h); A.y.push(dot(d, e[1]) / h); A.n.push([dot(n, e[0]), dot(n, e[1]), dot(n, e[2])]);
  }
  return (t, ends, J, N) => arms.forEach((A, i) => {
    if (i >= ends.length || !A.js.length) return; const s = g.strands[i], P = s.path, { q, at } = ends[i], end = Math.min(A.whole, along(A.run, at, q, (k) => [P[k * 4], P[k * 4 + 1], P[k * 4 + 2]])), much = smooth(OUT[0], OUT[1], end - A.wall); if (much <= 0) return; const first = end - NECK, rest = A.whole - CAP - first;
    A.js.forEach((j, c) => {
      // (where along the strand it is by now)
      const a = A.at[c], m = a <= first ? a : a < A.whole - CAP ? first + (NECK - CAP) * (a - first) / rest : a - A.whole + end, w = much * smooth(first - BEHIND, first, m); if (w <= 0) return;
      let k = 7; while (k + 2 < A.run.length && A.run[k + 1] < m) k++; const f = (m - A.run[k]) / (A.run[k + 1] - A.run[k] || 1), e = frame(A, k, f), h = stands(s, k, f, t, at), n = A.n[c], o = j * 3, l = k + 1 < P.length / 4 ? (k + 1) * 4 : -1; for (let v = 0; v < 3; v++) { const x = mix(P[k * 4 + v], l < 0 ? s.p[v] : P[l + v], f) + (e[0][v] * A.x[c] + e[1][v] * A.y[c]) * h; J[o + v] = mix(J[o + v], x, w); N[o + v] = mix(N[o + v], e[0][v] * n[0] + e[1][v] * n[1] + e[2][v] * n[2], w); }
      const r = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; for (let v = 0; v < 3; v++) N[o + v] /= r;
    });
  });
}
/** how far along a strand a place is that lies on it after its node `k` */
const along = (run: number[], k: number, q: ArrayLike<number>, node: (k: number) => number[]) => { const a = node(Math.floor(k)); return run[Math.floor(k)] + Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]); };
/** the two ways to the side between two nodes, and the way on */
function frame({ side, over }: Arm, k: number, f: number): number[][] { const a = unit([0, 1, 2].map((c) => mix(side[k][c], side[k + 1][c], f))), b0 = [0, 1, 2].map((c) => mix(over[k][c], over[k + 1][c], f)), u = dot(a, b0), b = unit(b0.map((v, c) => v - u * a[c])); return [a, b, cross(a, b)]; }
