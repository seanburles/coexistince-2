// A body through all the days it grew.
//
// The growth itself (sim.ts) keeps how the skin stood twice a day. Here every thread of the finished net is found again
// in each of those moments. Two cells that had not yet parted are still one: the wall between them is not there yet, and
// the threads round them run on without it. What has set stands where it stands from then on.

import { clamp, clear, mix, smooth, type Grown } from './sim.ts';
import { armsOf } from './arms.ts';
import { innerOn } from './inner.ts';
import { FULL, girth, type Net, type Pose } from './net.ts';

export interface Life {
  /** the days of the moments kept, and by moment: the junctions, the way out at each, and how far each cell has set */
  days: Float32Array; J: Float32Array[]; Jn: Float32Array[]; set: Float32Array[];
  /** by moment: of each strand its end and where its skin ends (x, y, z of both), and at which node */
  ends: Float32Array[]; at: Float32Array[];
  /** by thread: how its middle stands off the straight line between its junctions, as a part of how long that is: along it, to its side, and out. So it goes along when the skin turns there */
  bow: Float32Array;
}
/** How the body stands at a time: the net, and the day itself. */
export interface Stand extends Pose { day: number }

/** how long a new wall takes to come up to its place; and in which days after it was laid what stands up from it rises (walls.ts) */
const COME = 1.8, RISES = [0.1, 2.4];

