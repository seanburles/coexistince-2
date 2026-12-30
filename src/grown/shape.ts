// The skeleton of a grown body as a surface, made from its net.
//
// A thread is built as a short bar of four sides, and a junction as the web between three of them, so that bars and webs
// are one closed surface from the first: there is no joining afterwards, and nothing to be mended before it is printed.
// Rounded once, the bars turn into threads, and the many-sided holes between them into pores, wider or narrower as the
// threads round them are thin or thick.
//
// What touches what is settled once. Where it all stands is asked again for every moment of its growth.

import { innerAt } from './inner.ts';
import { mix, smooth, wander } from './sim.ts';
import type { Net, Pose } from './net.ts';

/** Corners, and the many-sided faces between them. `place` puts every corner where it is at a moment, with four numbers: how soft it is there, how old, how near the warm mass, and one to spare. */
export interface Shape { corners: number; faces: Int32Array; /** where each face begins in `faces` */ at: Int32Array; index: Uint32Array; /** by triangle, and by face: the day it is there from, for a shape that is to grow. They come in that order */ from?: Float32Array; born?: Float32Array; place(p: Pose, pos: Float32Array, kind: Float32Array): void }

/** how many rings a needle is drawn with */
const RINGS = 14;

/** The shape of a net. One that is `growing` is made to be drawn on any day: the walls that are to melt still stand in it, and what is not there yet comes last in its index. */
export function shapeOf(net: Net, growing = false): Shape {
  const { junctions: nj, threads: nk, between, ends, loop, walls, shut, gone, since, bore, round, pin, inner: I, coat } = net, nc = net.cells.length;
  // --- which corners there are ---
  // at each junction one to each of its three cells, and at each thread's middle one to each side: each of them above and below
  const first = new Int32Array(nc + 1); for (let i = 0; i < nc; i++) first[i + 1] = first[i] + loop[i].length;
  const n3 = first[nc], cj = new Int32Array(n3), into = new Int32Array(n3), away = new Int32Array(n3), side = new Map<number, number>(), corner = (j: number, c: number) => side.get(j * 32768 + c)! * 2;
  for (let i = 0; i < nc; i++) { const js = loop[i], ws = walls[i], n = js.length; for (let k = 0; k < n; k++) {
    // (going round the cell with it on the left, one comes to the junction along the one thread and leaves it along the other)
    const c = first[i] + k, j = js[k], e1 = ws[k] < 0 ? -ws[k] - 1 : ws[k], q = ws[(k + 1) % n], e2 = q < 0 ? -q - 1 : q; cj[c] = j; into[c] = e1 * 2 + (ends[e1 * 2] === j ? 0 : 1); away[c] = e2 * 2 + (ends[e2 * 2] === j ? 0 : 1); side.set(j * 32768 + i, c);
  } }
  const mids = n3 * 2, mid = (e: number, s: number) => mids + e * 4 + s * 2; let n = mids + nk * 4;
  // (where one of a junction's walls is not up yet, the two corners beside it are one, and stand as the other two walls would have them)
  const other = new Int32Array(n3 * 2).fill(-1); { const comes = new Map<number, number>(), goes = new Map<number, number>(); for (let c = 0; c < n3; c++) { comes.set(into[c], c); goes.set(away[c], c); } for (let c = 0; c < n3; c++) { other[c * 2] = into[goes.get(into[c])!]; other[c * 2 + 1] = away[comes.get(away[c])!]; } }
  const faces: number[] = [], at: number[] = [0], day: number[] = []; let now = 0; const face = (...v: number[]) => { for (const q of v) faces.push(q); at.push(faces.length); day.push(now); };
  for (let e = 0; e < nk; e++) {
    if (gone[e] === 9) continue; now = since[e];
    const a = between[e * 2], b = between[e * 2 + 1], jn = ends[e * 2], js = ends[e * 2 + 1], aM = mid(e, 0), bM = mid(e, 1), aS = corner(js, a), bS = corner(js, b), aN = corner(jn, a), bN = corner(jn, b), s = !gone[e] || gone[e] === 2, t = !gone[e] || gone[e] === 3; // (which of its halves stand)
    if (s) face(aS, bS, bM, aM); if (t) face(aM, bM, bN, aN);
    if (shut[a] < 2 && shut[b] < 2) { if (s) face(aS + 1, aM + 1, bM + 1, bS + 1); if (t) face(aM + 1, aN + 1, bN + 1, bM + 1); }
    if (!shut[a]) { if (s) face(aS, aM, aM + 1, aS + 1); if (t) face(aM, aN, aN + 1, aM + 1); }
    if (!shut[b]) { if (s) face(bS, bS + 1, bM + 1, bM); if (t) face(bM, bM + 1, bN + 1, bN); }
    if (gone[e]) { if (s) face(aM, bM, bM + 1, aM + 1); else face(aS, bS, bS + 1, aS + 1); if (t) face(bM, aM, aM + 1, bM + 1); else face(bN, aN, aN + 1, bN + 1); }
  }
  // the web of each junction. (Which way round its cells go is asked of the cells: where a junction is very flat its corners cannot say)
  const at3 = Array.from({ length: nj }, () => [] as number[]), age3 = Array.from({ length: nj }, () => [] as number[]); for (let i = 0; i < nc; i++) for (const j of loop[i]) at3[j].push(i); for (let e = 0; e < nk * 2; e++) age3[ends[e]].push(since[e >> 1]);
  const sides3 = new Int32Array(nj * 3), drilled: number[] = [], pins = n, in0 = (n += nj * 6), inM = (n += n3 * 2), inT = (n += nk * 4), inH = (n += nk * 8), inR = (n += nk * 8), inQ = (n += n3); n += n3;
  for (let j = 0; j < nj; j++) {
    if (at3[j].length < 3) continue; now = age3[j].sort((p, q) => p - q)[1]; let [a, b, c] = at3[j]; const w = walls[a][loop[a].indexOf(j)], e = w < 0 ? -w - 1 : w; if ((between[e * 2] === a ? between[e * 2 + 1] : between[e * 2]) !== b) [b, c] = [c, b];
    const A = corner(j, a), B = corner(j, b), C = corner(j, c), low = shut[a] < 2 && shut[b] < 2 && shut[c] < 2; sides3.set([A >> 1, B >> 1, C >> 1], j * 3);
    if (pin[j] && low) { // (a fine hole goes through it: a ring above, a ring below, and the way between them)
      const h = [A, B, C], o = pins + j * 6; for (let q = 0; q < 3; q++) { const r = (q + 1) % 3; face(h[q], h[r], o + r * 2, o + q * 2); face(h[r] + 1, h[q] + 1, o + q * 2 + 1, o + r * 2 + 1); face(o + q * 2, o + r * 2, o + r * 2 + 1, o + q * 2 + 1); } drilled.push(j); continue;
    }
    face(A, B, C); if (low && (growing || !I.strut[j])) face(A + 1, C + 1, B + 1);
  }
  // The second wall: plates, the joins and the points between them, and the struts that hold them. Where a strut is, the outer wall is open below, and runs down into it. (While a body grows the struts are let into it instead)
  const plates: number[] = [], tips: number[] = [], joins: number[] = [], inner = (put: (day: number, ...v: number[]) => void) => {
    for (let j = 0; j < nj; j++) {
      if (!I.on[j]) continue; const t = I.day[j] - 1, c = [sides3[j * 3], sides3[j * 3 + 1], sides3[j * 3 + 2]], P = c.map((c) => in0 + c * 2); plates.push(j); put(t, P[0] + 1, P[2] + 1, P[1] + 1); if (!I.strut[j]) { put(t, P[0], P[1], P[2]); continue; }
      const O = c.map((c) => (growing ? inQ + c : c * 2 + 1)); for (const [x, y] of [[0, 2], [2, 1], [1, 0]]) { put(t, O[x], O[y], inR + c[y], inR + c[x]); put(t, inR + c[x], inR + c[y], P[y], P[x]); } if (growing) put(t, O[0], O[1], O[2]);
    }
    for (let e = 0; e < nk; e++) {
      const jn = ends[e * 2], js = ends[e * 2 + 1], w = I.way[e]; if (!I.on[jn] && !I.on[js]) continue; const a = between[e * 2], b = between[e * 2 + 1], at = (j: number, c: number) => in0 + corner(j, c), s = w === 1 || w === 2 || w === 4, t = w === 1 || w === 3 || w === 4;
      const quad = (d: number, a0: number, b0: number, b1: number, a1: number) => { put(d, a0, b0, b1, a1); put(d, a0 + 1, a1 + 1, b1 + 1, b0 + 1); put(d, a0, a1, a1 + 1, a0 + 1); put(d, b0, b0 + 1, b1 + 1, b1); }, shutS = (d: number, a0: number, b0: number) => put(d, a0, b0, b0 + 1, a0 + 1);
      if (w) (w === 1 ? joins : tips).push(e); const dn = I.day[jn] - 1, ds = I.day[js] - 1;
      if (w === 1) { const d = Math.min(dn, ds), aM = inM + e * 4, bM = aM + 2; quad(d, at(js, a), at(js, b), bM, aM); quad(d, aM, bM, at(jn, b), at(jn, a)); continue; }
      if (I.on[js]) { const aS = at(js, a), bS = at(js, b); if (s) { const aT = inT + e * 8 + 4, aH = inH + e * 8 + 4; quad(ds, aS, bS, aH + 2, aH); quad(ds, aH, aH + 2, aT + 2, aT); shutS(ds, aT, aT + 2); } else shutS(ds, aS, bS); }
      if (I.on[jn]) { const aN = at(jn, a), bN = at(jn, b); if (t) { const aT = inT + e * 8, aH = inH + e * 8; quad(dn, aT, aT + 2, aH + 2, aH); quad(dn, aH, aH + 2, bN, aN); shutS(dn, aT + 2, aT); } else shutS(dn, bN, aN); }
    }
  };
  if (!growing) inner((_, ...v) => face(...v));
  // a pore that is shut has a skin above and below; one that is solid through has only the one; and the cell a point ends in is drawn out along its strand
  const lids: { cell: number; top: number }[] = [], needles: { cell: number; rim: Int32Array; from: number; press: number[]; /** the corners next behind those */ behind: number[] }[] = [];
  for (let i = 0; i < nc; i++) {
    if (!shut[i]) continue; const js = loop[i], ws = walls[i], rim: number[] = []; now = net.begun.get(i) ?? 0; if (!net.needles.has(i)) for (const w of ws) now = Math.max(now, since[w < 0 ? -w - 1 : w]); if (shut[i] === 2) now = Math.min(now, net.solid[i]); for (let k = 0; k < js.length; k++) { const w = ws[k]; rim.push(w < 0 ? mid(-w - 1, 1) : mid(w, 0), (first[i] + k) * 2); } const m = rim.length;
    if (net.needles.has(i)) {
      const press = new Set<number>(); for (const j of js) for (const c of at3[j]) press.add(corner(j, c)); for (const w of ws) { const e = w < 0 ? -w - 1 : w; press.add(mid(e, 0)); press.add(mid(e, 1)); }
      const behind = new Set<number>(); for (const w of ws) { const e = w < 0 ? -w - 1 : w, o = net.between[e * 2] === i ? net.between[e * 2 + 1] : net.between[e * 2]; if (o >= 0) for (const j of loop[o]) if (!js.includes(j)) for (const c of at3[j]) behind.add(corner(j, c)); }
      needles.push({ cell: i, rim: Int32Array.from(rim), from: n, press: [...press], behind: [...behind] }); let was = rim;
      for (let r = 0; r < RINGS; r++) { const now = rim.map((_, q) => n + r * m + q); for (let q = 0; q < m; q++) face(was[q], was[(q + 1) % m], now[(q + 1) % m], now[q]); was = now; }
      n += RINGS * m; for (let q = 0; q < m; q++) face(was[q], was[(q + 1) % m], n); n++;
    } else { lids.push({ cell: i, top: n }); for (let k = 0; k < m; k++) { const p = rim[k], q = rim[(k + 1) % m]; face(p, q, n); if (shut[i] === 1) face(q + 1, p + 1, n + 1); } n += 2; }
  }
  // where the hollow of a point ends, it is closed off
  const fans: { run: Int32Array; to: number }[] = [];
  { const K = n + 1, open = new Map<number, number>(), seen = new Map<number, number>(); for (let f = 0; f + 1 < at.length; f++) for (let k = at[f]; k < at[f + 1]; k++) seen.set(faces[k] * K + faces[k + 1 < at[f + 1] ? k + 1 : at[f]], day[f]); for (const s of seen.keys()) { const a = Math.floor(s / K), b = s % K; if (!seen.has(b * K + a)) open.set(b, a); }
    while (open.size) { const v0 = open.keys().next().value as number, run = [v0]; let v = open.get(v0)!; now = seen.get(v * K + v0)!; open.delete(v0); while (v !== v0 && open.has(v)) { run.push(v); const w = open.get(v)!; now = Math.max(now, seen.get(w * K + v)!); open.delete(v); v = w; } fans.push({ run: Int32Array.from(run), to: n }); for (let k = 0; k < run.length; k++) face(run[k], run[(k + 1) % run.length], n); n++; } }
  // hollows shut in on every side are filled: nothing can be seen of them, and in a print they would hold liquid
  let whole: number[] = [], wat: number[] = [0], days: number[] = [];
  { const up = new Int32Array(n).map((_, i) => i), root = (v: number): number => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; }, size = new Map<number, number>(); for (let f = 0; f + 1 < at.length; f++) for (let k = at[f] + 1; k < at[f + 1]; k++) up[root(faces[k])] = root(faces[at[f]]);
    for (const v of faces) size.set(root(v), (size.get(root(v)) ?? 0) + 1); const most = [...size].sort((a, b) => b[1] - a[1])[0][0]; for (let f = 0; f + 1 < at.length; f++) if (root(faces[at[f]]) === most) { for (let k = at[f]; k < at[f + 1]; k++) whole.push(faces[k]); wat.push(whole.length); days.push(day[f]); } }
  // while it grows, the walls that are to melt still stand: each a bar of its own, let into the webs at its ends
  const bars: number[] = [], bar0 = n;
  if (growing) for (let e = 0; e < nk; e++) if (gone[e]) { const o = n; bars.push(e); n += 12; const put = (...v: number[]) => { whole.push(...v); wat.push(whole.length); days.push(since[e]); }, q4 = (a: number, b: number) => { for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; put(a + k, a + l, b + l, b + k); } }; q4(o, o + 4); q4(o + 4, o + 8); put(o + 3, o + 2, o + 1, o); put(o + 8, o + 9, o + 10, o + 11); }
  if (growing) inner((day, ...v) => { whole.push(...v); wat.push(whole.length); days.push(day); });
  // (in the order they come)
  if (growing) { const F0 = whole, A0 = wat, D0 = days; whole = []; wat = [0]; days = []; for (const f of D0.map((_, i) => i).sort((a, b) => D0[a] - D0[b])) { for (let k = A0[f]; k < A0[f + 1]; k++) whole.push(F0[k]); wat.push(whole.length); days.push(D0[f]); } }
  // only the corners that a face stands on are kept
  const to = new Int32Array(n).fill(-1), kept: number[] = []; for (const f of whole) if (to[f] < 0) { to[f] = kept.length; kept.push(f); }
  const F = Int32Array.from(whole, (f) => to[f]), A = Int32Array.from(wat), keep = Int32Array.from(kept);

  // --- and where they are ---
  const X = new Float32Array(n * 3), T = new Float32Array(n * 4).map((_, k) => (k % 4 < 3 ? 0 : coat ? 0.5 : 1)), W = new Float32Array(nk * 6), B = new Float32Array(6), cold = new Float32Array(nj), mid3 = new Float32Array(nc * 3), whose = new Int32Array(n3); for (let i = 0; i < nc; i++) whose.fill(i, first[i], first[i + 1]);
  const place = (p: Pose, pos: Float32Array, kind: Float32Array) => {
    const { J, Jn, M, Mn, wide, deep, tender, old, left, up, warm = cold, fill } = p;
    // (the middle of each pore that silica is filling in, on the curve of the skin)
    for (let i = 0; i < nc; i++) { if (!(fill[i] > 0)) continue; const js = loop[i], k = js.length; let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0, h = 0; for (const j of js) { const o = j * 3; x += J[o] / k; y += J[o + 1] / k; z += J[o + 2] / k; a += Jn[o]; b += Jn[o + 1]; c += Jn[o + 2]; } for (const j of js) { const o = j * 3; h += (J[o] - x) * Jn[o] + (J[o + 1] - y) * Jn[o + 1] + (J[o + 2] - z) * Jn[o + 2]; } const l = Math.sqrt(a * a + b * b + c * c) || 1, up = h / k * 0.55 / l; mid3[i * 3] = x + a * up; mid3[i * 3 + 1] = y + b * up; mid3[i * 3 + 2] = z + c * up; }
    for (let q = 0; q < nk * 2; q++) { // (the way to the side of each thread, at each of its ends)
      const m = (q >> 1) * 3, o = ends[q] * 3, nx = Jn[o], ny = Jn[o + 1], nz = Jn[o + 2]; let ux = M[m] - J[o], uy = M[m + 1] - J[o + 1], uz = M[m + 2] - J[o + 2]; const u = ux * nx + uy * ny + uz * nz; ux -= u * nx; uy -= u * ny; uz -= u * nz; const l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      W[q * 3] = (ny * uz - nz * uy) / l; W[q * 3 + 1] = (nz * ux - nx * uz) / l; W[q * 3 + 2] = (nx * uy - ny * ux) / l;
    }
    // (between the thread that comes to it and the one that goes on, as far off as both are wide)
    const between2 = (a: number, b: number, f: number) => {
      const e1 = a >> 1, e2 = b >> 1; a *= 3; b *= 3; const bx = W[b] - W[a], by = W[b + 1] - W[a + 1], bz = W[b + 2] - W[a + 2], l = Math.sqrt(bx * bx + by * by + bz * bz) || 1, w = (wide[e1] + wide[e2]) / 2 / Math.max(0.5, -(bx * W[a] + by * W[a + 1] + bz * W[a + 2]) / l) / l * f;
      B[0] += bx * w; B[1] += by * w; B[2] += bz * w; B[3] += (deep[e1] + deep[e2]) / 2 * f; B[4] += (tender[e1] + tender[e2]) / 2 * f; B[5] += (old[e1] + old[e2]) / 2 * f;
    };
    for (let c = 0; c < n3; c++) {
      const o = cj[c] * 3, a = into[c], b = away[c], i = c * 6, s1 = up ? up[a >> 1] : 1, s2 = up ? up[b >> 1] : 1; B.fill(0);
      if (s1 < s2) { between2(a, b, s1); if (s1 < 1 && other[c * 2] >= 0) between2(other[c * 2], b, 1 - s1); } else { between2(a, b, s2); if (s2 < 1 && other[c * 2 + 1] >= 0) between2(a, other[c * 2 + 1], 1 - s2); }
      const cell = whose[c], f = fill[cell]; if (p.tidy && shut[cell]) { B[0] *= 0.3; B[1] *= 0.3; B[2] *= 0.3; }
      // (silica gathers in the corners, and more of it below than above: so a pore is rounder within than without, and its walls slope)
      let gx = 0, gy = 0, gz = 0; if (!shut[cell]) { const m = Math.sqrt(B[0] * B[0] + B[1] * B[1] + B[2] * B[2]) || 1, R = Math.min(bore[cell], 0.045), r = round[cj[c]] * smooth(0, 0.8, B[5]) * R, most = Math.max(0, 0.85 * R - m), up = Math.min(most, 0.02 * R + 0.10 * r) / m, low = Math.min(most, 0.05 * R + 0.36 * r) / m - up; gx = B[0] * low; gy = B[1] * low; gz = B[2] * low; B[0] *= 1 + up; B[1] *= 1 + up; B[2] *= 1 + up; }
      let x = J[o] + B[0], y = J[o + 1] + B[1], z = J[o + 2] + B[2]; if (f > 0) { let dx = x - mid3[cell * 3], dy = y - mid3[cell * 3 + 1], dz = z - mid3[cell * 3 + 2]; const k = (1 - f) * (coat ? mix(1, bore[cell] / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1), smooth(0.1, 0.6, f)) : 1); x = mid3[cell * 3] + dx * k; y = mid3[cell * 3 + 1] + dy * k; z = mid3[cell * 3 + 2] + dz * k; } const nx = Jn[o] * B[3], ny = Jn[o + 1] * B[3], nz = Jn[o + 2] * B[3];
      X[i] = x + nx; X[i + 1] = y + ny; X[i + 2] = z + nz; X[i + 3] = x + gx - nx; X[i + 4] = y + gy - ny; X[i + 5] = z + gz - nz; const t = c * 8; T[t] = T[t + 4] = B[4]; T[t + 1] = T[t + 5] = B[5]; T[t + 2] = T[t + 6] = warm[cj[c]]; if (coat) T[t + 3] = T[t + 7] = coat[cell];
    }
    for (let e = 0; e < nk; e++) {
      const m = e * 3, a = ends[e * 2] * 3, b = ends[e * 2 + 1] * 3, nx = Mn[m], ny = Mn[m + 1], nz = Mn[m + 2]; let ux = J[a] - J[b], uy = J[a + 1] - J[b + 1], uz = J[a + 2] - J[b + 2]; const l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l;
      const stump = gone[e] > 1, w = wide[e] * (stump ? 0.55 : 0.90), d = deep[e] * (stump ? 0.62 : 1), lx = (ny * uz - nz * uy) * w, ly = (nz * ux - nx * uz) * w, lz = (nx * uy - ny * ux) * w, i = (mids + e * 4) * 3, f1 = 1 + (stump ? 0 : 0.22 * smooth(0, 0.8, old[e])); let x = M[m], y = M[m + 1], z = M[m + 2];
      if (stump) { const o = gone[e] === 2 ? b : a, f = 0.1 + 0.4 * wander(e * 0.7, 0.5, 0.5, 9); x = mix(x, J[o], f); y = mix(y, J[o + 1], f); z = mix(z, J[o + 2], f); }
      X[i] = x + lx + nx * d; X[i + 1] = y + ly + ny * d; X[i + 2] = z + lz + nz * d; X[i + 3] = x + lx * f1 - nx * d; X[i + 4] = y + ly * f1 - ny * d; X[i + 5] = z + lz * f1 - nz * d;
      X[i + 6] = x - lx + nx * d; X[i + 7] = y - ly + ny * d; X[i + 8] = z - lz + nz * d; X[i + 9] = x - lx * f1 - nx * d; X[i + 10] = y - ly * f1 - ny * d; X[i + 11] = z - lz * f1 - nz * d;
      if (!gone[e]) for (let s = 0; s < 2; s++) { const c = between[e * 2 + s], f = fill[c]; if (!(f > 0)) continue; const v = i + s * 6; let dx = mid3[c * 3] - (X[v] + X[v + 3]) / 2, dy = mid3[c * 3 + 1] - (X[v + 1] + X[v + 4]) / 2, dz = mid3[c * 3 + 2] - (X[v + 2] + X[v + 5]) / 2; const g = 1 - (1 - f) * (coat ? mix(1, bore[c] / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1), smooth(0.1, 0.6, f)) : 1); dx *= g; dy *= g; dz *= g; for (let k = v; k < v + 6; k += 3) { X[k] += dx; X[k + 1] += dy; X[k + 2] += dz; } }
      for (let k = 0; k < 4; k++) { const t = (mids + e * 4 + k) * 4; T[t] = tender[e]; T[t + 1] = old[e]; T[t + 2] = (warm[a / 3] + warm[b / 3]) / 2; if (coat) T[t + 3] = (coat[between[e * 2]] + coat[between[e * 2 + 1]]) / 2; }
    }
    if (p.tidy) tidy(J);
    for (const j of drilled) { const o = j * 3, h = 0.44 * smooth(0.25, 0.85, T[sides3[o] * 8 + 1]); for (let q = 0; q < 3; q++) { const c = sides3[o + q] * 6, v = (pins + j * 6 + q * 2) * 3, t = v / 3 * 4; for (let k = 0; k < 3; k++) { const mt = (X[sides3[o] * 6 + k] + X[sides3[o + 1] * 6 + k] + X[sides3[o + 2] * 6 + k]) / 3, ml = (X[sides3[o] * 6 + 3 + k] + X[sides3[o + 1] * 6 + 3 + k] + X[sides3[o + 2] * 6 + 3 + k]) / 3; X[v + k] = mix(mt, X[c + k], h); X[v + 3 + k] = mix(ml, X[c + 3 + k], h); } for (let k = 0; k < 4; k++) T[t + k] = T[t + 4 + k] = T[sides3[o] * 8 + k]; } }
    if (plates.length) second(p);
    // the middle of a cell, the way out there, and what it is made of on the average
    const mean = (i: number) => { const js = loop[i], ws = walls[i], k = js.length, v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let q = 0; q < k; q++) { const o = js[q] * 3, e = ws[q] < 0 ? -ws[q] - 1 : ws[q]; v[0] += J[o] / k; v[1] += J[o + 1] / k; v[2] += J[o + 2] / k; v[3] += Jn[o]; v[4] += Jn[o + 1]; v[5] += Jn[o + 2]; v[6] += deep[e] / k; v[7] += tender[e] / k; v[8] += old[e] / k; v[9] += warm[js[q]] / k; } const l = Math.hypot(v[3], v[4], v[5]) || 1; v[3] /= l; v[4] /= l; v[5] /= l; return v; };
    for (const { cell, top } of lids) { const v = mean(cell); for (let c = 0; c < 3; c++) { X[top * 3 + c] = v[c] + v[3 + c] * v[6]; X[top * 3 + 3 + c] = v[c] - v[3 + c] * v[6]; } for (let c = 0; c < 3; c++) T[top * 4 + c] = T[top * 4 + 4 + c] = v[7 + c]; if (coat) T[top * 4 + 3] = T[top * 4 + 7] = coat[cell]; }
    for (const q of needles) needle(q, p.needles.get(q.cell) ?? [], mean(q.cell));
    for (const { run, to: c } of fans) { let x = 0, y = 0, z = 0; for (const v of run) { x += X[v * 3]; y += X[v * 3 + 1]; z += X[v * 3 + 2]; } const k = run.length; X[c * 3] = x / k; X[c * 3 + 1] = y / k; X[c * 3 + 2] = z / k; for (let q = 0; q < 4; q++) T[c * 4 + q] = T[run[0] * 4 + q]; }
    bars.forEach((e, h) => {
      const f = left ? left[e] : 0, m = e * 3, i = (bar0 + h * 12) * 3;
      for (let s = 0; s < 3; s++) { // (its second end, its middle, its first end)
        const o = s === 1 ? m : ends[e * 2 + (s ? 0 : 1)] * 3, Q = s === 1 ? M : J, N = s === 1 ? Mn : Jn, a = ends[e * 2] * 3, b = ends[e * 2 + 1] * 3, nx = N[o], ny = N[o + 1], nz = N[o + 2]; let ux = J[a] - J[b], uy = J[a + 1] - J[b + 1], uz = J[a + 2] - J[b + 2]; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
        // (and it reaches a little beyond its corner: where all three that meet there are to melt there is no web to join them)
        const w = wide[e] * 0.9 * f, d = deep[e] * 0.96 * f, lx = (ny * uz - nz * uy) * w, ly = (nz * ux - nx * uz) * w, lz = (nx * uy - ny * ux) * w, on = (s - 1) * 0.9 * w, x = Q[o] + ux * on, y = Q[o + 1] + uy * on, z = Q[o + 2] + uz * on;
        for (let k = 0; k < 4; k++) { const g = k === 0 || k === 3 ? 1 : -1, r = k < 2 ? 1 : -1, v = i + (s * 4 + k) * 3; X[v] = x + lx * g + nx * d * r; X[v + 1] = y + ly * g + ny * d * r; X[v + 2] = z + lz * g + nz * d * r; const t = v / 3 * 4; T[t] = tender[e]; T[t + 1] = old[e]; T[t + 2] = (warm[a / 3] + warm[b / 3]) / 2; }
      }
    });
    for (let v = 0; v < keep.length; v++) { const k = keep[v]; pos[v * 3] = X[k * 3]; pos[v * 3 + 1] = X[k * 3 + 1]; pos[v * 3 + 2] = X[k * 3 + 2]; for (let q = 0; q < 4; q++) kind[v * 4 + q] = T[k * 4 + q]; }
  };
  // The second wall, as far as it has come. It was laid out once and for all, and a plate that is there stays where it is
  let sideOf: Float32Array | undefined; const spot = new Float32Array(nj * 3), grown = new Float32Array(nj);
  const second = (p: Pose) => {
    const { K, Kn, web, way, waist, far, lift } = I, least = p.least ?? 0, thick = (j: number) => Math.max(I.thick[j], least * 1.1), warm = p.warm ?? cold;
    if (!sideOf) { sideOf = new Float32Array(nk * 6); for (let q = 0; q < nk * 2; q++) { const o = ends[q] * 3, m = ends[q ^ 1] * 3, nx = Kn[o], ny = Kn[o + 1], nz = Kn[o + 2]; let ux = K[m] - K[o], uy = K[m + 1] - K[o + 1], uz = K[m + 2] - K[o + 2]; const u = ux * nx + uy * ny + uz * nz; ux -= u * nx; uy -= u * ny; uz -= u * nz; const l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; sideOf[q * 3] = (ny * uz - nz * uy) / l; sideOf[q * 3 + 1] = (nz * ux - nx * uz) / l; sideOf[q * 3 + 2] = (nx * uy - ny * ux) / l; } }
    const S = sideOf, below = (j: number, k: number) => (X[sides3[j * 3] * 6 + 3 + k] + X[sides3[j * 3 + 1] * 6 + 3 + k] + X[sides3[j * 3 + 2] * 6 + 3 + k]) / 3; innerAt(I, p.day ?? 1e9, (j) => [below(j, 0), below(j, 1), below(j, 2)], spot, grown);
    const long = (e: number) => { const a = ends[e * 2] * 3, b = ends[e * 2 + 1] * 3; return Math.hypot(K[a] - K[b], K[a + 1] - K[b + 1], K[a + 2] - K[b + 2]); };
    for (const j of plates) {
      const o = j * 3, g = grown[j], d = thick(j) * (0.3 + 0.7 * g); for (let q = 0; q < 3; q++) {
        const c = sides3[o + q], a = into[c] * 3, b = away[c] * 3, bx = S[b] - S[a], by = S[b + 1] - S[a + 1], bz = S[b + 2] - S[a + 2], l = Math.sqrt(bx * bx + by * by + bz * bz) || 1, r = Math.max(Math.min(web[j], 0.42 * long(into[c] >> 1), 0.42 * long(away[c] >> 1)), least * 2.4) * Math.max(g, 0.02) / l, v = (in0 + c * 2) * 3, t = v / 3 * 4;
        for (let k = 0; k < 3; k++) { const x = spot[o + k] + (k ? (k === 1 ? by : bz) : bx) * r; X[v + k] = x + Kn[o + k] * d; X[v + 3 + k] = x - Kn[o + k] * d; } T[t] = T[t + 4] = 0; T[t + 1] = T[t + 5] = 0.5; T[t + 2] = T[t + 6] = warm[j]; T[t + 3] = T[t + 7] = 1;
        if (I.strut[j]) { // (it is narrowest half way down)
          // (what has three sides, or ends in a point, loses most when it is rounded: a print allows for that)
          const w = Math.max(0.0030 + 0.0016 * round[j], least * 2.7) * Math.min(1, 0.35 + g) / l, m = (inR + c) * 3, tm = m / 3 * 4; X[m] = (below(j, 0) + spot[o]) / 2 + bx * w; X[m + 1] = (below(j, 1) + spot[o + 1]) / 2 + by * w; X[m + 2] = (below(j, 2) + spot[o + 2]) / 2 + bz * w; T[tm] = 0; T[tm + 1] = 0.6; T[tm + 2] = warm[j]; T[tm + 3] = 0.6;
          const h = (inQ + c) * 3, th = h / 3 * 4; for (let k = 0; k < 3; k++) X[h + k] = mix(below(j, k), X[c * 6 + 3 + k], 0.8) + Kn[o + k] * 0.0012; T[th] = 0; T[th + 1] = 0.6; T[th + 2] = warm[j]; T[th + 3] = 0.3;
        }
      }
    }
    const across = (v: number, x: number, y: number, z: number, e: number, w: number, d: number, dark: number) => { const a = ends[e * 2] * 3, b = ends[e * 2 + 1] * 3; let nx = Kn[a] + Kn[b], ny = Kn[a + 1] + Kn[b + 1], nz = Kn[a + 2] + Kn[b + 2], ux = K[a] - K[b], uy = K[a + 1] - K[b + 1], uz = K[a + 2] - K[b + 2]; const l = Math.hypot(ux, uy, uz) || 1, m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; ux /= l; uy /= l; uz /= l; const lx = (ny * uz - nz * uy) * w, ly = (nz * ux - nx * uz) * w, lz = (nx * uy - ny * ux) * w;
      for (let k = 0; k < 4; k++) { const g = k < 2 ? 1 : -1, r = k % 2 ? -d : d, i = (v + k) * 3, t = (v + k) * 4; X[i] = x + lx * g + nx * r; X[i + 1] = y + ly * g + ny * r; X[i + 2] = z + lz * g + nz * r; T[t] = 0; T[t + 1] = 0.5; T[t + 2] = (warm[a / 3] + warm[b / 3]) / 2; T[t + 3] = dark; } };
    for (const e of joins) { const a = ends[e * 2], b = ends[e * 2 + 1], g = Math.min(grown[a], grown[b]), born = I.of[a] === b || I.of[b] === a ? Math.max(g, 0.45 * Math.max(grown[a], grown[b])) : g; across(inM + e * 4, (spot[a * 3] + spot[b * 3]) / 2, (spot[a * 3 + 1] + spot[b * 3 + 1]) / 2, (spot[a * 3 + 2] + spot[b * 3 + 2]) / 2, e, Math.max(waist[e], least * 1.3) * born, (thick(a) + thick(b)) / 2 * born, 1); }
    // (a point is hollow in its flanks, as a thorn is, and bent more and more toward its end)
    for (const e of tips) for (let h = 0; h < 2; h++) {
      const j = ends[e * 2 + h], q = ends[e * 2 + 1 - h]; if (!I.on[j] || (way[e] !== 4 && way[e] !== (h ? 2 : 3))) continue; const g = grown[j], o = j * 3, m = q * 3, s = 0.2 + 0.8 * g;
      for (const [to, part, bent, w, d] of [[inH, 0.45, 0.3, 0.0021, 0.62 * I.thick[j]], [inT, 1, 1, 0.0006, 0.0006]]) { const f = far[e * 2 + h] * g * part, n = lift[e * 2 + h] * g * bent, P = (k: number) => spot[o + k] + (K[m + k] - K[o + k]) * f + Kn[o + k] * n; across(to + e * 8 + h * 4, P(0), P(1), P(2), e, Math.max(w, least) * s, Math.max(d, least) * s, 1); }
    }
  };
  // Round a pore, each wall's two ends and its middle stand in the order they come in: where they have passed one another they are drawn back until they no longer do
  const tidy = (J: Float32Array) => {
    for (let i = 0; i < nc; i++) { const js = loop[i], ws = walls[i], m = js.length;
      if (shut[i]) { for (const w of ws) { const e = w < 0 ? -w - 1 : w; if (gone[e]) continue; const v = mid(e, w < 0 ? 1 : 0) * 3, o = mid(e, w < 0 ? 0 : 1) * 3; for (let c = 0; c < 6; c++) X[v + c] += (X[o + c] - X[v + c]) * 0.35; } continue; }
      for (let pass = 0; pass < 12; pass++) { let any = false;
        for (let k = 0; k < m; k++) { const a = (first[i] + (k + m - 1) % m) * 6, c = (first[i] + k) * 6, w = ws[k], e = w < 0 ? -w - 1 : w, b = mid(e, w < 0 ? 1 : 0) * 3, p = js[(k + m - 1) % m] * 3, q = js[k] * 3; let dx = J[q] - J[p], dy = J[q + 1] - J[p + 1], dz = J[q + 2] - J[p + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
          for (let h = 0; h < 6; h += 3) { const on = (v: number) => (X[v + h] - J[p]) * dx + (X[v + h + 1] - J[p + 1]) * dy + (X[v + h + 2] - J[p + 2]) * dz, go = (v: number, s: number) => { X[v + h] += dx * s; X[v + h + 1] += dy * s; X[v + h + 2] += dz * s; }; let s = on(a), t = on(c); if (t - s < 0.0004) { any = true; const g = (0.0005 - (t - s)) / 2; go(a, -g); go(c, g); s -= g; t += g; } if (gone[e]) continue; const u = on(b), z = Math.min(t, Math.max(s, u)); if (z !== u) go(b, z - u); } }
        if (!any) break; } }
  };
  // The last of a point: rings along the strand, finer and finer. It goes on from the middle of its last cell, as that stands, and beside the strand if that is where it is: or it would sit on the arm as something put there, and its rings would
  // turn in on themselves. Each corner of the cell keeps its own side all the way; and what it stands ahead of the others or behind them is lost by and by, so that no ring comes before the one it goes on from
  const needle = ({ cell, rim, from, press, behind }: { cell: number; rim: Int32Array; from: number; press: number[]; behind: number[] }, way: number[], v: number[]) => {
    const m = rim.length, tip = from + RINGS * m; for (let k = from; k <= tip; k++) for (let c = 0; c < 3; c++) T[k * 4 + c] = v[7 + c];
    const nodes: number[][] = [], w3 = way.length, end = way.slice(w3 - 3); for (let k = 0; k + 3 < w3; k += 3) { const a = way.slice(k, k + 3), l = nodes[nodes.length - 1], far = (b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if ((!l || far(l) > 0.005) && far(end) > 0.005) nodes.push(a); } if (w3) nodes.push(end);
    if (nodes.length < 2) { for (let r = 0; r <= RINGS; r++) for (let q = 0; q < (r < RINGS ? m : 1); q++) { const f = (r + 1) / (RINGS + 1), k = from + r * m + q; for (let c = 0; c < 3; c++) X[k * 3 + c] = mix(X[rim[q] * 3 + c], v[c] + v[3 + c] * v[6], r < RINGS ? f : 1); if (coat) T[k * 4 + 3] = coat[cell]; } return; }
    const run = [0]; for (let k = 1; k < nodes.length; k++) run.push(run[k - 1] + Math.hypot(nodes[k][0] - nodes[k - 1][0], nodes[k][1] - nodes[k - 1][1], nodes[k][2] - nodes[k - 1][2])); const long = run[run.length - 1];
    const on = (s: number) => { let k = 1; while (k < run.length - 1 && run[k] < s) k++; const f = (s - run[k - 1]) / (run[k] - run[k - 1]), a = nodes[k - 1], b = nodes[k]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; }, dir = (s: number) => { const p = on(s - 0.012), q = on(s + 0.012), l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l]; };
    // (its middle, and where along the strand that is)
    const o = [0, 0, 0]; for (const k of rim) for (let c = 0; c < 3; c++) o[c] += X[k * 3 + c] / m;
    let s0 = 0, near = 9; for (let k = 1; k < nodes.length; k++) { const a = nodes[k - 1], b = nodes[k], l = run[k] - run[k - 1], f = Math.min(1, Math.max(k === 1 ? -9 : 0, ((o[0] - a[0]) * (b[0] - a[0]) + (o[1] - a[1]) * (b[1] - a[1]) + (o[2] - a[2]) * (b[2] - a[2])) / (l * l))), d = Math.hypot(mix(a[0], b[0], f) - o[0], mix(a[1], b[1], f) - o[1], mix(a[2], b[2], f) - o[2]); if (d < near) { near = d; s0 = run[k - 1] + f * l; } }
    let t = dir(s0); const at0 = on(s0), left = long - s0, firm = Math.min(1, Math.max(0, left) / 0.05);
    // (The skin of a point runs smoothly into this: so nothing of its last cell is much narrower than the skin next behind it, nor as wide as that)
    let least = 0.0106, most = 9; if (behind.length) { let sum = 0; for (const k of behind) { const ex = X[k * 3] - o[0], ey = X[k * 3 + 1] - o[1], ez = X[k * 3 + 2] - o[2], u = ex * t[0] + ey * t[1] + ez * t[2]; sum += Math.sqrt(Math.max(0, ex * ex + ey * ey + ez * ez - u * u)); } sum /= behind.length; least = Math.min(0.0125, Math.max(0.0030, 0.84 * sum)); most = Math.max(least * 1.06, 0.96 * sum); }
    for (const k of press) { const i = k * 3, ex = X[i] - o[0], ey = X[i + 1] - o[1], ez = X[i + 2] - o[2], u = ex * t[0] + ey * t[1] + ez * t[2], rx = ex - t[0] * u, ry = ey - t[1] * u, rz = ez - t[2] * u, d = Math.hypot(rx, ry, rz) || 1, f = d < least ? (least / d - 1) * firm : d > most ? (most / d - 1) * firm : 0; X[i] += rx * f; X[i + 1] += ry * f; X[i + 2] += rz * f; }
    // (where each corner of its rim stands: which way round the strand, how far from it, and how far ahead. Further on they stand evenly round it, in the order they come in)
    const len = new Float64Array(m), ahead = new Float64Array(m), turn = new Float64Array(m), side = [X[rim[0] * 3] - o[0], X[rim[0] * 3 + 1] - o[1], X[rim[0] * 3 + 2] - o[2]], up3 = [0, 0, 0], square = () => { const u = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; for (let c = 0; c < 3; c++) side[c] -= t[c] * u; const l = Math.hypot(side[0], side[1], side[2]) || 1; for (let c = 0; c < 3; c++) side[c] /= l; up3[0] = t[1] * side[2] - t[2] * side[1]; up3[1] = t[2] * side[0] - t[0] * side[2]; up3[2] = t[0] * side[1] - t[1] * side[0]; };
    let r0 = 0, over = 0, sn = 0, cs = 0; square();
    for (let q = 0; q < m; q++) { const i = rim[q] * 3, ex = X[i] - o[0], ey = X[i + 1] - o[1], ez = X[i + 2] - o[2], x = ex * side[0] + ey * side[1] + ez * side[2], y = ex * up3[0] + ey * up3[1] + ez * up3[2]; len[q] = Math.hypot(x, y); turn[q] = Math.atan2(y, x); ahead[q] = ex * t[0] + ey * t[1] + ez * t[2]; r0 += len[q] / m; over = Math.max(over, ahead[q]); sn += Math.sin(turn[q] - q / m * 2 * Math.PI); cs += Math.cos(turn[q] - q / m * 2 * Math.PI); }
    const begin = Math.atan2(sn, cs), off = turn.map((v, q) => { const d = begin + q / m * 2 * Math.PI - v; return d - 2 * Math.PI * Math.round(d / (2 * Math.PI)); });
    const goes = Math.max(left, 0.004, 1.6 * over);
    for (let r = 1; r <= RINGS; r++) {
      const u = r / RINGS, s = s0 + u * goes, p = on(s), R = mix(r0, Math.min(0.0052, 0.8 * r0), Math.pow(u, 0.8)) * (r === RINGS ? 0.62 : 1), even = Math.min(1, u * 5); t = dir(s); square();
      for (let q = 0; q < m; q++) { const w = R * mix(len[q] / r0, 1, even), a = turn[q] + off[q] * even, x = Math.cos(a) * w, y = Math.sin(a) * w, h = ahead[q] * (1 - u), k = from + (r - 1) * m + q; for (let c = 0; c < 3; c++) X[k * 3 + c] = p[c] + o[c] - at0[c] + side[c] * x + up3[c] * y + t[c] * h; if (coat) T[k * 4 + 3] = mix(coat[cell], 0.5, smooth(0, 0.7, u)); }
    }
    const e = on(s0 + goes); for (let c = 0; c < 3; c++) X[tip * 3 + c] = e[c] + o[c] - at0[c] + t[c] * 0.0022;
  };
  const from = growing ? new Float32Array(F.length - 2 * days.length) : undefined; if (from) { let q = 0; for (let f = 0; f < days.length; f++) for (let k = A[f] + 2; k < A[f + 1]; k++) from[q++] = days[f]; }
  return { corners: keep.length, faces: F, at: A, index: triangles(F, A), from, born: growing ? Float32Array.from(days) : undefined, place };
}

