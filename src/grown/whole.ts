// Whether a body came out whole. That its bone is closed and in one piece is seen in the print (src/export/stl.ts); these two look at how
// its skin held while it grew, where that would be closed and yet not good to see.

import type { grow } from './sim.ts';
import type { Print } from './print.ts';
import type { V3 } from './sheets.ts';
import { sunk } from './trunk.ts';

type Grown = ReturnType<typeof grow>;

/** How many cells were torn far wider than the rest: there should be none. (Where a body grew last its pores stand wide open as yet: those come to some forty times the usual one) */
export function torn(g: Grown): number {
  const { x, ring, count, dead } = g.skin, all: number[] = [];
  for (let v = 0; v < count; v++) if (!dead[v]) { const R = ring[v], o = v * 3; let s = 0; for (let k = 0; k < R.length; k++) { const a = R[k] * 3, b = R[(k + 1) % R.length] * 3, p = [0, 1, 2].map((c) => x[a + c] - x[o + c]), q = [0, 1, 2].map((c) => x[b + c] - x[o + c]); s += Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]); } all.push(s / 6); }
  all.sort((a, b) => a - b); const most = Math.max(90 * all[all.length >> 1], 0.045); return all.filter((v) => v > most).length;
}

/** How many arms had their skin drawn off them, so that a bare thread is left between the body and what still stands of the arm: there should be none. Along each of them, out of the body, it is asked whether that place lies within the skin: seen from within a closed surface fills all of the view, and from outside none of it */
export function bare(g: Grown): number {
  const { x, ring, count, dead } = g.skin, T = g.trunk; if (!T?.length || !g.strands.length) return 0; const all: number[] = [], to = [0, 0, 0, 0];
  for (let v = 0; v < count; v++) if (!dead[v]) { const R = ring[v]; for (let k = 0; k < R.length; k++) { const a = R[k], b = R[(k + 1) % R.length]; if (v < a && v < b) all.push(v * 3, a * 3, b * 3); } }
  const within = (px: number, py: number, pz: number) => {
    let seen = 0; for (let k = 0; k < all.length; k += 3) {
      const a = all[k], b = all[k + 1], c = all[k + 2], ax = x[a] - px, ay = x[a + 1] - py, az = x[a + 2] - pz, bx = x[b] - px, by = x[b + 1] - py, bz = x[b + 2] - pz, cx = x[c] - px, cy = x[c + 1] - py, cz = x[c + 2] - pz, A = Math.hypot(ax, ay, az), B = Math.hypot(bx, by, bz), C = Math.hypot(cx, cy, cz);
      seen += 2 * Math.atan2(ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx), A * B * C + (ax * bx + ay * by + az * bz) * C + (ax * cx + ay * cy + az * cz) * B + (bx * cx + by * cy + bz * cz) * A);
    } return Math.abs(seen) > 2 * Math.PI;
  };
  return g.strands.filter((s) => { let out = 0; for (let k = 9; k < 0.84 * s.at; k += 3) { const [px, py, pz] = s.path.slice(k * 4, k * 4 + 3); if (sunk(T, px, py, pz, to, 99) < -0.02 && !within(px, py, pz)) out++; } return out > 1; }).length;
}