export function lifeOf(g: Grown, net: Net): Life {
  const { junctions: nj, threads: nk, ends, since, melt, gone, loop } = net, nc = net.cells.length, { parent } = g.skin, K = g.moments.length, bow = new Float32Array(nk * 3);
  const next = new Int32Array(nj * 3), by = new Int32Array(nj * 3), used = new Uint8Array(nj), three = new Int32Array(nj * 3), had = new Uint8Array(nj);
  for (let e = 0; e < nk; e++) { const p = ends[e * 2], q = ends[e * 2 + 1]; by[p * 3 + used[p]] = e; next[p * 3 + used[p]++] = q; by[q * 3 + used[q]] = e; next[q * 3 + used[q]++] = p; }
  for (let i = 0; i < nc; i++) for (const j of loop[i]) three[j * 3 + had[j]++] = i;
  const arms = armsOf(g, net), life: Life = { days: new Float32Array(K), J: [], Jn: [], set: [], ends: [], at: [], bow };
  g.moments.forEach((m, w) => {
    const t = (life.days[w] = m.day), x = m.x, was = Int32Array.from(net.cells, (v) => { while (v >= m.count) v = parent[v]; return v; });
    // the way out at each cell, as the skin stood then
    const cn = new Float32Array(m.count * 3); m.ring.forEach((R, v) => { const n = R.length, o = v * 3; let a = 0, b = 0, c = 0; for (let k = 0; k < n; k++) { const p = R[k] * 3, q = R[(k + 1) % n] * 3, ux = x[p] - x[o], uy = x[p + 1] - x[o + 1], uz = x[p + 2] - x[o + 2], vx = x[q] - x[o], vy = x[q + 1] - x[o + 1], vz = x[q + 2] - x[o + 2]; a += uy * vz - uz * vy; b += uz * vx - ux * vz; c += ux * vy - uy * vx; } const l = Math.hypot(a, b, c) || 1; cn[o] = a / l; cn[o + 1] = b / l; cn[o + 2] = c / l; });
    const J = new Float32Array(nj * 3), N = new Float32Array(nj * 3), T = new Float32Array(nj * 3);
    for (let j = 0; j < nj; j++) { const o = j * 3; for (let s = 0; s < 3; s++) { const v = was[three[o + s]] * 3; for (let k = 0; k < 3; k++) { J[o + k] += x[v + k] / 3; N[o + k] += cn[v + k]; } } const l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; N[o] /= l; N[o + 1] /= l; N[o + 2] /= l; }
    arms(t, m.ends, J, N);
    // (only a wall that is there can pull)
    const pull = Float32Array.from(since, (s, e) => (0.02 + smooth(0, 0.8, t - s)) * (gone[e] ? mix(1, 0.06, smooth(melt[e], melt[e] + 1, t)) : 1));
    // (and as long as the skin is soft it is stretched smooth: no cell of it stands up from among its neighbours. Only where a point pushes it out is it left as it is)
    const tight = new Float32Array(nj); for (let j = 0; j < nj; j++) { const o = j * 3; let soft = 0; for (let s = 0; s < 3; s++) soft += 1 - smooth(0.2, 0.9, m.set[was[three[o + s]]]); soft /= 3; if (soft > 0) for (const e of m.ends) soft *= smooth(0.03, 0.09, Math.hypot(J[o] - e.q[0], J[o + 1] - e.q[1], J[o + 2] - e.q[2])); tight[j] = mix(0.86, 0.10, soft); }
    for (let pass = 0; pass < 12; pass++) { T.set(J); for (let j = 0; j < nj; j++) { const o = j * 3; let dx = 0, dy = 0, dz = 0, f = 0; for (let s = 0; s < 3; s++) { const q = next[o + s] * 3, p = pull[by[o + s]]; dx += (T[q] - T[o]) * p; dy += (T[q + 1] - T[o + 1]) * p; dz += (T[q + 2] - T[o + 2]) * p; f += p; } dx *= 0.45 / f; dy *= 0.45 / f; dz *= 0.45 / f; const u = (dx * N[o] + dy * N[o + 1] + dz * N[o + 2]) * tight[j]; J[o] = T[o] + dx - u * N[o]; J[o + 1] = T[o + 1] + dy - u * N[o + 1]; J[o + 2] = T[o + 2] + dz - u * N[o + 2]; } }
    // (and round the end of an arm, where all that will line it is still close together, its walls keep off its strand as its cells do)
    { const to = [0, 0, 0]; for (let j = 0; j < nj; j++) { const i = net.arm[j]; if (i < 0 || i >= m.ends.length) continue; const { p, at } = m.ends[i], o = j * 3, h = clear(g.strands[i], t, p, at, J[o], J[o + 1], J[o + 2], to); for (let k = 0; k < 3; k++) J[o + k] += to[k] * h; } }
    life.J.push(J); life.Jn.push(N); life.set.push(Float32Array.from(was, (v) => m.set[v]));
    life.ends.push(Float32Array.from(m.ends.flatMap((e) => [...e.p, ...e.q]))); life.at.push(Float32Array.from(m.ends, (e) => e.at));
  });
  // (what the finished net has over this, from its cells pressing on one another, each junction comes by as its threads grow up)
  // (That is known as the finished body lies. While the skin is still soft there it goes by how that lies then, or a junction would be pushed out of it; what has set stands as it will stand)
  const D = net.J.map((v, i) => v - life.J[K - 1][i]), l = new Float32Array(10), own = new Float32Array(nj * 3), Z = life.J[K - 1].slice(), at1 = (J: Float32Array, N: Float32Array, j: number) => { const a = j * 3; let long = 0, far = next[a]; for (let s = 0; s < 3; s++) { const b = next[a + s] * 3, d = Math.hypot(net.J[a] - net.J[b], net.J[a + 1] - net.J[b + 1], net.J[a + 2] - net.J[b + 2]); if (d > long) { long = d; far = next[a + s]; } } lies(J, N, far * 3, a, l); const x = N[a], y = N[a + 1], z = N[a + 2], u = l[0] * x + l[1] * y + l[2] * z; l[0] -= u * x; l[1] -= u * y; l[2] -= u * z; const m = Math.hypot(l[0], l[1], l[2]) || 1; l[0] /= m; l[1] /= m; l[2] /= m; l[3] = y * l[2] - z * l[1]; l[4] = z * l[0] - x * l[2]; l[5] = x * l[1] - y * l[0]; l[6] = x; l[7] = y; l[8] = z; };
  for (let j = 0; j < nj; j++) { at1(Z, life.Jn[K - 1], j); for (let k = 0; k < 3; k++) own[j * 3 + k] = D[j * 3] * l[k * 3] + D[j * 3 + 1] * l[k * 3 + 1] + D[j * 3 + 2] * l[k * 3 + 2]; }
  for (let w = 0; w < K; w++) { const t = life.days[w], J = life.J[w], was = J.slice(), S = life.set[w]; for (let j = 0; j < nj; j++) {
    const o = j * 3; let a = 1, soft = 0; for (let s = 0; s < 3; s++) { a = Math.min(a, smooth(0, COME, t - since[by[o + s]])); soft += (1 - smooth(0.2, 0.9, S[three[o + s]])) / 3; } if (w === K - 1) a = 1, soft = 0; if (a <= 0) continue;
    if (soft > 0) { at1(was, life.Jn[w], j); for (let k = 0; k < 3; k++) J[o + k] += a * mix(D[o + k], (own[o] * l[k] + own[o + 1] * l[3 + k] + own[o + 2] * l[6 + k]) * (1 - 0.7 * soft), soft); } else for (let k = 0; k < 3; k++) J[o + k] += D[o + k] * a; } }
  { const l = new Float32Array(10), J = life.J[K - 1], N = life.Jn[K - 1]; for (let e = 0; e < nk; e++) { lies(J, N, ends[e * 2] * 3, ends[e * 2 + 1] * 3, l); const m = e * 3, x = net.M[m] - (J[ends[e * 2] * 3] + J[ends[e * 2 + 1] * 3]) / 2, y = net.M[m + 1] - (J[ends[e * 2] * 3 + 1] + J[ends[e * 2 + 1] * 3 + 1]) / 2, z = net.M[m + 2] - (J[ends[e * 2] * 3 + 2] + J[ends[e * 2 + 1] * 3 + 2]) / 2; for (let k = 0; k < 3; k++) bow[m + k] = (x * l[k * 3] + y * l[k * 3 + 1] + z * l[k * 3 + 2]) / l[9]; } }
  return life;
}
/** how a thread lies between its junctions: the way along it, the way to its side, the way out, and how long it is */
function lies(J: Float32Array, N: Float32Array, a: number, b: number, to: Float32Array): void {
  let nx = N[a] + N[b], ny = N[a + 1] + N[b + 1], nz = N[a + 2] + N[b + 2]; const n = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= n; ny /= n; nz /= n;
  let ux = J[a] - J[b], uy = J[a + 1] - J[b + 1], uz = J[a + 2] - J[b + 2]; to[9] = Math.sqrt(ux * ux + uy * uy + uz * uz) + 1e-7; const u = ux * nx + uy * ny + uz * nz; ux -= u * nx; uy -= u * ny; uz -= u * nz; const l = Math.sqrt(ux * ux + uy * uy + uz * uz) + 1e-9; ux /= l; uy /= l; uz /= l;
  to[0] = ux; to[1] = uy; to[2] = uz; to[3] = ny * uz - nz * uy; to[4] = nz * ux - nx * uz; to[5] = nx * uy - ny * ux; to[6] = nx; to[7] = ny; to[8] = nz;
}