/** What comes of it when every face is made into as many four-sided ones as it has corners: how many corners there are then (first those there were, then one to each edge, then one to each face), how many of these are edges', the faces, and how many edges met at each corner */
export interface Split { corners: number; edges: number; quads: Int32Array; val: Uint16Array; meets(): Meets }
/** What touches what in it. Of each edge its two ends and the two faces that meet there: the first of these goes along it from the one end to the other. Of each face the first of those that are made of it, twice over, and one more if they are four and not three. And of each old corner where the list of those begins that lie round it (and, last, where all of them end), and then all the lists */
export interface Meets { edges: Uint32Array; faces: Uint32Array; around: Uint32Array }
type Faced = Pick<Shape, 'corners' | 'faces' | 'at'>;
export function split(s: Faced): Split { const { corners, edges, quads, val, meets } = cut(s); return { corners, edges, quads, val, meets }; }
function cut({ corners: nv, faces, at }: Faced) {
  const nf = at.length - 1, half = faces.length, edge = new Int32Array(half), far = new Int32Array(half), first = new Int32Array(nv).fill(-1), more = new Int32Array(half), lead: number[] = [], two: number[] = []; let ne = 0;
  // (the two sides of each edge are matched through a small table of what leaves each corner)
  for (let f = 0; f < nf; f++) for (let k = at[f]; k < at[f + 1]; k++) { const a = faces[k], b = faces[k + 1 < at[f + 1] ? k + 1 : at[f]]; let e = -1; for (let q = first[b]; q >= 0; q = more[q]) if (far[q] === a) { e = edge[q]; two[e * 2 + 1] = f; break; } if (e < 0) { e = ne++; lead.push(a, b); two.push(f, f); } edge[k] = e; far[k] = b; more[k] = first[a]; first[a] = k; }
  const ends = Int32Array.from(lead), val = new Uint16Array(nv); for (const v of ends) val[v]++;
  const quads = new Int32Array(half * 4); { let q = 0; for (let f = 0; f < nf; f++) for (let k = at[f]; k < at[f + 1]; k++) { const back = k > at[f] ? k - 1 : at[f + 1] - 1; quads[q++] = faces[k]; quads[q++] = nv + edge[k]; quads[q++] = nv + ne + f; quads[q++] = nv + edge[back]; } }
  const meets = () => {
    const edges = new Uint32Array(ne * 4), its = new Uint32Array(nf), around = new Uint32Array(nv + 1 + half); for (let e = 0; e < ne; e++) { const o = e * 4; edges[o] = ends[e * 2]; edges[o + 1] = ends[e * 2 + 1]; edges[o + 2] = two[e * 2]; edges[o + 3] = two[e * 2 + 1]; }
    for (let f = 0; f < nf; f++) its[f] = at[f] * 2 + (at[f + 1] - at[f] > 3 ? 1 : 0); for (const v of faces) around[v + 1]++; for (let v = 0; v < nv; v++) around[v + 1] += around[v]; const next = around.slice(0, nv); for (let k = 0; k < half; k++) around[nv + 1 + next[faces[k]]++] = k; return { edges, faces: its, around };
  };
  return { corners: nv + ne + nf, edges: ne, quads, val, meets, ends, edge, half };
}

