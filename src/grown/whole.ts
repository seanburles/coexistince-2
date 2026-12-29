// Whether a body came out whole. That its bone is closed and in one piece is seen in the print (src/export/stl.ts); these two look at how
// its skin held while it grew, where that would be closed and yet not good to see.

import type { grow } from './sim.ts';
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
