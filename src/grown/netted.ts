// A net that is knotted one knot at a time: the way of the rain.
//
// Each knot lies a golden angle further round than the one before it, and only so much further on that it has the room that a mesh has there: and
// that is how much it rained about then. From every knot a strand goes on to the nearest one that comes after it on the one hand, and to the nearest
// on the other. Nobody says which those are. They are always as many knots further on as one of Fibonacci's numbers, the fifth and the eighth where
// the body is slim, the eighth and the thirteenth where it has got broader: so its strands wind round it in two families, the one this way and the
// other that way, and wherever it gets broader or slimmer a new family sets in and an old one ends.
//
// It is as broad as the rain of four days was much. Some of its strands stand up as crests, with a row of windows under them; and each day on which it
// rained hard draws a thorn out of one. The wind of its days has bent it. Its first days are a tuft of roots, and its last a hem that lies in waves. What
// lives in it hangs in there, and reaches out to the widest of its meshes.

import { chance, clamp, mix, smooth, wander, type Day } from './sim.ts';
import type { V3 } from './sheets.ts';
import type { Strands } from './bars.ts';
import type { Build } from './plans.ts';
import { curve, handOf, paceOf, said, seams, unit, type Raw, type Said } from './raw.ts';

const TAU = 2 * Math.PI, GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** the numbers of that row, and by how much so many golden angles are off from full turns: to the one hand and to the other in turn */
const FIB = [1, 2, 3, 5, 8, 13, 21, 34, 55], OFF = FIB.map((n) => { const a = (n * GOLDEN) % TAU; return a > Math.PI ? a - TAU : a; });
/** how long a day is; so many days it has behind it when it is first seen; and so long before the last day its hem is laid, to be there by then */
const ON = 0.0455, BEFORE = 3, DONE = 2.6;
const add = (a: ArrayLike<number>, b: ArrayLike<number>, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: ArrayLike<number>, b: ArrayLike<number>): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dist = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export function nettedOf(days: Day[], seed: number, build?: Build): Raw {
  const { times, much } = handOf(build), pace = paceOf(days, build), last = days.length, rnd = chance(seed * 41 + 23), seam = seams(days), wider = clamp(build?.pores ?? 1, 0.55, 1.8);
  const from = -BEFORE, to = last - DONE, far = to + 1.5, part = (t: number) => clamp((t - from) / (to - from)), on = ON * pace * times('tall', 0.42);
  /** a reading as it goes over from day to day */
  const read = (n: Said, by: number) => curve((t) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const e = Math.exp(-((k / 2) ** 2)); s += e * said(days, n, t + k * by); w += e; } return s / w; }, from, far, 160), level = read('own', 0.7), wet = read('wet', 0.5), cold = read('cold', 0.7), moist = read('moist', 0.8);

  // --- how broad it is, and how wide its meshes are ---
  const mouth = times('curl', 0.9), opens = (t: number) => smooth(to - 3.6, far, t) ** 1.5, wide = curve((t) => (0.040 + 0.142 * smooth(-0.04, 0.52, part(t)) ** 0.60 + 0.020 * part(t)) * (0.66 + 0.95 * level(t)) * times('full', 0.5) * (1 + 0.42 * mouth * opens(t)), from, far, 240);
  const mesh = curve((t) => Math.min(mix(0.047, 0.104, clamp(0.6 * wet(t) + 0.55 * level(t))) * wider ** 0.75, 1.10 * wide(t)), from, far, 160);

  // --- its middle: it bows, with its mouth toward whoever sees it first (frame.ts); and the wind of every day has bent what was laid on it a little further ---
  const side = Math.PI / 2 + 1.2 * (rnd() - 0.5), bow = 1.25 * (build?.arch ?? 1), blown = 0.085 * (build?.wind ?? 1), N = 240, path: V3[] = []; { let p: V3 = [0, 0, 0], x = 0, z = 0; for (let k = 0; k <= N; k++) { path.push(p); const t = mix(from, far, (k + 0.5) / N), dt = (far - from) / N; if (t > 0) { x += blown * said(days, 'wx', t) * dt; z += blown * said(days, 'wz', t) * dt; } const sx = 1.0 * Math.tanh(bow * (part(t) - 0.42) * Math.cos(side) + x), sz = 1.0 * Math.tanh(bow * (part(t) - 0.42) * Math.sin(side) + z); p = add(p, unit([sx, 1, sz]), on * dt); } }
  { const lo = [0, 1, 2].map((c) => Math.min(...path.map((p) => p[c]))), hi = [0, 1, 2].map((c) => Math.max(...path.map((p) => p[c]))); for (const p of path) for (let c = 0; c < 3; c++) p[c] -= (lo[c] + hi[c]) / 2; }
  const axis = (t: number): V3 => { const q = clamp((t - from) / (far - from)) * N, i = Math.min(N - 1, Math.floor(q)); return [0, 1, 2].map((c) => mix(path[i][c], path[i + 1][c], q - i)) as V3; }, frame = (t: number): [V3, V3, V3] => { const e = 0.35, y = unit(sub(axis(clamp(t + e, from, far)), axis(clamp(t - e, from, far)))), x = unit([1 - y[0] * y[0], -y[0] * y[1], -y[0] * y[2]]); return [x, cross(x, y), y]; };

  // --- its knots, one after another ---
  const T: number[] = [], hand = rnd() < 0.5 ? 1 : -1, begin = TAU * rnd(); for (let t = from; t < far && T.length < 2600;) { T.push(t); const e = 0.15, slope = (wide(t + e) - wide(t - e)) / (2 * e * on), m = mesh(t); t += m * m / (TAU * wide(t) * on * Math.hypot(1, slope)); }
  const n = T.length, angle = (k: number) => begin + hand * k * GOLDEN, time = (k: number): number => { const i = clamp(Math.floor(k), 0, n - 2), u = k - i, b = T[i], c = T[i + 1], a = T[Math.max(0, i - 1)], d = T[Math.min(n - 1, i + 2)]; return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };

  // --- which of its strands are its crests: three of them or five, of the family that goes about once round it. They stand as far from one another as they can, but no two gaps are alike ---
  const family = FIB.reduce((b, m, i) => (m < 5 ? b : Math.abs(Math.log(Math.abs(OFF[i]) * n / m / TAU / 1.05)) < Math.abs(Math.log(Math.abs(OFF[b]) * n / FIB[b] / TAU / 1.05)) ? i : b), 3), M = FIB[family], count = Math.min(M - 2, rnd() < 0.5 ? 3 : 5), crests: { r: number; high: number; way: number; a: number }[] = [];
  /** where the crest with a first knot lies at a time */ const runs = (r: number, t: number): number => { let i = 0, j = n - 1; while (i < j) { const m = (i + j) >> 1; if (T[m] <= t) i = m + 1; else j = m; } const k = i ? i - 1 + clamp((t - T[i - 1]) / (T[i] - T[i - 1])) : 0; return angle(r) + hand * (k - r) / M * OFF[family]; }, full = (a: number) => ((a % TAU) + TAU) % TAU;
  { const lies = Array.from({ length: M }, (_, r) => ({ r, a: full(runs(r, to)) })), a0 = TAU * rnd(); for (let j = 0; j < count; j++) { const goal = a0 + TAU * (j + 0.32 * (rnd() - 0.5)) / count, off = (a: number) => Math.abs(full(a - goal + Math.PI) - Math.PI), it = lies.filter((l) => !crests.some((c) => c.r === l.r)).reduce((b, l) => (off(l.a) < off(b.a) ? l : b)); crests.push({ ...it, high: mix(0.80, 1.20, rnd()), way: TAU * rnd() }); } crests.sort((p, q) => p.a - q.a); }

  // --- the ground that its knots lie on: not quite round; and toward its hem it is drawn out where a crest comes to it, and drawn in between two of them ---
  const w = Array.from({ length: 4 }, () => TAU * rnd()), hem = (a0: number) => { const a = full(a0); let i = crests.findIndex((c) => c.a > a); if (i < 0) i = 0; const p = crests[(i + count - 1) % count], q = crests[i], gap = full(q.a - p.a) || TAU, u = full(a - p.a) / gap; return mix(p.high, q.high, smooth(0, 1, u)) * 0.95 - (0.70 + 0.55 * clamp(gap / 2.1)) * Math.sin(Math.PI * clamp(u)) ** 0.75 + 0.10 * Math.sin(8 * a + w[2]); };
  const round = (a: number, t: number) => 1 + 0.060 * Math.cos(2 * a + w[0] + 0.05 * t) + 0.040 * Math.cos(3 * a + w[1] - 0.09 * t) + 0.16 * (1 - opens(t)) * (wander(2.1 * Math.cos(a) + 9, t * 0.20, 2.1 * Math.sin(a) + 9, seed) - 0.5) + 0.24 * mouth * opens(t) * hem(a);
  const place = (a: number, t: number, out = 0): V3 => { const [x, z] = frame(t), r = wide(t) * round(a, t) + out, p = axis(t); return add(add(p, x, r * Math.cos(a)), z, r * Math.sin(a)); };
  /** (they do not lie quite evenly: each is a little off its place, and those about it the same way) */
  const lie = (a: number, t: number, out = 0): V3 => { const q = smooth(from, from + 3, t), m = mesh(t), x = 2.6 * Math.cos(a) + 9, z = 2.6 * Math.sin(a) + 9; return place(a + q * 0.34 * m / wide(t) * (wander(x, t * 0.42, z, seed + 2) - 0.5), clamp(t + q * 0.30 * m / on * (wander(x + 17, t * 0.42, z, seed + 5) - 0.5), from, far), out); };
  const outward = (a: number, t: number): V3 => { const e = 0.02, u = sub(place(a + e, t), place(a - e, t)), v = sub(place(a, Math.min(far, t + 0.1)), place(a, Math.max(from, t - 0.1))); return unit(cross(v, u)); };

  const knots = T.map((t, k) => lie(angle(k), t));
  /** when its hem is laid, by the angle */
  const edge = (a: number) => to - 0.35 + 1.45 * hem(a);

  // --- which of them are tied to one another: by knot, and by how many knots further on. The nearest on either hand is, and another that is all but as near by a finer strand ---
  const ties = FIB.map(() => new Float32Array(n)), best = [new Int8Array(n).fill(-1), new Int8Array(n).fill(-1)];
  for (let k = 0; k < n; k++) for (const s of [0, 1]) { let near = 9; const d = FIB.map((m, i) => { if (OFF[i] > 0 !== (s === 0) || k + m >= n) return 9; const l = dist(knots[k], knots[k + m]); if (l < near) { near = l; best[s][k] = i; } return l; }); d.forEach((l, i) => { if (l < 9) ties[i][k] = smooth(1.36, 1.05, l / near); }); }

  const strands: Strands[] = [], ends: { a: number; t: number; p: V3; d: V3; r: number; steep: number }[] = [], tips: number[] = [], stoutness = (t: number) => (0.80 + 0.46 * cold(t)) * (1 + seam(t)) * mix(0.55, 1, smooth(from, from + 5, t));
  FIB.forEach((m, i) => { for (let r = 0; r < m; r++) {
    let to_: number[] = []; const done = () => { if (to_.length > 5) strands.push({ at: Float32Array.from(to_), clear: 0.62, close: true }); to_ = []; };
    for (let k = r; k + m < n; k += m) {
      const e = ties[i][k]; if (e < 0.30) { done(); continue; } const e0 = k >= m ? Math.max(0.12, (e + ties[i][k - m]) / 2) : e, e1 = k + 2 * m < n ? Math.max(0.12, (e + ties[i][k + m]) / 2) : e, l = dist(knots[k], knots[k + m]), steep = clamp((T[k + m] - T[k]) * on / l), many = clamp(Math.round(l / 0.020), 2, 8); let cut = false;
      for (let s = to_.length ? 1 : 0; s <= many; s++) {
        const f = s / many, a = angle(k) + hand * f * OFF[i], t = time(k + f * m), over = t - edge(a), size = mix(e0, e1, f) ** 0.8 * mix(0.0048, 0.0084, steep) * stoutness(t) * (1 + 0.16 * Math.cos(TAU * f));
        if (over > 0) { const p = lie(a, t), q = to_.slice(-5) as unknown as V3; if (to_.length) ends.push({ a, t, p, d: unit(sub(p, q)), r: size, steep }); to_.push(...p, size, t); cut = true; break; } to_.push(...lie(a, t), size, t);
      }
      if (cut) { done(); break; }
    }
    done();
  } });
  // --- its hem, stout and in waves ---
  { const at: number[] = []; for (let k = 0; k <= 150; k++) { const a = TAU * (k % 150) / 150, t = edge(a); at.push(...lie(a, t), 0.0118 * (0.86 + 0.32 * cold(t)) * (1 + 0.20 * Math.sin(7 * a + w[3])), t); } strands.push({ at: Float32Array.from(at), clear: 0.5, close: true }); }

  // --- its crests stand up from it; and what of its rain was hard draws a thorn out of one of them ---
  const thorns: Raw['thorns'] = [];
  const tall = (j: number, t: number) => crests[j].high * (0.034 + 0.120 * level(t)) * times('hang', 0.9) * smooth(from + 1.5, from + 8, t) * smooth(to + 0.6, to - 2.6, t) * (0.86 + 0.28 * Math.sin(0.7 * t + crests[j].way)), crest = (j: number, t: number): number => runs(crests[j].r, t);
  // (each is a web of its own: spokes that stand on its knots, and threads from the one to the next that are drawn in between them, one along its edge and one half way up where there is room)
  const spur = Math.max(0, 1 + (much('arms') < 0 ? 1 : 1.5) * much('arms')) * times('long', 1.0); crests.forEach((c, j) => {
    const foot: number[] = [], rows: number[][][] = [[], []], put = (row: number, broken: boolean, at: number[]) => { const all = rows[row]; if (broken || !all.length) all.push([]); if (at.length) all[all.length - 1].push(...at); }; let open_ = [true, true];
    for (let k = c.r; k + M < n; k += M) {
      const l = dist(knots[k], knots[k + M]), many = clamp(Math.round(l / 0.018), 3, 10); let over = false; for (let s = 0; s < many; s++) {
        const f = s / many, a = angle(k) + hand * f * OFF[family], t = time(k + f * M), h = tall(j, t), S = stoutness(t), sag = Math.sin(Math.PI * f) ** 0.8; if (t > edge(a)) { over = true; break; } foot.push(...lie(a, t), 0.0100 * S, t);
        [1, 0.52].forEach((u, row) => { const is = h > (row ? 0.062 : 0.016); if (is) put(row, open_[row], [...lie(a, t, h * u * (1 - 0.30 * sag)), (row ? 0.0054 : 0.0084) * S, t + 0.4 + 0.8 * u]); open_[row] = !is; });
        if (!s && h > 0.016) { const at: number[] = []; for (let e = 0; e <= 4; e++) { const u = e / 4; at.push(...lie(a, t, u * (h * (1 + 0.30 * spur) + 0.006 * spur)), mix(0.0092, 0.0026, u ** 1.6) * S, t + 0.1 + 1.3 * u); } strands.push({ at: Float32Array.from(at), clear: 0.40, close: true }); }
      }
      if (over) break;
    }
    // (at its end it goes on beyond the hem, as a point of it)
    { const a = c.a, t = edge(a), p = lie(a, t), o = outward(a, t), y = frame(t)[2], long = 0.105 * c.high * mix(0.7, 1.3, level(t)) * times('long', 0.5); for (let s = 0; s <= 6; s++) { const u = s / 6; foot.push(...add(add(p, y, long * u * (0.55 - 0.25 * u)), o, long * u * (0.30 + 0.75 * u)), mix(0.0125, 0.0018, u ** 0.8), Math.min(last - 0.7, t + 0.1 + 1.0 * u)); } tips.push(...foot.slice(-5, -2)); }
    strands.push({ at: Float32Array.from(foot), clear: 0.35, close: true }); rows.forEach((all, row) => { for (const at of all) if (at.length > 5) strands.push({ at: Float32Array.from(at), clear: row ? 0.75 : 0.35, close: true }); });
  });
  // (with more of them wanted, lesser rains have one too; with fewer, only the hardest)
  const hard = 10 * 2 ** (-1.9 * much('arms')); let turn = Math.floor(count * rnd()); days.forEach((d, i) => {
    const t = i + 0.5, mm = d.mm ?? 0; if (mm < hard || t > to - 0.4 || t < 1.5) return; const j = turn,  a = crest(j, t), h = tall(j, t), p = lie(a, t, h), o = outward(a, t), y = frame(t)[2], way = unit(add(add(o, y, 0.42), [d.wx, 0, d.wz], 0.30)), long = (0.070 + 0.0064 * Math.min(mm, 32) + 0.030 * Math.max(0, much('arms'))) * times('long', 1.0), bend = add(y, o, -0.3), at: number[] = [];
    for (let s = -1; s <= 9; s++) { const u = Math.max(0, s / 9), q = s < 0 ? lie(a, t) : add(add(p, way, u * long), bend, 0.30 * u * u * long); at.push(...q, s < 0 ? 0.0125 : mix(0.0210, 0.0022, u ** 0.72) * (0.9 + 0.3 * cold(t)), t + 0.3 + 2.6 * u); } strands.push({ at: Float32Array.from(at), clear: 0.25 }); tips.push(at[at.length - 5], at[at.length - 4], at[at.length - 3]); thorns.push({ day: t, at: p, wind: false }); turn = (turn + (count > 3 ? 2 : 1)) % count;
  });

  // --- where its strands come to its hem the stoutest of them go on beyond it, and turn outward ---
  for (const e of ends) { if (e.steep < 0.55) continue; const o = outward(e.a, e.t), y = frame(e.t)[2], long = mix(0.035, 0.125, rnd() ** 1.6) * (0.7 + 0.6 * level(e.t)) * times('long', 0.5), at: number[] = []; for (let s = 0; s <= 6; s++) { const u = s / 6; at.push(...add(add(add(e.p, e.d, 0.55 * u * long), y, 0.35 * u * long), o, 0.62 * u * u * long), mix(Math.max(0.0085, e.r), 0.0016, u ** 0.9), Math.min(last - 0.9, e.t + 0.1 + 1.1 * u)); } strands.push({ at: Float32Array.from(at), clear: 0.75 }); tips.push(at[at.length - 5], at[at.length - 4], at[at.length - 3]); }
  // --- and where it began, a tuft of roots: they run down along it, spread a little, and some of them fork ---
  { const roots = 13, y = frame(from + 0.3)[2]; for (let j = 0; j < roots; j++) {
    const a = begin + 1 + j * GOLDEN, t0 = from + 0.05 + 3.0 * (j / roots) ** 1.4, p = lie(a, t0), o = unit(sub(p, axis(t0))), long = mix(0.12, 0.33, rnd()) * mix(1.15, 0.85, j / roots), spread = mix(0.05, 0.42, rnd()), q1 = TAU * rnd(), q2 = 2.4 + 2.2 * rnd(), thin = mix(0.0072, 0.0048, rnd()), way = unit(cross(y, o)), line = (u: number): V3 => add(add(add(p, y, -long * u * (1 - 0.22 * spread * u)), o, long * (0.10 * u + spread * u * u) - 0.004 * Math.min(1, 6 * u)), way, 0.055 * long * Math.sin(q1 + q2 * u) - 0.055 * long * Math.sin(q1)), fibre = (from_: number, u0: number, side_: number) => { const at: number[] = []; for (let s = 0; s <= 12; s++) { const u = u0 + (from_ - u0) * s / 12, v = (u - u0) * long; at.push(...add(add(line(u), way, side_ * v * (0.42 - 0.25 * u)), o, Math.abs(side_) * 0.12 * v), Math.max(0.0013, thin * (u0 ? 0.72 : 1) * (1 - ((u - u0) / (from_ - u0)) ** 1.5) * mix(1, 0.62, u) + 0.0011), t0 + 6 * u); } strands.push({ at: Float32Array.from(at), clear: 0.80 }); tips.push(at[at.length - 5], at[at.length - 4], at[at.length - 3]); };
    fibre(1, 0, 0); if (rnd() < 0.55) fibre(mix(0.75, 0.98, rnd()), mix(0.28, 0.55, rnd()), rnd() < 0.5 ? 1 : -1);
  } }
  // (and one in their midst, that its first knots are tied to: it comes to a point both ways)
  { const y = frame(from + 0.3)[2], x = frame(from + 0.3)[0], stem = 0.7 * wide(from), at: number[] = []; for (let s = -4; s <= 10; s++) { const u = Math.max(0, s / 10); at.push(...(s < 0 ? axis(from - 0.4 * s) : add(add(axis(from), y, -0.25 * u), x, 0.012 * Math.sin(5 * u))), s < 0 ? stem * (1 + 0.21 * s) : Math.max(0.0014, stem * (1 - u) ** 1.7), from + (s < 0 ? 0 : 5 * u)); } strands.push({ at: Float32Array.from(at), clear: 0.3, close: true }); }

  // --- its meshes: the ground between four knots ---
  type Gap = NonNullable<Raw['gaps']>[0]; const gaps: (Gap & { a: number; size: number; k: number })[] = []; for (let k = 0; k < n; k++) {
    const i = best[0][k], j = best[1][k]; if (i < 0 || j < 0) continue; const [p, q] = [FIB[i], FIB[j]], e = k + p + q; if (e >= n || ties[j][k + p] < 0.12 || ties[i][k + q] < 0.12) continue; const a = angle(k) + hand * (OFF[i] + OFF[j]) / 2, t = time(k + (p + q) / 2); if (T[e] > edge(angle(e)) || t < from + 1) continue;
    const u = sub(knots[e], knots[k]), v = sub(knots[k + p], knots[k + q]), l = Math.hypot(...u) / 2, b = Math.hypot(...v) / 2, bar = 0.009, s = (h: number) => Math.max(0.003, h * 0.707 - bar); gaps.push({ at: lie(a, t), n: outward(a, t), day: T[e] + 0.6, wide: Math.min(s(l), s(b)), a, size: l * b, k, rim: { way: unit(l >= b ? u : v), long: s(Math.max(l, b)), wide: s(Math.min(l, b)), half: 0.010 } });
  }

  // --- what lives in it: a sheaf that winds up through it, as thick as the air was moist; and from there it reaches out to the widest of its meshes, and swells through them ---
  const soft: Strands[] = [], fills = (t: number) => (0.32 + 0.20 * moist(t)) * (much('life') < 0 ? times('life', 0.8) : 1 + 0.42 * much('life')), body = (t: number) => Math.max(0.006, wide(t) * fills(t)), ends_ = [1.9, 3.3, 4.4, 2.7], ease = (t: number) => 0.25 + 0.75 * smooth(from + 1, from + 6, t);
  for (let j = 0; j < 4; j++) { const at: number[] = [], axes: number[] = []; const t1 = to - ends_[j]; for (let k = 0; k <= 72; k++) { const t = mix(from + 2, t1, k / 72), R = body(t) * ease(t), a = hand * 0.36 * t + TAU * j / 4 + 0.5 * Math.sin(0.4 * t + j), o = R * (0.62 + 0.10 * Math.sin(0.9 * t + 2 * j) + 0.42 * smooth(t1 - 4, t1, t)), [x, z] = frame(t), p = axis(t); at.push(...add(add(p, x, o * Math.cos(a)), z, o * Math.sin(a)), R * (0.40 + 0.07 * Math.sin(1.3 * t + 3 * j)) * mix(0.78, 1, smooth(t1, t1 - 3, t)), Math.max(0, t) + 1.2); axes.push(...p); } soft.push({ at: Float32Array.from(at), axis: Float32Array.from(axes) }); }
  const wanted = Math.round(mix(5, 24, days.reduce((s, d) => s + (d.moist ?? 0.5), 0) / last) * times('life', 0.7)), taken: V3[] = [], swells = new Set<number>(); for (const g of gaps.filter((g) => g.day > 3 && g.day < last - 4 && g.wide > 0.012).map((g) => ({ g, v: g.size * mix(0.75, 1.25, rnd()) })).sort((a, b) => b.v - a.v).map(({ g }) => g)) { if (taken.length >= wanted) break; if (taken.some((p) => dist(p, g.at) < 0.085)) continue; taken.push(g.at); swells.add(g.k); const t = time(g.k), p = axis(t), c = add(g.at, g.n, -0.028), at: number[] = []; for (let s = 0; s <= 7; s++) { const u = s / 7; at.push(...[0, 1, 2].map((q) => mix(p[q], c[q], u) + frame(t)[2][q] * -0.03 * Math.sin(Math.PI * u)), mix(0.42 * body(t), 0.92 * g.wide, smooth(0, 0.85, u)) * (1 - 0.25 * Math.sin(Math.PI * u)), g.day + 0.8 * u); } soft.push({ at: Float32Array.from(at) }); }

  const line: number[] = [], across: number[] = [], hull: number[] = []; for (let k = 0; k <= 120; k++) { const t = mix(from, to, k / 120), p = axis(t), r = wide(t); line.push(...p, r, r, Math.max(0, t)); across.push(...place(Math.PI, t), ...place(0, t)); if (k % 3 === 0) { hull.push(...p, 0.70 * r, Math.max(0, t)); for (let i = 0; i < 18; i++) { const a = TAU * i / 18; hull.push(...place(a, t), 0.04, Math.max(0, t)); } } }
  crests.forEach((_, j) => { for (let k = 4; k < 40; k++) { const t = mix(from, to, k / 40), h = tall(j, t); if (h > 0.02) hull.push(...lie(crest(j, t), t, h), 0.02, Math.max(0, t)); } });
  return { strands, hollows: [], panels: [], soft, line, across, thorns, hull, tips, fine: [0.0095, 0.0062], room: 0.020, melts: 0.011, gaps: gaps.map(({ a: _a, size: _s, k, rim, ...g }) => (swells.has(k) ? { ...g, rim } : g)) };
}