/** A shape rounded once: every face becomes as many four-sided ones as it has corners, and every corner is drawn toward its neighbours (Catmull and Clark's way). */
export interface Rounded extends Split { index: Uint32Array; place(pos: Float32Array, kind: Float32Array, P: Float32Array, T: Float32Array): void }
export function rounded(s: Faced): Rounded {
  const { corners: nv, faces, at } = s, nf = at.length - 1, { corners: V, edges: ne, quads, val, meets, ends, edge, half } = cut(s);
  const index = new Uint32Array(half * 6); for (let k = 0; k < half; k++) { const a = quads[k * 4], b = quads[k * 4 + 1], c = quads[k * 4 + 2], d = quads[k * 4 + 3]; index.set([a, b, c, a, c, d], k * 6); }
  const place = (pos: Float32Array, kind: Float32Array, P: Float32Array, T: Float32Array) => {
    P.fill(0); T.fill(0); const e0 = nv * 3, f0 = (nv + ne) * 3;
    for (let f = 0; f < nf; f++) { const o = f0 + f * 3, s = at[f], t = at[f + 1], m = 1 / (t - s); let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0, d = 0; for (let k = s; k < t; k++) { const v = faces[k]; x += pos[v * 3]; y += pos[v * 3 + 1]; z += pos[v * 3 + 2]; a += kind[v * 4]; b += kind[v * 4 + 1]; c += kind[v * 4 + 2]; d += kind[v * 4 + 3]; } x *= m; y *= m; z *= m; P[o] = x; P[o + 1] = y; P[o + 2] = z; const q = o / 3 * 4; T[q] = a * m; T[q + 1] = b * m; T[q + 2] = c * m; T[q + 3] = d * m;
      for (let k = s; k < t; k++) { const v = faces[k] * 3, e = e0 + edge[k] * 3; P[v] += x; P[v + 1] += y; P[v + 2] += z; P[e] += x / 4; P[e + 1] += y / 4; P[e + 2] += z / 4; } }
    for (let e = 0; e < ne; e++) { const a = ends[e * 2], b = ends[e * 2 + 1], o = e0 + e * 3; for (let c = 0; c < 3; c++) { const s = pos[a * 3 + c] + pos[b * 3 + c]; P[o + c] += s / 4; P[a * 3 + c] += s; P[b * 3 + c] += s; } for (let c = 0; c < 4; c++) T[(nv + e) * 4 + c] = (kind[a * 4 + c] + kind[b * 4 + c]) / 2; }
    for (let v = 0; v < nv; v++) { const k = val[v], o = v * 3; for (let c = 0; c < 3; c++) P[o + c] = (P[o + c] / k + (k - 3) * pos[o + c]) / k; for (let c = 0; c < 4; c++) T[v * 4 + c] = kind[v * 4 + c]; }
  };
  return { corners: V, edges: ne, quads, val, meets, index, place };
}

