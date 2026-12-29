// What lives inside a grown body: one soft mass, and the films in its young pores.
//
// The mass is not put into the body: it is laid round the stem the body grew on, with a cord of it along every strand that
// pushed out a point. To find its surface, every corner of the skin sinks in until it lies on it. So it goes up into every point,
// and grows as the body does. It lags behind the living end, folds into lobes as it ages, and in the oldest places presses out
// against the net until it stands in the pores.

import { clamp, mix, smooth, wander, type Grown } from './sim.ts';
import type { Stand } from './life.ts';
import type { Net, Pose } from './net.ts';
import type { Hole } from './out.ts';
import { normals, rounded } from './shape.ts';
import { SLICE, spot } from './trunk.ts';

type Standing = Pick<Pose, 'J' | 'Jn'> & { day: number }; type Turned = { pos: Float32Array; nor: Float32Array; kind: Float32Array };
export interface Tissue { corners: number; index: Uint32Array; /** puts it where it stood at a time */ place(p: Standing, to: Turned): void; /** the same a little at a time: in so many steps, one after the other and nothing else between them */ steps: number; step(k: number, p: Standing, to: Turned): void }

/** How far off the skin it stays at least, how much further behind a second wall, and how near it comes where it presses out */
const NEAR = 0.032, BEHIND = 0.034, PRESS = 0.010;
/** for how many days its skin is fresh there */
const FRESH = 4;
/** how many of its nodes a cord ends below the skin of its point */
const BELOW = 2.5;
/** the days in which it climbs from the foot of the body to the middle, where its stem begins */
const CLIMBS = [0.6, 3.8];
/** How full it is round the stem, for how broad the stem was laid; how thick a cord of it is in a point, how much thicker where that goes out, and over how long a way it is so; and how softly one part goes over into another */
const FULL = 0.95, CORD = 0.013, ROOT = 0.036, TAPER = 0.05, SOFT = 0.016;
/** Its lobes: one to so much of the stem, each this far turned from the one before, as leaves come round a stem; the smallest and the largest; how long they are; and how far in some of them stay from the net */
/** It lies in broad pleats, long the way the stem goes and narrow across it: how high they stand, how many there are to one unit across, and how much longer they are than wide; and over how far round about a place is asked whether it lies in a fold */
const PLEAT = 0.030, ACROSS = 11, LONGER = 3.2, ROUND = 9;
const EVERY = 0.030, GOLDEN = Math.PI * (3 - Math.sqrt(5)), LEAST = 0.072, MOST = 0.150, LONG = 0.20, SHY = 0.075;