/** The net as it stood at any time, between the moments that were kept. The same arrays are filled again each time it is asked. */
export function poser(g: Grown, net: Net, life: Life): (t: number) => Stand {
  const { junctions: nj, threads: nk, ends, between, since, thin, melt, gone } = net, f = () => new Float32Array(nk), p: Stand = { day: 0, J: new Float32Array(nj * 3), Jn: new Float32Array(nj * 3), M: new Float32Array(nk * 3), Mn: new Float32Array(nk * 3), wide: f(), deep: f(), tender: f(), old: f(), left: f(), up: f(), warm: new Float32Array(nj), fill: new Float32Array(net.cells.length), needles: new Map() }, tips = g.strands.map((s) => net.cells.indexOf(s.tip)), K = life.days.length, way = new Float32Array(10);
  return (time) => {
    const t = (p.day = clamp(time, 0, life.days[K - 1])); let w = 0; while (w < K - 2 && life.days[w + 1] <= t) w++; const u = clamp((t - life.days[w]) / (life.days[w + 1] - life.days[w])), A = life.J[w], B = life.J[w + 1], An = life.Jn[w], Bn = life.Jn[w + 1], Sa = life.set[w], Sb = life.set[w + 1], { J, Jn, M, Mn } = p;
    for (let o = 0; o < nj * 3; o += 3) { J[o] = A[o] + (B[o] - A[o]) * u; J[o + 1] = A[o + 1] + (B[o + 1] - A[o + 1]) * u; J[o + 2] = A[o + 2] + (B[o + 2] - A[o + 2]) * u; const x = An[o] + (Bn[o] - An[o]) * u, y = An[o + 1] + (Bn[o + 1] - An[o + 1]) * u, z = An[o + 2] + (Bn[o + 2] - An[o + 2]) * u, l = Math.sqrt(x * x + y * y + z * z) || 1; Jn[o] = x / l; Jn[o + 1] = y / l; Jn[o + 2] = z / l; }
    for (let e = 0; e < nk; e++) {
      const a = ends[e * 2] * 3, b = ends[e * 2 + 1] * 3, m = e * 3, age = t - since[e], q = smooth(0, COME, age), x = Jn[a] + Jn[b], y = Jn[a + 1] + Jn[b + 1], z = Jn[a + 2] + Jn[b + 2], l = Math.sqrt(x * x + y * y + z * z) || 1; Mn[m] = x / l; Mn[m + 1] = y / l; Mn[m + 2] = z / l;
      lies(J, Jn, a, b, way); { const L = way[9] * q, p = life.bow[m] * L, r = life.bow[m + 1] * L, o = life.bow[m + 2] * L; for (let k = 0; k < 3; k++) M[m + k] = (J[a + k] + J[b + k]) / 2 + way[k] * p + way[3 + k] * r + way[6 + k] * o; }
      const c = between[e * 2], d = between[e * 2 + 1], soft = 1 - smooth(0.25, 0.95, (Sa[c] + (Sb[c] - Sa[c]) * u + Sa[d] + (Sb[d] - Sa[d]) * u) / 2), here = (p.up![e] = smooth(0, 0.6, age));
      p.tender[e] = soft; p.old[e] = smooth(4, 17, t - net.form[e]); p.wide[e] = Math.max(0.0016, girth(net, e, t, soft)) * here; p.deep[e] = Math.min(Math.max(p.wide[e], 0.0024 * here) * FULL.depth, 0.55 * thin[e]); p.left![e] = gone[e] ? 1 - smooth(melt[e], melt[e] + 0.9, t) : 0;
    }
    if (net.lift) { const { J: up, M: mid, ofJ, ofM } = net.lift; for (let j = 0; j < nj; j++) { if (ofJ[j] < 0) continue; const k = smooth(RISES[0], RISES[1], t - ofJ[j]), o = j * 3; J[o] += up[o] * k; J[o + 1] += up[o + 1] * k; J[o + 2] += up[o + 2] * k; } for (let e = 0; e < nk; e++) { if (ofM[e] < 0) continue; const k = smooth(RISES[0], RISES[1], t - ofM[e]), o = e * 3; M[o] += mid[o] * k; M[o + 1] += mid[o + 1] * k; M[o + 2] += mid[o + 2] * k; } }
    { const end = life.days[K - 1]; for (let i = 0; i < p.fill.length; i++) p.fill[i] = net.fill[i] > 0 ? net.fill[i] * smooth(-0.5, 5, t - net.firm[i]) / smooth(-0.5, 5, end - net.firm[i]) : 0; }
    // (how near the warm mass a junction is, as far as that has come by now)
    // (on a body whose days lie in its wall that number says which of their lines runs there: see walls.ts)
    const Q = g.mass.path; if (net.lines) for (let j = 0; j < nj; j++) p.warm![j] = 2 + net.lines[j]; else for (let j = 0; j < nj; j++) { let d = 9; for (let k = 0; k < Q.length && g.mass.laid[k / 4] <= t; k += 8) { const x = J[j * 3] - Q[k], y = J[j * 3 + 1] - Q[k + 1], z = J[j * 3 + 2] - Q[k + 2], e = Math.sqrt(x * x + y * y + z * z) - Q[k + 3]; if (e < d) d = e; } p.warm![j] = Math.exp(-Math.max(0, d) / 0.075); }
    p.needles.clear(); g.strands.forEach((s, i) => {
      if (tips[i] < 0 || t <= s.born + 0.05) return; const E = life.ends[w], F = life.ends[w + 1], P = s.path, v = (k: number) => (i * 6 < E.length ? mix(E[i * 6 + k], F[i * 6 + k], u) : F[i * 6 + k]), at = mix(life.at[w][i] ?? 7, life.at[w + 1][i] ?? 7, u), way: number[] = [], up = [0, 0, 0];
      // (from a little before its last cell on: so it is known which way it goes there. And where what stands up from the wall takes that cell along, it goes along too)
      if (net.lift) { const js = net.loop[tips[i]]; for (const j of js) { if (net.lift.ofJ[j] < 0) continue; const k = smooth(RISES[0], RISES[1], t - net.lift.ofJ[j]) / js.length; for (let c = 0; c < 3; c++) up[c] += net.lift.J[j * 3 + c] * k; } }
      for (let k = Math.max(0, Math.floor(at) - 3) * 4; k < P.length && s.laid[k / 4] <= t; k += 4) way.push(P[k] + up[0], P[k + 1] + up[1], P[k + 2] + up[2]); way.push(v(0) + up[0], v(1) + up[1], v(2) + up[2]); p.needles.set(tips[i], way);
    });
    return p;
  };
}