/** Draws every corner of a surface toward its neighbours, as far as `rounded` does, but makes no new ones: so that what is drawn while a body grows lies on the very surface that is drawn when it stands still. The first `many` of its faces count */
export function soften({ corners, faces, at }: Faced): (pos: Float32Array, many: number) => void {
  const sum = new Float32Array(corners * 3), val = new Uint16Array(corners);
  return (pos, many) => {
    sum.fill(0); val.fill(0);
    for (let f = 0; f < many; f++) {
      const s = at[f], t = at[f + 1], m = 1 / (t - s); let x = 0, y = 0, z = 0; for (let k = s; k < t; k++) { const v = faces[k] * 3; x += pos[v]; y += pos[v + 1]; z += pos[v + 2]; } x *= m; y *= m; z *= m;
      for (let k = s; k < t; k++) { const v = faces[k], o = v * 3, p = faces[k > s ? k - 1 : t - 1] * 3, q = faces[k + 1 < t ? k + 1 : s] * 3; val[v]++; sum[o] += x + pos[o] + (pos[p] + pos[q]) / 2; sum[o + 1] += y + pos[o + 1] + (pos[p + 1] + pos[q + 1]) / 2; sum[o + 2] += z + pos[o + 2] + (pos[p + 2] + pos[q + 2]) / 2; }
    }
    for (let v = 0; v < corners; v++) { const k = val[v]; if (k < 3) continue; for (let o = v * 3; o < v * 3 + 3; o++) pos[o] = (sum[o] / k + (k - 3) * pos[o]) / k; }
  };
}