export function tissueOf(g: Grown, net: Net): Tissue {
  const { junctions: nj, loop, ends, threads: nk, J, C, bore, firm, shut, since } = net, nc = net.cells.length, S = g.mass.path, last = S.length / 4 - 1;
  // the skin as a plain mesh, one face to a cell; rounded twice, which makes it as fine as the folds are
  const at = new Int32Array(nc + 1); for (let i = 0; i < nc; i++) at[i + 1] = at[i] + loop[i].length; const faces = new Int32Array(at[nc]); loop.forEach((l, i) => faces.set(l, at[i]));
  const one = rounded({ corners: nj, faces, at }), two = rounded({ corners: one.corners, faces: one.quads, at: Int32Array.from({ length: one.quads.length / 4 + 1 }, (_, k) => k * 4) }), n = two.corners;
  const next = new Int32Array(nj * 3), used = new Uint8Array(nj), cells = new Int32Array(nj * 3), had = new Uint8Array(nj), /* the day from which the last of its three walls is up */ up3 = new Float32Array(nj); for (let e = 0; e < nk; e++) { const p = ends[e * 2], q = ends[e * 2 + 1]; next[p * 3 + used[p]++] = q; next[q * 3 + used[q]++] = p; for (const j of [p, q]) up3[j] = Math.max(up3[j], since[e]); } loop.forEach((l, i) => { for (const j of l) cells[j * 3 + had[j]++] = i; });
  const ripe = new Float32Array(nj), behind = Float32Array.from(net.inner.on), even = new Float32Array(nj); for (let j = 0; j < nj; j++) for (let q = 0; q < 3; q++) ripe[j] += firm[cells[j * 3 + q]] / 3;
  for (let pass = 0; pass < 4; pass++) { even.set(behind); for (let j = 0; j < nj; j++) behind[j] = Math.max(even[j], 0.75 * Math.max(even[next[j * 3]], even[next[j * 3 + 1]], even[next[j * 3 + 2]])); }

  // what it lies round: the stem, and each of the strands, node by node: where, how thick when it is full, and the day it was laid.
  // How far up a point it reaches is the river's warmth in the days the point grew
  const lines = [{ root: [], path: S, day: g.mass.laid, thick: Float32Array.from({ length: last + 1 }, (_, k) => S[k * 4 + 3] * FULL) }, ...g.strands.map((s) => {
    const many = s.path.length / 4, reach = clamp(0.50 + 0.45 * g.days[Math.min(g.days.length - 1, Math.floor(s.born + 5))].warm + 0.1 * (wander(s.born, s.tip, 0, 3) - 0.5)), stout = Math.min(1, 0.35 + s.long * 0.3);
    return { root: [], path: s.path, day: s.laid, thick: Float32Array.from({ length: many }, (_, k) => stout * (CORD + ROOT * Math.exp(-Math.pow(Math.max(0, k - 7) * 0.014 / (TAPER + 0.35 * s.flare), 1.5))) * smooth(reach, reach - 0.42, (k - 7) / Math.max(4, many - 7))) };
  }), ...lobesOf(g, net)].map((l) => ({ ...l, whole: Float64Array.from(l.path), path: Float64Array.from(l.path), many: l.thick.length, now: new Float32Array(l.thick.length), /* the last of its nodes that is there, how much it counts yet beside the others, and how much further off that makes it */ tip: -1, part: 1, lag: 0, step: l.thick.length > 2 ? 3 : 1, ball: [0, 0, 0, -1] }));

  const pore = new Float32Array(n), fine = new Float32Array(n), P1 = new Float32Array(one.corners * 3), K1 = new Float32Array(one.corners * 4), P2 = new Float32Array(n * 3), K2 = new Float32Array(n * 4), none = new Float32Array(nj * 4);
  one.place(J, none, P1, K1); two.place(P1, K1, P2, K2); for (let v = 0; v < n; v++) fine[v] = wander(P2[v * 3] * 34, P2[v * 3 + 1] * 34, P2[v * 3 + 2] * 34, 95) - 0.5;
  // (a ridge is where that noise goes through its middle: so they run on and on, and join, and part again)
  const pleat = new Float32Array(n); { const e = 4 * last, u = [0, 1, 2].map((c) => S[e + c] - S[c]), l = Math.hypot(...u) || 1; for (let v = 0; v < n; v++) { const x = P2[v * 3], y = P2[v * 3 + 1], z = P2[v * 3 + 2], along = (x * u[0] + y * u[1] + z * u[2]) / l * (1 - 1 / LONGER), a = (x - u[0] / l * along) * ACROSS, b = (y - u[1] / l * along) * ACROSS, c = (z - u[2] / l * along) * ACROSS, w = 1.3 * (wander(x * 6, y * 6, z * 6, 307) - 0.5), r = 1 - Math.min(1, Math.abs(wander(a + w, b + w, c - w, 311) - 0.5) * 5.2), q = 1 - Math.min(1, Math.abs(wander(a * 0.55 - w, b * 0.55, c * 0.55 + w, 313) - 0.5) * 4.4); pleat[v] = 0.55 * r * r * (3 - 2 * r) + 0.75 * q * q * (3 - 2 * q) - 0.42; } }
  // (which corner of the skin each corner of the finer mesh is nearest to)
  const of1 = new Int32Array(one.corners).fill(-1), of = new Int32Array(n).fill(-1); for (let k = 0; k < one.quads.length; k += 4) for (let c = 0; c < 4; c++) if (of1[one.quads[k + c]] < 0) of1[one.quads[k + c]] = one.quads[k]; for (let k = 0; k < two.quads.length; k += 4) for (let c = 0; c < 4; c++) if (of[two.quads[k + c]] < 0) of[two.quads[k + c]] = of1[two.quads[k]];
  // (under a wide opening it comes up into that: how far, for each corner that lies there, and from which day)
  const gates = net.gates.map((o) => { const c = [0, 0, 0]; for (const i of o.cells) for (let k = 0; k < 3; k++) c[k] += C[i * 3 + k] / o.cells.length; return { c, ...o }; }), comes = new Float32Array(n), since3 = new Float32Array(n); if (!g.trunk) for (let v = 0; v < n; v++) for (const o of gates) { const d = Math.hypot(P2[v * 3] - o.c[0], P2[v * 3 + 1] - o.c[1], P2[v * 3 + 2] - o.c[2]) / o.wide; if (d < 1.3) { comes[v] = smooth(1.3, 0.55, d); since3[v] = o.day; } }
  // (over the middle of a pore, and how large that is: the corners of each cell's own face, twice rounded)
  { const a = new Float32Array(one.corners * 4), b = new Float32Array(n * 4), f0 = one.corners - nc; for (let i = 0; i < nc; i++) { a[(f0 + i) * 4] = 1; a[(f0 + i) * 4 + 1] = shut[i] || gates.some((o) => o.cells.includes(i)) ? 0 : bore[i] * (1 - smooth(0.4, 0.8, net.fill[i])) * smooth(0.40, 0.66, wander(C[i * 3] * 6 + 3, C[i * 3 + 1] * 6, C[i * 3 + 2] * 6, 37)); } two.place(new Float32Array(one.corners * 3), a, new Float32Array(n * 3), b); for (let v = 0; v < n; v++) { const m = clamp(b[v * 4] * 1.02); pore[v] = m > 0 ? Math.sqrt(m * (2 - m)) * b[v * 4 + 1] / b[v * 4] : 0; } }

  // (no part of it is evenly thick: it swells and narrows along itself)
  const uneven = (x: number, y: number, z: number) => 1 + 0.34 * (wander(x * 7, y * 7, z * 7, 101) - 0.5) + 0.26 * (wander(x * 15, y * 15, z * 15, 103) - 0.5), swellJ = new Float32Array(nj), own = new Float32Array(n); for (let j = 0; j < nj; j++) swellJ[j] = uneven(J[j * 3], J[j * 3 + 1], J[j * 3 + 2]);
  // (and what its finer mesh has over that)
  { const a = none.slice(); for (let j = 0; j < nj; j++) a[j * 4] = swellJ[j]; one.place(J, a, P1, K1); two.place(P1, K1, P2, K2); for (let v = 0; v < n; v++) own[v] = uneven(P2[v * 3], P2[v * 3 + 1], P2[v * 3 + 2]) - K2[v * 4]; }
  const NIGH = 6, apart = new Float32Array(NIGH), T = new Float32Array(nj * 3), S1 = new Float32Array(nj * 3), N1 = new Float32Array(nj * 3), young = new Int32Array(nj), swell = new Float32Array(nj), there = new Float32Array(nj), was = new Float32Array(nj * 3), kj = new Float32Array(nj * 4), hint = new Int32Array(lines.length), dist = new Float32Array(lines.length), many = new Uint8Array(nj), nigh = new Int16Array(nj * NIGH), near = new Int16Array(nj * NIGH), Q1 = new Float32Array(one.corners * 3), high = new Float32Array(n), sum = new Float32Array(n), round3 = new Float32Array(n * 3), sum3 = new Float32Array(n * 3), val = new Uint8Array(n), heat = g.days.map((d) => d.warm),
    // (a lobe is amber if it was laid on a day when the river was warm for what it had been until then, and a deep orange if it was cold for that. What the river does later changes nothing in it)
    tone = Float32Array.from(lines, (l, i) => { if (i <= g.strands.length) return 0.22; const n = Math.min(heat.length - 1, Math.floor(l.day[0])), so = heat.slice(0, n + 1), low = Math.min(...so), high = Math.max(...so); return 0.10 + 0.62 * clamp(0.5 + (heat[n] - (low + high) / 2) / Math.max(0.2, high - low)) + 0.14 * (wander(i * 7.3, 0.5, 0.5, 61) - 0.5); });
  for (const v of two.quads) val[v]++;
  // How far a place is from its surface, over all the parts of it near by (`reach` nodes either way along each): which way out that is, how far one part alone makes it, whether it is a cord, and its tone
  const o = [0, 0, 0, 0, 0, 0, 0, 0], from = (j: number, x: number, y: number, z: number, swell: number, reach: number) => {
    let sum = 0, all = 0, gx = 0, gy = 0, gz = 0, cord = 0, own = 0, top = 0, stout = 0;
    for (let m = j * NIGH, end = m + many[j]; m < end; m++) {
      const i = nigh[m], l = lines[i], A = l.path, R = l.now, a0 = Math.max(0, near[m] - reach), b0 = Math.min(l.tip, near[m] + reach); let e = 9, ex = 0, ey = 0, ez = 0, at = near[m], thick = 0;
      for (let k = a0; k < b0; k++) { const a = k * 4, ax = A[a], ay = A[a + 1], az = A[a + 2], ux = A[a + 4] - ax, uy = A[a + 5] - ay, uz = A[a + 6] - az, vx = x - ax, vy = y - ay, vz = z - az; let f = (ux * vx + uy * vy + uz * vz) / (ux * ux + uy * uy + uz * uz + 1e-12); f = f < 0 ? 0 : f > 1 ? 1 : f; const dx = vx - ux * f, dy = vy - uy * f, dz = vz - uz * f, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, q = (R[k] + (R[k + 1] - R[k]) * f) * swell, h = d - q; if (h < e) { e = h; thick = q; ex = dx / d; ey = dy / d; ez = dz / d; at = f < 0.5 ? k : k + 1; } }
      near[m] = at; e += l.lag; apart[m - j * NIGH] = e; const w = Math.exp(Math.min(60, -e / SOFT)); sum += w; all += w * l.part; gx += w * ex; gy += w * ey; gz += w * ez; own += w * tone[i]; if (i > 0 && i <= g.strands.length) cord += w; if (w > top) { top = w; stout = thick; }
    }
    const len = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; o[0] = sum > 0 ? -Math.log(sum * sum / all) * SOFT : 9; o[1] = gx / len; o[2] = gy / len; o[3] = gz / len; o[4] = top / sum; o[5] = cord / sum; o[6] = own / sum; o[7] = stout;
  };
  let first = 0, day = 0, fresh = 0; const kept = g.moments, foot = g.strands[0]?.born < 1.5 ? g.strands[0].path : null, along = (k: number, c: number) => { const a = Math.min(Math.floor(k), foot!.length / 4 - 2); return mix(foot![a * 4 + c], foot![a * 4 + 4 + c], k - a); };
  const begin = (t: number) => {
    day = t;
    // (each part swells from the day it is laid: so the mass lags behind the living end. Nothing of it is there from one moment to the next: a cord comes out of the stem and into its point by and by, a lobe buds from the stem, and what is new counts for little beside what is old)
    let w = 0; while (w < kept.length - 2 && kept[w + 1].day <= t) w++; const u = clamp((t - kept[w].day) / (kept[w + 1].day - kept[w].day)), skinned = (i: number) => mix(kept[w].ends[i]?.at ?? 7, kept[w + 1].ends[i]?.at ?? 7, u);
    // (It comes in from the wall: it begins on a stalk by the foot of the body, where its first point leaves it, and climbs from there. So nothing of it ever hangs in the air. `seat`: how many nodes of that cord there are below it)
    const seat = foot ? (7 - BELOW) * (1 - smooth(CLIMBS[0], CLIMBS[1], t)) : 0, off = [0, 1, 2].map((c) => (seat > 0 ? along(seat, c) - foot![c] : 0));
    lines.forEach((l, i) => {
      let up = 0; for (let k = 0; k < l.many; k++) { l.now[k] = l.thick[k] * smooth(0, 6, t - l.day[k]); if (l.day[k] <= t) up = k + 1; }
      const { path: A, whole: W, ball: B } = l, lobe = l.many === 2, /* (a cord goes up no further than its point has a skin: what stands out of that is bone) */ end = Math.min(up < l.many ? up - 1 + clamp((t - l.day[up - 1]) / (l.day[up] - l.day[up - 1] + 1e-9)) : l.many - 1, i && !lobe && i <= g.strands.length ? (skinned(i - 1) - BELOW) * (foot && i === 1 ? 1 : smooth(0, 4, t - l.day[0])) : 1e9); l.tip = !up || end <= 0 ? -1 : lobe ? 1 : Math.ceil(end); l.part = l === lines[0] ? 1 : smooth(0, foot && i === 1 ? 1 : 3, t - l.day[0]); if (l.part <= 0) l.tip = -1; l.lag = l.part > 0 ? -SOFT * Math.log(l.part) : 9; B[3] = -1; if (l.tip < 0) return;
      for (let q = i < 2 ? 0 : Math.max(0, l.tip - 2) * 4; q < W.length; q++) A[q] = W[q]; if (seat > 0) { if (!i) for (let q = 0; q < W.length; q++) A[q] += off[q & 3] ?? 0; else if (i === 1) for (let k = 0; k < seat; k++) for (let c = 0; c < 3; c++) A[k * 4 + c] = along(seat, c); }
      if (lobe) { const f = smooth(0, 6, t - l.day[0]); for (let c = 0; c < 3; c++) { A[c] = mix(l.root[c], W[c], f) + off[c]; A[4 + c] = mix(l.root[c], W[4 + c], f) + off[c]; } } else if (end < l.tip) { const q = l.tip * 4, f = end - l.tip + 1; for (let c = 0; c < 3; c++) A[q + c] = mix(W[q - 4 + c], W[q + c], f) + (i ? 0 : off[c]); }
      // (its place in the grown body may still be outside of it: until then it is held in by the skin)
      if (lobe) for (let k = 0; k < 2; k++) for (let turn = 0; turn < 2; turn++) { const x = A[k * 4], y = A[k * 4 + 1], z = A[k * 4 + 2]; let d = 9, at = 0; for (let q = 0; q < nj * 3; q += 3) { const dx = S1[q] - x, dy = S1[q + 1] - y, dz = S1[q + 2] - z, e = dx * dx + dy * dy + dz * dz; if (e < d) { d = e; at = q; } } const out = l.now[k] + NEAR - ((S1[at] - x) * N1[at] + (S1[at + 1] - y) * N1[at + 1] + (S1[at + 2] - z) * N1[at + 2]); if (out <= 0) break; for (let c = 0; c < 3; c++) A[k * 4 + c] -= N1[at + c] * out; }
      const m = (l.tip + 1) >> 1; B[0] = A[m * 4]; B[1] = A[m * 4 + 1]; B[2] = A[m * 4 + 2]; for (let k = 0; k <= l.tip; k++) B[3] = Math.max(B[3], Math.hypot(A[k * 4] - B[0], A[k * 4 + 1] - B[1], A[k * 4 + 2] - B[2]) + l.now[k]);
    });
    first = 0;
  // Where the skin has only just come to be, many of its corners still lie in one place, and what hangs on them would be crumpled: there they are laid out along it first, until each is amid its neighbours
  // (and how much it swells anywhere goes by where that is now, not by where it will be once the body is grown. `there`: whether it is already where it will stay)
  }, lay = (p: Standing, a: number, b: number) => {
    if (!a) { S1.set(p.J); N1.set(p.Jn); fresh = 0; for (let j = 0; j < nj; j++) if (p.day - up3[j] < FRESH) young[fresh++] = j; }
    for (let pass = a; pass < b; pass++) for (let k = 0; k < fresh; k++) {
      const j = young[pass & 1 ? fresh - 1 - k : k], q = j * 3, a = next[q] * 3, b = next[q + 1] * 3, d = next[q + 2] * 3, w = smooth(FRESH, 1, p.day - up3[j]), x = (S1[a] + S1[b] + S1[d]) / 3 - S1[q], y = (S1[a + 1] + S1[b + 1] + S1[d + 1]) / 3 - S1[q + 1], z = (S1[a + 2] + S1[b + 2] + S1[d + 2]) / 3 - S1[q + 2], u = x * N1[q] + y * N1[q + 1] + z * N1[q + 2];
      S1[q] += (x - u * N1[q]) * w; S1[q + 1] += (y - u * N1[q + 1]) * w; S1[q + 2] += (z - u * N1[q + 2]) * w;
      const f = N1[q] + (N1[a] + N1[b] + N1[d]) * w, g = N1[q + 1] + (N1[a + 1] + N1[b + 1] + N1[d + 1]) * w, h = N1[q + 2] + (N1[a + 2] + N1[b + 2] + N1[d + 2]) * w, l = Math.sqrt(f * f + g * g + h * h) || 1; N1[q] = f / l; N1[q + 1] = g / l; N1[q + 2] = h / l;
    }
    if (b === LAY) for (let j = 0; j < nj; j++) { const q = j * 3, d = Math.hypot(S1[q] - J[q], S1[q + 1] - J[q + 1], S1[q + 2] - J[q + 2]); there[j] = smooth(0.03, 0.005, d); swell[j] = d < 1e-3 ? swellJ[j] : uneven(S1[q], S1[q + 1], S1[q + 2]); }
  }, sink = (p: Standing, a: number, b: number) => {
    const t = p.day; for (let j = a; j < b; j++) {
      const q = j * 3, gap = NEAR + BEHIND * behind[j] * there[j]; let x = S1[q], y = S1[q + 1], z = S1[q + 2], least = 9, close = first;
      for (let c = 0; c < lines.length; c++) {
        // (the one its neighbour was nearest to comes first: what is further off than that by far need not be looked at)
        const i = c === 0 ? first : c <= first ? c - 1 : c, l = lines[i], A = l.path, R = l.now, B = l.ball; dist[i] = 99; const bx = x - B[0], by = y - B[1], bz = z - B[2], out = least + 0.16 + B[3]; if (B[3] < 0 || (out > 0 && bx * bx + by * by + bz * bz > out * out)) continue;
        let e = 9, h = 0; for (let k = 0; k <= l.tip; k += l.step) { const dx = x - A[k * 4], dy = y - A[k * 4 + 1], dz = z - A[k * 4 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) - R[k]; if (d < e) { e = d; h = k; } } hint[i] = h; e += l.lag; dist[i] = e; if (e < least) { least = e; close = i; }
      }
      first = close;
      // (the few parts it is nearest to are all that count for it)
      let c = 0; for (; c < NIGH; c++) { let best = least + 0.16, at = -1; for (let i = 0; i < lines.length; i++) if (dist[i] < best) { best = dist[i]; at = i; } if (at < 0) break; nigh[j * NIGH + c] = at; near[j * NIGH + c] = hint[at]; dist[at] = 99; } many[j] = c;
      // (it begins a little below the skin, but never past the middle of what it is to lie on: a point may be finer than that)
      { from(j, x, y, z, swell[j], 4); const in1 = o[0] > 8 ? gap : Math.min(gap, Math.max(0, o[0]) + 0.5 * o[7]); x -= N1[q] * in1; y -= N1[q + 1] * in1; z -= N1[q + 2] * in1; }
      for (let turn = 0; turn < 8; turn++) { from(j, x, y, z, swell[j], 2); if (o[0] < 0.002 || o[0] > 8) break; x -= o[1] * o[0]; y -= o[2] * o[0]; z -= o[3] * o[0]; }
      // (of which only those that have a say in it, now that it is there)
      { const a = j * NIGH; let low = 9, k = 0; for (let m = 0; m < c; m++) if (apart[m] < low) low = apart[m]; for (let m = 0; m < c; m++) if (apart[m] < low + 0.075) { nigh[a + k] = nigh[a + m]; near[a + k++] = near[a + m]; } many[j] = k; }
      T[q] = x; T[q + 1] = y; T[q + 2] = z; const i = j * 4; kj[i] = clamp((t - ripe[j] + 2) / 18); kj[i + 1] = behind[j] * there[j]; kj[i + 2] = swell[j];
    }
  }, evened = () => {
    for (let pass = 0; pass < 2; pass++) { was.set(T); for (let j = 0; j < nj; j++) { const a = next[j * 3] * 3, b = next[j * 3 + 1] * 3, d = next[j * 3 + 2] * 3, q = j * 3; for (let c = 0; c < 3; c++) T[q + c] = was[q + c] * 0.4 + (was[a + c] + was[b + c] + was[d + c]) * 0.2; } }
    one.place(S1, kj, P1, K1); two.place(P1, K1, P2, K2);
  }, spread = ({ pos, nor, kind }: Turned) => {
    one.place(T, none, Q1, K1); two.place(Q1, K1, pos, kind); normals(pos, two.quads, nor, 4);
  }, fit = ({ pos, nor, kind }: Turned, a: number, b: number) => {
    // (and now in or out to the surface itself, which is finer than the skin's own mesh: straight in or out, so that no fold is laid over another, and evenly from place to place)
    for (let v = a; v < b; v++) {
      // (a cord with nothing near it is round enough as it is)
      const j = of[v], q = v * 3, i = v * 4; if (many[j] === 1 && nigh[j * NIGH] > 0 && nigh[j * NIGH] <= g.strands.length) { high[v] = 0; kind[i] = kind[i + 2] = 1; kind[i + 3] = tone[1]; continue; }
      const nx = nor[q], ny = nor[q + 1], nz = nor[q + 2], x = pos[q], y = pos[q + 1], z = pos[q + 2], age = day - up3[j], plump = K2[i + 2] + own[v] * there[j], /* while it is young it is tight from one lobe to the next, and only where it has come to rest does it go down between them, by and by */ folds = smooth(0, 8, age) * there[j]; let h = 0; for (let turn = 0; turn < 2; turn++) { from(j, x + nx * h, y + ny * h, z + nz * h, plump, 2); if (o[0] > 8) break; const cord = o[5]; if (cord > 0.98) turn = 2; h = clamp(h - o[0] / Math.max(0.5, nx * o[1] + ny * o[2] + nz * o[3]), mix(-0.055 * folds, -0.006, cord), mix(0.040, 0.006, cord)); }
      high[v] = h; kind[i] = smooth(0.46, 0.90, o[4]); kind[i + 2] = o[5]; kind[i + 3] = o[6];
    }
  }, level = () => {
    for (let pass = 0; pass < 2; pass++) { sum.fill(0); for (let k = 0; k < two.quads.length; k += 4) { const a = two.quads[k], b = two.quads[k + 1], c = two.quads[k + 2], d = two.quads[k + 3], s = high[a] + high[b] + high[c] + high[d]; sum[a] += s; sum[b] += s; sum[c] += s; sum[d] += s; } for (let v = 0; v < n; v++) high[v] = sum[v] / (4 * val[v]); }
  }, finish = ({ pos, nor, kind }: Turned) => {
    for (let v = 0; v < n; v++) {
      const q = v * 3, i = v * 4, age = clamp(K2[i]), x = pos[q], y = pos[q + 1], z = pos[q + 2], sx = P2[q] - x, sy = P2[q + 1] - y, sz = P2[q + 2] - z, deep = Math.sqrt(sx * sx + sy * sy + sz * sz), cord = kind[i + 2], wall = clamp(K2[i + 1]), out = comes[v] > 0 ? comes[v] * smooth(since3[v] - 1.5, since3[v] + 1.5, day) : 0; let h = Math.min(high[v] + PLEAT * pleat[v] * (1 - cord) * smooth(0, 5, day - up3[of[v]]), Math.max(0, deep - mix(NEAR + BEHIND * wall, 0.004, out)));
      h += smooth(NEAR + 0.014, NEAR, deep - h) * smooth(0.25, 0.65, age) * (1 - clamp(wall * 1.5)) * (1 - cord) * (1 - out) * (NEAR - PRESS + 1.05 * pore[v]) + 0.003 * fine[v] * (1 - cord);
      pos[q] = x + nor[q] * h; pos[q + 1] = y + nor[q + 1] * h; pos[q + 2] = z + nor[q + 2] * h; kind[i + 1] = 1 - 0.8 * smooth(0.010, 0.160, deep - h); kind[i + 3] = clamp(kind[i + 3] + 0.12 * age);
    }
    normals(pos, two.quads, nor, 4);
    // (a fold is where it lies lower than all that is round about it, and a ridge where it lies higher: that is what gives it its colour)
    round3.set(pos); for (let pass = 0; pass < ROUND; pass++) { sum3.fill(0); for (let k = 0; k < two.quads.length; k += 4) { const a = two.quads[k] * 3, b = two.quads[k + 1] * 3, c = two.quads[k + 2] * 3, d = two.quads[k + 3] * 3; for (let o = 0; o < 3; o++) { const s = round3[a + o] + round3[b + o] + round3[c + o] + round3[d + o]; sum3[a + o] += s; sum3[b + o] += s; sum3[c + o] += s; sum3[d + o] += s; } } for (let v = 0; v < n; v++) { const f = 1 / (4 * val[v]); round3[v * 3] = sum3[v * 3] * f; round3[v * 3 + 1] = sum3[v * 3 + 1] * f; round3[v * 3 + 2] = sum3[v * 3 + 2] * f; } }
    for (let v = 0; v < n; v++) { const q = v * 3, i = v * 4, up = (pos[q] - round3[q]) * nor[q] + (pos[q + 1] - round3[q + 1]) * nor[q + 1] + (pos[q + 2] - round3[q + 2]) * nor[q + 2]; kind[i] = mix(smooth(-0.0042, 0.0026, up), 0.75, kind[i + 2]); }
  };
  // (in steps of about the same length, some four thousandths of a second each)
  const LAY = 24, SINK = 4, FIT = 8, cut = (k: number, of: number, all: number) => Math.floor(all * k / of), todo: ((p: Standing, to: Turned) => void)[] = [
    (p) => lay(p, 0, LAY / 2), (p) => lay(p, LAY / 2, LAY), (p) => begin(p.day), ...Array.from({ length: SINK }, (_, k) => (p: Standing) => { sink(p, cut(k, SINK, nj), cut(k + 1, SINK, nj)); }), evened, (_, to) => spread(to),
    ...Array.from({ length: FIT }, (_, k) => (_: Standing, to: Turned) => fit(to, cut(k, FIT, n), cut(k + 1, FIT, n))), level, (_, to) => finish(to)], steps = todo.length, step: Tissue['step'] = (k, p, to) => todo[k](p, to);
  return { corners: n, index: two.index, steps, step, place(p, to) { for (let k = 0; k < steps; k++) step(k, p, to); } };
}
/** Its lobes. They come one after another as the stem is laid, each turned a golden angle from the last; each is pushed out from the stem until it meets the net, or stops a little short of it, and lies slanting up along the way they follow one another */
function lobesOf(g: Grown, net: Net): { /** where on the stem it buds */ root: number[]; path: number[]; day: number[]; thick: Float32Array }[] {
  const S = g.mass.path, L = g.mass.laid, last = S.length / 4 - 1, { J, C } = net, way = [0]; for (let k = 1; k <= last; k++) way.push(way[k - 1] + Math.hypot(S[k * 4] - S[k * 4 - 4], S[k * 4 + 1] - S[k * 4 - 3], S[k * 4 + 2] - S[k * 4 - 2]));
  const u = [0, 1, 2].map((c) => (S[last * 4 + c] - S[c]) / (Math.hypot(S[last * 4] - S[0], S[last * 4 + 1] - S[1], S[last * 4 + 2] - S[2]) || 1)), a = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], unit = (v: number[]) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); }, cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], e = unit(cross(u, a)), f = cross(u, e);
  const room = (p: number[]) => { let d = 9; for (const A of [J, C]) for (let o = 0; o < A.length; o += 3) { const x = A[o] - p[0], y = A[o + 1] - p[1], z = A[o + 2] - p[2], s = x * x + y * y + z * z; if (s < d) d = s; } return Math.sqrt(d); };
  const own = (i: number, k: number) => wander(i * 5.7 + 0.5, k * 3.1 + 0.5, 0.5, 71), all: ReturnType<typeof lobesOf> = [], many = Math.floor(way[last] / EVERY);
  const put = (h: number, turn: number, r: number, off: number) => { let k = 0; while (k < last - 1 && way[k + 1] < h) k++; const q = clamp((h - way[k]) / (way[k + 1] - way[k] || 1)), at = [0, 1, 2].map((c) => mix(S[k * 4 + c], S[k * 4 + 4 + c], q)), out = [0, 1, 2].map((c) => e[c] * Math.cos(turn) + f[c] * Math.sin(turn)); let s = 0; const p = (s: number) => at.map((v, c) => v + out[c] * s); while (s < 0.34 && room(p(s + 0.012)) > r + off) s += 0.012; const free = room(p(s)); return { p: p(s), at, r: Math.min(r, Math.max(0.01, free - off)), day: mix(L[k], L[k + 1], q) }; };
  for (let i = 0; i < many; i++) {
    const h = (i + 0.5) / many * way[last], turn = i * GOLDEN, r = mix(LEAST, MOST, smooth(0.2, 0.8, own(i, 1))), off = NEAR - 0.016 + SHY * smooth(0.42, 0.75, own(i, 2)), long = LONG * smooth(0.25, 0.8, own(i, 3)), A = put(h, turn, r, off), B = put(clamp(h + long * 0.75, 0, way[last]), turn + long / 0.24 * (own(i, 4) < 0.5 ? -0.8 : 0.8), r * mix(0.75, 1, own(i, 5)), off);
    all.push({ root: A.at, path: [...A.p, 0, ...B.p, 0], day: [A.day, A.day], thick: Float32Array.from([A.r, B.r]) });
  }
  // (and one goes to each of the wide openings, and stands under it)
  for (const o of net.gates) {
    const c = [0, 0, 0], n = [0, 0, 0]; for (const i of o.cells) for (let q = 0; q < 3; q++) { c[q] += C[i * 3 + q] / o.cells.length; n[q] += net.Cn[i * 3 + q]; } const l = Math.hypot(...n) || 1, r = 1.12 * o.wide, p = c.map((v, q) => v - n[q] / l * (r + 0.006)); let k = 0, d = 9; for (let q = 0; q <= last; q++) { const e = Math.hypot(S[q * 4] - p[0], S[q * 4 + 1] - p[1], S[q * 4 + 2] - p[2]); if (e < d) { d = e; k = q; } }
    const at = [S[k * 4], S[k * 4 + 1], S[k * 4 + 2]], half = p.map((v, q) => mix(at[q], v, 0.45)); all.push({ root: at, path: [...half, 0, ...p, 0], day: [Math.max(L[k], o.day - 5), Math.max(L[k], o.day - 5)], thick: Float32Array.from([r * 0.9, r]) });
  }
  return all;
}
/** corners and triangles made afresh for a moment; gives how many of each are in use */
export interface Fresh { pos: Float32Array; nor: Float32Array; kind: Float32Array; index: Uint32Array }
export interface Films { corners: number; most: number; place(p: Stand, to: Fresh): { used: number; many: number }; /** each at a place of its own, whether it is there or not: which corners make which film is then always the same */ all(p: Stand, to: Omit<Fresh, 'index'>): void; index(): Uint32Array }
/** The films that still stand in young pores, as in a froth: each a little blown, and thinnest in the middle. Once the pore has set they burst, but for a few. */
export function films(net: Net, holes: Hole[] = []): Films {
  const { loop, walls, shut, gone } = net, burst = new Float32Array(loop.length).fill(1e9); for (const o of holes) for (const i of o.cells) burst[i] = o.day;
  const open: number[] = []; let corners = 0, most = 0; for (let i = 0; i < loop.length; i++) if (!shut[i]) { open.push(i); corners += 1 + loop[i].length * 6; most += loop[i].length * 30; }
  const stays = Uint8Array.from(net.cells, (v) => +(wander(v * 7.31, 0.5, 0.5, 41) > 0.80)), swell = Float32Array.from(net.cells, (v) => 0.03 + 0.09 * wander(v * 3.1, 0.5, 0.5, 43)), F = [0.45, 0.8, 1];
  /** one of them, from its corner `v` on: how much of it is there */
  // (where one of its walls melts it goes with that, and where something living comes out it is gone by then)
  const there = (i: number, p: Stand) => { const ws = walls[i]; let s = 0, whole = (1 - smooth(burst[i] - 1, burst[i] - 0.2, p.day)) * (1 - smooth(0.5, 0.9, p.fill[i])); for (const w of ws) { const e = w < 0 ? -w - 1 : w; s += p.tender[e]; if (gone[e]) whole = Math.min(whole, smooth(0.5, 1, p.left![e])); } s /= ws.length; return [Math.max(smooth(0.12, 0.6, s), stays[i] ? 0.55 : 0) * whole, s]; };
  const lay = (i: number, v: number, there: number, s: number, { J, Jn, M }: Pose, { pos, kind }: Pick<Fresh, 'pos' | 'kind'>, least: number): number => {
    const ws = walls[i], js = loop[i], n = js.length; let cx = 0, cy = 0, cz = 0, ox = 0, oy = 0, oz = 0, far = 0; for (const j of js) { cx += J[j * 3] / n; cy += J[j * 3 + 1] / n; cz += J[j * 3 + 2] / n; ox += Jn[j * 3]; oy += Jn[j * 3 + 1]; oz += Jn[j * 3 + 2]; } const l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l;
    for (const j of js) far += Math.hypot(J[j * 3] - cx, J[j * 3 + 1] - cy, J[j * 3 + 2] - cz) / n; if (far < least) return v;
    const blown = far * swell[i], put = (x: number, y: number, z: number, h: number) => { pos[v * 3] = x + ox * h; pos[v * 3 + 1] = y + oy * h; pos[v * 3 + 2] = z + oz * h; kind[v * 4] = there; kind[v * 4 + 1] = s; v++; };
    put(cx, cy, cz, blown); for (const f of F) { const h = f < 1 ? blown * Math.sqrt(1 - f * f) : 0; for (let q = 0; q < n; q++) { const w = ws[q], e = (w < 0 ? -w - 1 : w) * 3, j = js[q] * 3; put(cx + (M[e] - cx) * f, cy + (M[e + 1] - cy) * f, cz + (M[e + 2] - cz) * f, h); put(cx + (J[j] - cx) * f, cy + (J[j + 1] - cy) * f, cz + (J[j + 2] - cz) * f, h); } }
    return v;
  }, faces = (i: number, b: number, k: number, index: Uint32Array): number => { const m = loop[i].length * 2; for (let q = 0; q < m; q++) { const r = (q + 1) % m; index[k++] = b; index[k++] = b + 1 + q; index[k++] = b + 1 + r; for (let s = 0; s < 2; s++) { const c = b + 1 + s * m + q, d = b + 1 + s * m + r; index[k++] = c; index[k++] = c + m; index[k++] = d; index[k++] = d; index[k++] = c + m; index[k++] = d + m; } } return k; };
  let own: Uint32Array | undefined; const index = () => { if (!own) { own = new Uint32Array(most); let v = 0, k = 0; for (const i of open) { k = faces(i, v, k, own); v += 1 + loop[i].length * 6; } } return own; };
  return { corners, most, index, place(p, to) {
    let v = 0, k = 0; for (const i of open) { const [a, s] = there(i, p); if (a <= 0.02) continue; const b = v; v = lay(i, v, a, s, p, to, 0.0012); if (v > b) k = faces(i, b, k, to.index); }
    normals(to.pos.subarray(0, v * 3), to.index, to.nor.subarray(0, v * 3), 3, k); return { used: v, many: k };
  }, all(p, to) { let v = 0; for (const i of open) { const [a, s] = there(i, p); v = lay(i, v, a > 0.02 ? a : 0, s, p, to, 0); } normals(to.pos, index(), to.nor, 3); } };
}