/** How many pieces of a print hang on nothing. A body of bars and sheets is printed as its bone and as a plate for each of its sheets, each of them closed: they go into one another, and a printer's program makes one of them. So every one of them has to have a part of it within the bone. Those places on its edges are looked for that lie behind the nearest place of the bone's skin (a flake of salt may go through a thin wall with none of its corners in it); and then it is asked, for some of them, how much of the view the bone fills (all of it from within, and nothing from outside). What hangs on a piece that hangs on the bone is held as well: the branches of a flake do */
export function loose({ pos, index }: Pick<Print, 'pos' | 'index'>): number {
  const n = pos.length / 3, of = new Int32Array(n).map((_, i) => i), root = (v: number): number => { while (of[v] !== v) v = of[v] = of[of[v]]; return v; }; for (let k = 0; k < index.length; k += 3) { const a = root(index[k]), b = root(index[k + 1]), c = root(index[k + 2]); of[b] = a; of[root(c)] = root(a); }
  const pieces = new Map<number, number[]>(); for (let k = 0; k < index.length; k += 3) { const r = root(index[k]); let p = pieces.get(r); if (!p) pieces.set(r, (p = [])); p.push(k); }
  // (its bone comes first in a print)
  const main = pieces.get(root(index[0]))!, within = ([px, py, pz]: V3, all = main) => {
    let seen = 0; for (const k of all) {
      const a = index[k] * 3, b = index[k + 1] * 3, c = index[k + 2] * 3, ax = pos[a] - px, ay = pos[a + 1] - py, az = pos[a + 2] - pz, bx = pos[b] - px, by = pos[b + 1] - py, bz = pos[b + 2] - pz, cx = pos[c] - px, cy = pos[c + 1] - py, cz = pos[c + 2] - pz, A = Math.hypot(ax, ay, az), B = Math.hypot(bx, by, bz), C = Math.hypot(cx, cy, cz);
      seen += 2 * Math.atan2(ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx), A * B * C + (ax * bx + ay * by + az * bz) * C + (ax * cx + ay * cy + az * cz) * B + (bx * cx + by * cy + bz * cz) * A);
    } return Math.abs(seen) > 2 * Math.PI;
  };
  const nor = new Float64Array(pos.length), CELL = 0.05, box = new Map<string, number[]>(), at = (x: number) => Math.floor(x / CELL), seen = new Uint8Array(n);
  for (const k of main) { const a = index[k] * 3, b = index[k + 1] * 3, c = index[k + 2] * 3, u = [0, 1, 2].map((i) => pos[b + i] - pos[a + i]), v = [0, 1, 2].map((i) => pos[c + i] - pos[a + i]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const o of [a, b, c]) { for (let i = 0; i < 3; i++) nor[o + i] += x[i]; if (seen[o / 3]) continue; seen[o / 3] = 1; const key = `${at(pos[o])} ${at(pos[o + 1])} ${at(pos[o + 2])}`, l = box.get(key); if (l) l.push(o); else box.set(key, [o]); } }
  const held: number[][] = [], alone = [...pieces.values()].filter((p) => {
    if (p === main) return false;
    const deep: [number, V3][] = [], many = p.length < 2000 ? 9 : 1; for (const k of p) for (let e = 0; e < many; e++) {
      const o = index[k] * 3, to = index[k + 1] * 3, [x, y, z] = [0, 1, 2].map((c) => pos[o + c] + (pos[to + c] - pos[o + c]) * e / many); let near = CELL * CELL, m = -1; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) for (const q of box.get(`${at(x) + i} ${at(y) + j} ${at(z) + l}`) ?? []) { const d = (pos[q] - x) ** 2 + (pos[q + 1] - y) ** 2 + (pos[q + 2] - z) ** 2; if (d < near) { near = d; m = q; } }
      if (m >= 0) { const d = ((x - pos[m]) * nor[m] + (y - pos[m + 1]) * nor[m + 1] + (z - pos[m + 2]) * nor[m + 2]) / (Math.hypot(nor[m], nor[m + 1], nor[m + 2]) || 1); if (d < -0.001) deep.push([d, [x, y, z]]); }
    }
    deep.sort((a, b) => a[0] - b[0]); let found = 0; for (let i = 0; i < Math.min(60, deep.length) && found < 3; i++) if (within(deep[Math.floor((0.15 + i * 0.618034) % 1 * deep.length)][1])) found++; if (found > 2) held.push(p); return found < 3;
  });
  const boxes = new Map<number[], number[]>(), about = (p: number[]) => { let q = boxes.get(p); if (!q) { q = [9, 9, 9, -9, -9, -9]; for (const k of p) for (let i = 0; i < 3; i++) for (let c = 0; c < 3; c++) { const v = pos[index[k + i] * 3 + c]; q[c] = Math.min(q[c], v); q[c + 3] = Math.max(q[c + 3], v); } boxes.set(p, q); } return q; };
  /** whether a place on an edge of the one lies in the other */
  const into = (p: number[], q: number[]) => { const b = about(q); for (const k of p) { const o = index[k] * 3, to = index[k + 1] * 3; for (let e = 0; e < 5; e++) { const at = [0, 1, 2].map((c) => pos[o + c] + (pos[to + c] - pos[o + c]) * e / 5) as V3; if (at.every((v, c) => v > b[c] && v < b[c + 3]) && within(at, q)) return true; } } return false; };
  // (from those that are held on to those that they hold, until none is left that is)
  let left = alone; for (let i = 0; i < held.length && left.length; i++) { const h = held[i], b = about(h); if (h.length > 2000) continue; left = left.filter((p) => { const a = about(p); if ([0, 1, 2].some((c) => a[c] > b[c + 3] || a[c + 3] < b[c]) || !(into(p, h) || into(h, p))) return true; held.push(p); return false; }); }
  return left.length;
}