function triangles(faces: Int32Array, at: Int32Array): Uint32Array { let n = 0; for (let f = 0; f + 1 < at.length; f++) n += at[f + 1] - at[f] - 2; const index = new Uint32Array(n * 3); let q = 0; for (let f = 0; f + 1 < at.length; f++) for (let k = at[f] + 1; k + 1 < at[f + 1]; k++) { index[q++] = faces[at[f]]; index[q++] = faces[k]; index[q++] = faces[k + 1]; } return index; }

/** which way a surface faces at each of its corners */
export function normals(pos: Float32Array, index: Uint32Array | Int32Array, nor: Float32Array, sides = 3, many = index.length) {
  nor.fill(0);
  for (let i = 0; i < many; i += sides) {
    // (of a triangle from its three corners, of a four-sided one from where its corners cross)
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3, d = sides === 4 ? index[i + 3] * 3 : a, ux = sides === 4 ? pos[c] - pos[a] : pos[b] - pos[a], uy = sides === 4 ? pos[c + 1] - pos[a + 1] : pos[b + 1] - pos[a + 1], uz = sides === 4 ? pos[c + 2] - pos[a + 2] : pos[b + 2] - pos[a + 2], vx = sides === 4 ? pos[d] - pos[b] : pos[c] - pos[a], vy = sides === 4 ? pos[d + 1] - pos[b + 1] : pos[c + 1] - pos[a + 1], vz = sides === 4 ? pos[d + 2] - pos[b + 2] : pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    nor[a] += x; nor[a + 1] += y; nor[a + 2] += z; nor[b] += x; nor[b + 1] += y; nor[b + 2] += z; nor[c] += x; nor[c + 1] += y; nor[c + 2] += z; if (sides === 4) { nor[d] += x; nor[d + 1] += y; nor[d + 2] += z; }
  }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.sqrt(nor[i] * nor[i] + nor[i + 1] * nor[i + 1] + nor[i + 2] * nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
}

/** Whether a surface is closed and in one piece, and what it holds: asked of the surface itself, not taken on trust. */
export function sound(pos: Float32Array, index: Uint32Array) {
  const nv = pos.length / 3, up = new Int32Array(nv).map((_, i) => i), root = (v: number): number => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; }, seen = new Map<number, number>(); let volume = 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]; up[root(a)] = root(b); up[root(b)] = root(c);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = Math.min(p, q) * nv + Math.max(p, q); seen.set(k, (seen.get(k) ?? 0) + (p < q ? 1 : 65536)); }
    const A = a * 3, B = b * 3, C = c * 3; volume += (pos[A] * (pos[B + 1] * pos[C + 2] - pos[B + 2] * pos[C + 1]) + pos[A + 1] * (pos[B + 2] * pos[C] - pos[B] * pos[C + 2]) + pos[A + 2] * (pos[B] * pos[C + 1] - pos[B + 1] * pos[C])) / 6;
  }
  let holes = 0; for (const v of seen.values()) if (v !== 65537) holes++;
  const pieces = new Set<number>(); for (let i = 0; i < index.length; i += 3) pieces.add(root(index[i]));
  return { triangles: index.length / 3, openEdges: holes, pieces: pieces.size, volume };
}
