// A sheet as it is to be printed: a plate of an even thickness that lies as the sheet lies, with real holes in it.
//
// It is laid out in rows, as the sheet was, and each row in cells: as many as fit, and twice as many where a row has got twice as long. Each
// cell is a frame round its hole. Where a row meets one of more cells they share all their corners, so that there is no gap anywhere: it
// is one closed surface, with a front, a back, the walls of its holes and an edge all round.

import { chance, clamp, mix, smooth } from './sim.ts';
import type { Panel } from './raw.ts';
import { edgeAt, MILKY, SHUTS } from './webs.ts';

/** `half` is half of how thick it has to be, in the body's own measure; and its holes are as much wider as those of the sheet are (`pores`), but never finer than can be printed */
export function plated(p: Panel, t: number, half: number, pores = 1): { pos: number[]; index: number[]; open: number; were: number } | null {
  const end = edgeAt(p.day, 0, p.rows, t), at = (far: number) => { let r = 0; while (r < p.rows - 2 && p.far[r + 1] < far) r++; return r + clamp((far - p.far[r]) / (p.far[r + 1] - p.far[r] || 1)); }, k0 = Math.min(p.rows - 2, Math.floor(end)), reach = mix(p.far[k0], p.far[k0 + 1], end - k0), cell = Math.max(0.026 * clamp(pores, 0.6, 1.7), 6.4 * half); if (reach < cell * 1.5) return null;
  const rows = Math.max(1, Math.round(reach / cell)), high = reach / rows, rowAt = Array.from({ length: rows + 1 }, (_, j) => at(j * high)), long = rowAt.map((r) => { const a = Math.min(p.rows - 2, Math.floor(r)); return mix(p.long[a], p.long[a + 1], r - a); }), first = Math.max(2, Math.round(long[0] / cell)), many: number[] = []; for (let j = 0; j < rows; j++) { let n = j ? many[j - 1] : first; while ((long[j] + long[j + 1]) / 2 / n > 1.45 * cell) n *= 2; many.push(n); }
  let all = 0; const die = chance(7 + p.ring * 31 + (p.side > 0 ? 0 : 13) + p.rows), pos: number[] = [], index: number[] = [], S = (r: number, u: number): number[] => { const a = Math.min(p.rows - 2, Math.max(0, Math.floor(r))), f = r - a, x = clamp(u) * (p.cols - 1), c = Math.min(p.cols - 2, Math.floor(x)), g = x - c, o = (a * p.cols + c) * 3; return [0, 1, 2].map((q) => mix(mix(p.P[o + q], p.P[o + 3 + q], g), mix(p.P[o + p.cols * 3 + q], p.P[o + p.cols * 3 + 3 + q], g), f)); };
  /** a corner on its front and the one behind it: the first is given, and the other comes right after it */
  const put = (r: number, u: number): number => { const e = 0.6 / (p.cols - 1), c = S(r, u), a = S(r, Math.min(1, u + e)), b = S(r, Math.max(0, u - e)), d = S(Math.min(p.rows - 1, r + 0.6), u), g = S(Math.max(0, r - 0.6), u), x = a.map((v, i) => v - b[i]), y = d.map((v, i) => v - g[i]), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1; pos.push(...c.map((v, i) => v + n[i] / l * half), ...c.map((v, i) => v - n[i] / l * half)); return pos.length / 3 - 2; };
  /** a face on its front, and the same on its back the other way round; and a wall between the two, along from one corner to the next */
  const face = (a: number, b: number, c: number) => index.push(a, b, c, a + 1, c + 1, b + 1), wall = (a: number, b: number) => index.push(a, a + 1, b + 1, a, b + 1, b);
  // --- the lines between its rows, each with a corner for every cell on either side of it, and one between ---
  const steps = Array.from({ length: rows + 1 }, (_, j) => 2 * Math.max(many[Math.max(0, j - 1)], many[Math.min(rows - 1, j)])), lines = steps.map((n, j) => Array.from({ length: n + 1 }, (_, i) => put(rowAt[j], i / n))); let open = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < many[j]; i++) {
    const a = steps[j] / many[j], b = steps[j + 1] / many[j], rim: number[] = [], where: [number, number][] = []; for (let k = 0; k <= a; k++) { rim.push(lines[j][i * a + k]); where.push([k / a - 0.5, -0.5]); } for (let k = b; k >= 0; k--) { rim.push(lines[j + 1][i * b + k]); where.push([k / b - 0.5, 0.5]); }
    const wide = (long[j] + long[j + 1]) / 2 / many[j], /* (the further out the more of them have closed, as on the sheet itself) */ still = 1 - smooth(SHUTS[0], SHUTS[1], smooth(MILKY[0], MILKY[1], (j + 0.5) * high) - SHUTS[2] * die()), hx = (wide / 2 - 1.12 * half) / wide * still, hy = (high / 2 - 1.12 * half) / high * still, r = mix(rowAt[j], rowAt[j + 1], 0.5), u = (i + 0.5) / many[j], m = rim.length, shut = j === rows - 1 || j === 0 || Math.min(hx * wide, hy * high) < 0.55 * half;
    if (still > 0.5 && j && j < rows - 1) all++; if (shut) { const c = put(r, u); for (let k = 0; k < m; k++) face(rim[k], rim[(k + 1) % m], c); continue; } open++;
    const N = 10, ring = Array.from({ length: N }, (_, k) => { const q = -0.75 * Math.PI + k / N * 2 * Math.PI, x = Math.cos(q) * hx, y = Math.sin(q) * hy; return { v: put(mix(rowAt[j], rowAt[j + 1], 0.5 + y), (i + 0.5 + x) / many[j]), q }; });
    // (round between the frame and the hole, always on with the one that lags behind)
    const turn = (q: number) => (q + 0.75 * Math.PI + 4 * Math.PI) % (2 * Math.PI), ang = where.map(([x, y], k) => (k ? turn(Math.atan2(y, x)) : 0)); let x = 0, y = 0; while (x < m || y < N) { const nx = x < m ? (x + 1 === m ? 2 * Math.PI : ang[x + 1]) : 99, ny = y < N ? (y + 1) / N * 2 * Math.PI : 99; if (nx <= ny) { face(rim[x % m], rim[(x + 1) % m], ring[y % N].v); x++; } else { face(rim[x % m], ring[(y + 1) % N].v, ring[y % N].v); y++; } } for (let k = 0; k < N; k++) wall(ring[(k + 1) % N].v, ring[k].v);
  }
  for (let k = 0; k < steps[0]; k++) wall(lines[0][k], lines[0][k + 1]); for (let k = steps[rows]; k > 0; k--) wall(lines[rows][k], lines[rows][k - 1]); for (let j = 0; j < rows; j++) { wall(lines[j][steps[j]], lines[j + 1][steps[j + 1]]); wall(lines[j + 1][0], lines[j][0]); }
  return { pos, index, open, were: Math.max(open, all) };
}