/** The net of one day by itself: only the walls that are up by then, and the pores as they are between those. */
export function dayOf(g: Grown, net: Net, p: Stand): Net {
  const { between, ends, since, loop, walls, melt, gone } = net, t = p.day, nc = net.cells.length, first = new Int32Array(nc + 1); for (let i = 0; i < nc; i++) first[i + 1] = first[i] + loop[i].length;
  // a side of a wall is a cell and one of the walls round it. The one after it goes on from where it ends: over a wall that is not up yet, into the next cell
  const n = first[nc], wall = new Int32Array(n), stop = new Int32Array(n), sides = new Int32Array(net.threads * 2), cell = new Int32Array(n), up = (e: number) => since[e] <= t;
  for (let i = 0; i < nc; i++) for (let k = 0; k < loop[i].length; k++) { const h = first[i] + k, w = walls[i][k]; wall[h] = w; stop[h] = loop[i][k]; cell[h] = i; sides[w < 0 ? (-w - 1) * 2 + 1 : w * 2] = h; }
  const after = (h: number) => { const i = cell[h]; let m = h + 1 < first[i + 1] ? h + 1 : first[i]; for (;;) { const w = wall[m], e = w < 0 ? -w - 1 : w; if (up(e)) return m; m = sides[w < 0 ? e * 2 : e * 2 + 1]; const c = cell[m]; m = m + 1 < first[c + 1] ? m + 1 : first[c]; } };
  const seen = new Uint8Array(n), cells: number[] = [], L: Int32Array[] = [], W: Int32Array[] = [], owner = new Int32Array(net.threads * 2), needles = new Map<number, number[]>(), shut: number[] = [], strand: number[][] = g.strands.map((s) => { const a: number[] = []; for (let k = 28; k < s.path.length && s.laid[k / 4] <= t; k += 4) a.push(s.path[k], s.path[k + 1], s.path[k + 2]); return a; }), C: number[] = [], Cn: number[] = [], bore: number[] = [], fill: number[] = [];
  for (let h0 = 0; h0 < n; h0++) {
    const w0 = wall[h0]; if (seen[h0] || !up(w0 < 0 ? -w0 - 1 : w0)) continue; const js: number[] = [], ws: number[] = [], id = cells.length; let tip = -1; for (let h = h0; !seen[h]; h = after(h)) { seen[h] = 1; js.push(stop[h]); ws.push(wall[h]); owner[wall[h] < 0 ? (-wall[h] - 1) * 2 + 1 : wall[h] * 2] = id; if (p.needles.has(cell[h])) tip = cell[h]; }
    const k = js.length, c = [0, 0, 0], o = [0, 0, 0]; let A = 0, R = 0, thick = 0; for (const j of js) for (let q = 0; q < 3; q++) { c[q] += p.J[j * 3 + q] / k; o[q] += p.Jn[j * 3 + q]; } const l = Math.hypot(...o) || 1;
    js.forEach((j, q) => { const a = j * 3, b = js[(q + 1) % k] * 3, ux = p.J[a] - c[0], uy = p.J[a + 1] - c[1], uz = p.J[a + 2] - c[2], vx = p.J[b] - c[0], vy = p.J[b + 1] - c[1], vz = p.J[b + 2] - c[2]; A += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; R += Math.hypot(p.J[a] - p.J[b], p.J[a + 1] - p.J[b + 1], p.J[a + 2] - p.J[b + 2]); thick += p.wide[ws[q] < 0 ? -ws[q] - 1 : ws[q]] / k; });
    let slim = 9; for (const a of strand) for (let q = 0; q < a.length; q += 3) slim = Math.min(slim, Math.hypot(c[0] - a[q], c[1] - a[q + 1], c[2] - a[q + 2]));
    const big = 2 * A / (R + 1e-9), melted = ws.some((w) => { const e = w < 0 ? -w - 1 : w; return gone[e] && melt[e] + 0.5 <= t; });
    cells.push(net.cells[cell[h0]]); L.push(Int32Array.from(js)); W.push(Int32Array.from(ws)); C.push(...c); Cn.push(...o.map((v) => v / l)); bore.push(big); fill.push(p.fill[cell[h0]]); shut.push(tip >= 0 || slim < 0.0150 ? 2 : !melted && (net.plate?.[cell[h0]] || big - thick < 0.0022) ? 1 : 0); if (tip >= 0) needles.set(id, p.needles.get(tip)!);
  }
  const holes = new Float32Array(net.junctions).fill(1); for (let e = 0; e < net.threads; e++) for (const j of [ends[e * 2], ends[e * 2 + 1]]) holes[j] = Math.min(holes[j], up(e) ? p.old[e] : 0);
  // (a wall that is melting is thinner, until it lets go)
  const thaw = (a: Float32Array) => a.map((v, e) => (gone[e] && since[e] <= t && melt[e] < t && melt[e] + 0.5 > t ? v * Math.max(0.35, p.left![e]) : v));
  return { ...net, ...p, inner: innerOn(net.inner, ends, t), pin: net.pin.map((v, j) => (v && holes[j] > 0.3 ? 1 : 0)), wide: thaw(p.wide), deep: thaw(p.deep), begun: new Map([...needles.keys()].map((i) => [i, 0])), cells, needles, between: Int32Array.from(between, (_, i) => (up(i >> 1) ? owner[i] : -1)), ends, gone: Uint8Array.from(gone, (v, e) => (!up(e) ? 9 : v && melt[e] + 0.5 <= t ? v : 0)), one: Int32Array.from(cells, (_, i) => i), C: Float32Array.from(C), Cn: Float32Array.from(Cn), bore: Float32Array.from(bore), fill: Float32Array.from(fill), shut: Uint8Array.from(shut), loop: L, walls: W };
}
