// What is alive in a grown body and comes out of it.
//
// Its mass presses on its wall. Through the wide openings, and through a good many of its plain pores where it lies close under
// them, it comes out as sacs: a skin that is held all round by the rim it comes through and is blown up behind that, as a bubble is on
// the end of a pipe. So a little pressure gives a low dome, more of it half a ball, and more still a ball on a neck. No sac passes
// through bone: how wide its neck is, each way round, is measured from the threads about it, and how far it may be blown from what stands near.
//
// Threads come out too, through pores of their own: a few here and a few there, the more of them the more water there was. Each grows
// from a stalk of the body's flesh, is as fine as a hair, and feels about in the water.
//
// Here is only what stays as it is of them: where each comes out and on which day, how that place lay on every day before, and the
// corners it is drawn with. How they are at any moment is said in soft.ts, and what shape that gives them on the card (sacs.ts, threads.ts).

import type { Stand } from './life.ts';
import type { Net } from './net.ts';
import { clamp, mix, ownWander, smooth, wander as same, type Grown } from './sim.ts';
import type { Webs } from './webs.ts';

/** Sacs. By sac: how wide its neck is, how far it can be blown (as the angle its skin has at the rim: a half ball is half of pi), how deep its foot goes, the day it comes, a number by chance, and, if it is one of the large ones, how far it can be blown at the very most (as such an angle too), for whoever wants more of it */
export interface Sacs {
  many: number; /** so many of them are there if nobody asks for more */ shown: number; own: Float32Array;
  /** twice a day, by sac: where the middle of its rim lay, which way out is there, which way is round to the side, and how wide the rim was against its last day */ each: number; stands: Float32Array;
  /** by corner: how far up it is (from -1 at its foot, by 0 at the rim, to 1 at its tip), how far round, how wide the rim is that way, and which sac that is */ at: Float32Array; index: Uint32Array;
  /** by sac, where a floor lies over it at first (foamed.ts): from which day until which it comes up from under that, and from which until which that opens. As long as it is under it it is pressed flat, and is seen through it */ under?: Float32Array;
}
/** Threads, the first of them those that are there if nobody asks for more (`shown`). By thread: how wide its pore is, how deep its foot goes, how thick it is, how long it can be, the day it comes, and a number by chance; twice a day how its pore lay, as with the sacs; and by corner how far along it is (from -1 at its foot, by 0 at its pore, to 1 at its end), how far round, and which thread that is */
export interface Threads { many: number; shown: number; own: Float32Array; each: number; stands: Float32Array; at: Float32Array; index: Uint32Array }
export interface Out { sacs: Sacs; threads: Threads; /** the way its mass took as it grew, place by place: x, y, z, and the day it was there. What hangs outside of it goes round that, and not through */ path: Float32Array;
  /** its openings, for what leaves by them (drift.ts): x, y, z, the way out, the day each is there from, and how likely something leaves by it */ vents: Float32Array; /** and its sheets, if it is of a kind that has some (webs.ts) */ webs?: Webs }
/** how many numbers are said of a sac or a thread, and of how it stands */
export const OWN = 6, STANDS = 10;
/** how far a sac bulges as long as a floor lies over it (the angle that its skin has at the rim) */
export const PRESSED = 1.30;
/** A place where something living comes out: a pore, or several that have run together; on which day; and what comes there */
export interface Hole { cells: number[]; day: number; as: 'large' | 'small' | 'thread' }
/** what is left free between a sac and a thread; the most a sac may be blown to, across; and the days it takes to come */
const CLEAR = 0.0035, WIDEST = 0.155;

const mean = (g: Grown, k: 'wet' | 'flow' | 'warm') => g.days.reduce((a, d) => a + d[k], 0) / g.days.length;
/** how hard what lives in it presses on its wall, and how much it feels about: the first by what is wet and warm at its place, the other by its water */
const pressOf = (g: Grown) => clamp(0.3 + 0.8 * mean(g, 'wet') + 0.7 * mean(g, 'warm') + 0.25 * mean(g, 'flow')), feelsOf = (g: Grown) => clamp(0.1 + 0.9 * mean(g, 'flow') + 0.3 * mean(g, 'wet'));
/** a number by chance that belongs to a pore */
const lotOf = (net: Net) => (i: number, k: number) => same(net.cells[i] * 7.13 + 0.5, k * 3.7 + 0.5, 0.5, 401);

/** where things come out of a body: known as soon as its net is, so that the film in such a pore can burst in time */
export function holesOf(g: Grown, net: Net): Hole[] {
  const wander = ownWander(g.build?.lot);
  const { cells, walls, shut, bore, gates, since, firm, gone } = net, nc = cells.length, days = g.days, last = days.length, press = pressOf(g), C = net.C, S = g.mass.path, lot = lotOf(net);
  const slim = (x: number, y: number, z: number) => { let d = 9; for (const s of g.strands) for (let k = 28; k < s.path.length; k += 4) d = Math.min(d, Math.hypot(x - s.path[k], y - s.path[k + 1], z - s.path[k + 2])); return d; };

  // --- the sacs: through all the wide openings, and through a good many of the plain pores that lie over the mass, most of them near the wide ones ---
  const taken = new Uint8Array(nc), holes: Hole[] = gates.map((o) => { for (const i of o.cells) taken[i] = 1; return { cells: o.cells, day: o.day, as: 'large' }; }), mids = gates.map((o) => { const c = [0, 0, 0]; for (const i of o.cells) for (let k = 0; k < 3; k++) c[k] += C[i * 3 + k] / o.cells.length; return [...c, o.wide]; });
  const likes: [number, number][] = [], could: { i: number; v: number; up: number }[] = [], upOf = (i: number) => Math.max(...Array.from(walls[i], (w) => since[w < 0 ? -w - 1 : w]));
  for (let i = 0; i < nc; i++) {
    if (taken[i] || shut[i] || bore[i] < 0.012 || net.fill[i] > 0.3 || walls[i].some((w) => gone[w < 0 ? -w - 1 : w])) continue; const x = C[i * 3], y = C[i * 3 + 1], z = C[i * 3 + 2]; let under = 9; for (let k = 0; k < S.length; k += 4) under = Math.min(under, Math.hypot(x - S[k], y - S[k + 1], z - S[k + 2]) - S[k + 3]); if (under > 0.17) continue;
    let near = 9; for (const m of mids) near = Math.min(near, Math.hypot(x - m[0], y - m[1], z - m[2]) - m[3]); if (bore[i] > 0.0125 && under < 0.13 && near > 0.04) could.push({ i, v: 0.8 * wander(x * 2.1, y * 2.1, z * 2.1, 419) + 0.5 * lot(i, 3) - 2.2 * Math.max(0, under), up: upOf(i) }); const v = 0.9 * wander(x * 4.6, y * 4.6, z * 4.6, 409) + 0.5 * lot(i, 0) + 0.45 * smooth(0.14, 0.02, near) + 9 * Math.min(0.03, bore[i]); if (v > 1.05) likes.push([i, v]);
  }
  /** whether the way out of a pore is free: no point of the body stands before it */
  const ahead = (i: number) => { const x = C[i * 3], y = C[i * 3 + 1], z = C[i * 3 + 2]; let best = 0, d = 9; for (let k = 0; k < S.length; k += 4) { const e = Math.hypot(x - S[k], y - S[k + 1], z - S[k + 2]); if (e < d) { d = e; best = k; } } const n = [(x - S[best]) / d, (y - S[best + 1]) / d, (z - S[best + 2]) / d]; return g.strands.every((s) => { for (let k = 8; k < s.path.length; k += 4) { const a = s.path[k] - x, b = s.path[k + 1] - y, c = s.path[k + 2] - z, u = a * n[0] + b * n[1] + c * n[2]; if (u > 0.02 && u < 0.6 && Math.sqrt(Math.max(0, a * a + b * b + c * c - u * u)) < 0.05 + 0.22 * u + s.path[k + 3]) return false; } return true; }); };
  // --- the threads: a few here and a few there. The places are as far from one another as they can be, and at each some stand together ---
  const threads: Hole[] = [], want = Math.round(MORE * threadsOf(g)), far = (a: number, b: number) => Math.hypot(C[a * 3] - C[b * 3], C[a * 3 + 1] - C[b * 3 + 1], C[a * 3 + 2] - C[b * 3 + 2]), free = could.filter((o) => slim(C[o.i * 3], C[o.i * 3 + 1], C[o.i * 3 + 2]) > 0.06 && o.up < last - 9 && ahead(o.i)).sort((a, b) => b.v - a.v), tufts: { i: number; own: number[] }[] = [];
  if (free.length) {
    tufts.push({ i: free[0].i, own: [] }); const to = free.map((o) => far(o.i, free[0].i)); while (tufts.length < Math.ceil(want / 3.4)) { let best = -1, most = 0; free.forEach((o, k) => { const s = Math.min(0.9, to[k]) * (0.55 + 0.6 * o.v); if (s > most) { most = s; best = k; } }); if (best < 0 || to[best] < 0.16) break; tufts.push({ i: free[best].i, own: [] }); free.forEach((o, k) => { to[k] = Math.min(to[k], far(o.i, free[best].i)); }); }
    for (const t of tufts) for (const o of free.filter((o) => far(o.i, t.i) < 0.15).sort((a, b) => far(a.i, t.i) - 0.05 * lot(a.i, 4) - far(b.i, t.i) + 0.05 * lot(b.i, 4))) if (t.own.length < 5 && t.own.every((q) => far(q, o.i) > 0.034)) t.own.push(o.i);
    // (one from each of them, and then a second from each: so there can be fewer, or more, without any place being left empty)
    for (let k = 0; k < 5; k++) for (const t of tufts) if (k < t.own.length && threads.length < want) { const i = t.own[k], up = upOf(i), from = Math.ceil(up + 3), to = Math.min(last - 5, from + 7); let day = from, most = -1; for (let q = from; q <= to; q++) { const d = days[Math.min(last - 1, Math.floor(q))], v = d.flow + 0.8 * d.wet + 0.25 * lot(i, 5 + q); if (v > most) { most = v; day = q; } } taken[i] = 1; threads.push({ cells: [i], day, as: 'thread' }); }
  }
  for (const [i] of likes.filter(([i]) => !taken[i]).sort((a, b) => b[1] - a[1]).slice(0, Math.round(MANY * (16 + 62 * press)))) { const up = upOf(i); holes.push({ cells: [i], day: Math.max(up + 2.5, Math.min(firm[i] - 1, up + 7)), as: 'small' }); }
  return [...holes, ...threads];
}
/** the corners that sacs are drawn with: for each whether it is a large one, and how wide its rim is each way round (a bubble of foam is known in fewer places than a large sac, and is drawn with fewer: the smaller it is, the fewer) */
export function sackSkin(all: { large: boolean; rim: Float32Array }[]): Pick<Sacs, 'at' | 'index'> {
  const at: number[] = [], index: number[] = []; all.forEach((o, w) => {
    const round = o.large ? Math.min(48, o.rim.length) : 16, [foot, up] = !o.large ? [3, 9] : round < 14 ? [2, 7] : round < 18 ? [2, 8] : round < 22 ? [3, 10] : round < 48 ? [3, 13] : [7, 25], b = at.length / 4, rows = foot + up; for (let y = 0; y <= rows; y++) { const u = y < foot ? y / foot - 1 : (y - foot) / up; for (let k = 0; k < round; k++) at.push(Math.min(0.9985, u), k / round * 2 * Math.PI, o.rim[k], w); }
    for (let y = 0; y < rows; y++) for (let k = 0; k < round; k++) { const p = b + y * round + k, q = b + y * round + (k + 1) % round; index.push(p, q, q + round, p, q + round, p + round); }
  });
  return { at: Float32Array.from(at), index: Uint32Array.from(index) };
}
/** and those that threads are: the round skin that is laid about each, closer at its stalk than along the rest */
export function threadSkin(many: number): Pick<Threads, 'at' | 'index'> {
  const RINGS = [-1, -0.7, -0.42, -0.2, -0.06, 0, 0.003, 0.0065, 0.0105, 0.015, 0.0205, 0.027, 0.0345, 0.043], ROUND = 8; for (let k = 1; k <= 104; k++) RINGS.push(0.043 + 0.957 * k / 104);
  const at2: number[] = [], index2: number[] = []; for (let w = 0; w < many; w++) { const b = at2.length / 4; for (const s of RINGS) for (let k = 0; k < ROUND; k++) at2.push(s, k / ROUND * 2 * Math.PI, w, 0); for (let y = 0; y < RINGS.length - 1; y++) for (let k = 0; k < ROUND; k++) { const p = b + y * ROUND + k, q = b + y * ROUND + (k + 1) % ROUND; index2.push(p, q, q + ROUND, p, q + ROUND, p + ROUND); } }
  return { at: Float32Array.from(at2), index: Uint32Array.from(index2) };
}
/** how many threads a body has, and how many more there are for whoever wants more */
const threadsOf = (g: Grown) => 3 + 13 * feelsOf(g), MORE = 1.6, MANY = 2.1;

export function outOf(g: Grown, net: Net, pose: (t: number) => Stand, flesh: Float32Array, places: Hole[]): Out {
  const { walls } = net, last = g.days.length, press = pressOf(g), lot = lotOf(net), holes = places.filter((o) => o.as !== 'thread').map((o) => ({ ...o, large: o.as === 'large' }));
  const slim = (x: number, y: number, z: number) => { let d = 9; for (const s of g.strands) for (let k = 28; k < s.path.length; k += 4) d = Math.min(d, Math.hypot(x - s.path[k], y - s.path[k + 1], z - s.path[k + 2])); return d; };

  // --- each of them as it lies on the last day ---
  const end = pose(last), J = end.J.slice(), Jn = end.Jn.slice(), M = end.M.slice(), wide = end.wide.slice(), inside = (o: Hole) => new Set(o.cells), rimOf = (o: Hole) => { const own = inside(o), all: number[] = []; for (const i of o.cells) for (const w of walls[i]) { const e = w < 0 ? -w - 1 : w; if (!(own.has(net.between[e * 2]) && own.has(net.between[e * 2 + 1]))) all.push(e); } return all; };
  /** the middle of a rim, the way out, and a way to the side: from the junctions round it */
  const lies = (js: number[], first: number, J: Float32Array, Jn: Float32Array) => {
    const c = [0, 0, 0], n = [0, 0, 0]; for (const j of js) for (let k = 0; k < 3; k++) { c[k] += J[j * 3 + k] / js.length; n[k] += Jn[j * 3 + k]; } const l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) n[k] /= l; const t = [0, 1, 2].map((k) => J[first * 3 + k] - c[k]), u = t[0] * n[0] + t[1] * n[1] + t[2] * n[2]; for (let k = 0; k < 3; k++) t[k] -= u * n[k]; const m = Math.hypot(...t) || 1; let r = 0; for (const j of js) r += Math.hypot(J[j * 3] - c[0], J[j * 3 + 1] - c[1], J[j * 3 + 2] - c[2]) / js.length; return { c, n, t: t.map((v) => v / m), r };
  };
  /** how a rim lies, and how much room there is in it each way round, in so many steps */
  const roomIn = (o: Hole, round: number, large: boolean, slit = false) => {
    const rim = rimOf(o), js = [...new Set(rim.flatMap((e) => [net.ends[e * 2], net.ends[e * 2 + 1]]))], { c, n, t, r } = lies(js, js[0], J, Jn), s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], flat = (P: Float32Array, q: number) => { const x = P[q * 3] - c[0], y = P[q * 3 + 1] - c[1], z = P[q * 3 + 2] - c[2]; return [x * t[0] + y * t[1] + z * t[2], x * s[0] + y * s[1] + z * s[2]]; };
    const line: number[][] = []; for (const e of rim) { const m = flat(M, e), a = flat(J, net.ends[e * 2]), b = flat(J, net.ends[e * 2 + 1]), w = wide[e] + CLEAR; line.push([...a, ...m, w], [...m, ...b, w]); }
    const free = (x: number, y: number) => { let d = 9; for (const [ax, ay, bx, by, w] of line) { const ex = bx - ax, ey = by - ay, f = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)); d = Math.min(d, Math.hypot(x - ax - ex * f, y - ay - ey * f) - w); } return d; };
    // (from its middle outward, each way as far as there is room)
    const ways = new Float32Array(round); let sum = 0; for (let k = 0; k < round; k++) { const a = k / round * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a); let q = 0; for (let turn = 0; turn < 40; turn++) { const d = free(x * q, y * q); if (d < 2e-4) break; q += d; if (q > 0.3) break; } ways[k] = q; } if (Math.min(...ways) < (slit ? 0.0062 : 0.35 * r) || Math.max(...ways) > 0.29) return null;
    // (a rim has corners, and what is blown through it has none)
    for (let pass = 0; pass < (large ? 5 : 2); pass++) { const was = ways.slice(); for (let k = 0; k < round; k++) ways[k] = Math.min(was[k], (was[(k + 1) % round] + was[(k + round - 1) % round]) / 2 + 0.15 * Math.max(0, was[k] - (was[(k + 1) % round] + was[(k + round - 1) % round]) / 2)); } for (const v of ways) sum += v / round; return !slit && sum < 0.0085 ? null : { js, c, n, t, r, ways, sum, deep: deepAt(c, n, sum) };
  };
  // (how far under it the mass lies: a sac is a part of that, and nothing of it hangs in the air)
  function deepAt(c: number[], n: number[], sum: number) { let deep = 9; for (let q = 0; q < flesh.length; q += 3) { const x = flesh[q] - c[0], y = flesh[q + 1] - c[1], z = flesh[q + 2] - c[2], h = x * n[0] + y * n[1] + z * n[2]; if (h > 0.05 || h < -0.14) continue; if (x * x + y * y + z * z - h * h < sum * sum * 0.5) deep = Math.min(deep, -h); } return deep; }
  const all: { js: number[]; own: number[]; rim: Float32Array; large: boolean; r: number; c: number[]; n: number[]; R: number; /** and at the very most */ R2: number }[] = [];
  for (const o of holes) {
    const room = roomIn(o, o.large ? 48 : 16, o.large); if (!room) continue; const { js, c, n, sum, deep, ways } = room; if (deep > (o.large ? 0.12 : 0.062)) continue;
    // How far it can be blown: until it would come against bone that is not its own rim
    const i0 = o.cells[0], chance = lot(i0, 1), most = o.large ? mix(1.05, 2.15, smooth(0.2, 0.8, lot(i0, 2))) * mix(0.72, 1.06, press) : mix(1.0, 1.55, smooth(0.25, 0.8, lot(i0, 2))) * mix(0.8, 1.05, press); let k = Math.min(Math.max(1, most), WIDEST / sum);
    const own = new Set(js), meets = (k: number, most = false) => { const R = sum * k, h = R * Math.sqrt(Math.max(0, 1 - 1 / (k * k))), x = c[0] + n[0] * h, y = c[1] + n[1] * h, z = c[2] + n[2] * h, q = (R + 0.012) ** 2; for (let j = 0; j < J.length; j += 3) if ((J[j] - x) ** 2 + (J[j + 1] - y) ** 2 + (J[j + 2] - z) ** 2 < q && !own.has(j / 3)) { const a = J[j] - c[0], b = J[j + 1] - c[1], d = J[j + 2] - c[2], up = a * n[0] + b * n[1] + d * n[2]; if (up > 0.35 * Math.hypot(a, b, d) || up > 0.4 * R) return true; } return all.some((v) => { const Q = most ? v.R2 : v.R, H = Math.sqrt(Math.max(0, Q * Q - v.r * v.r)); return Math.hypot(v.c[0] + v.n[0] * H - x, v.c[1] + v.n[1] * H - y, v.c[2] + v.n[2] * H - z) < Q + R + 0.004; }); };
    while (k > 1.02 && meets(k)) k -= 0.06; let angle = k > 1.02 ? Math.PI - Math.asin(Math.min(1, 1 / k)) : Math.PI / 2 * mix(0.75, 1, press); if (k <= 1.02) while (angle > 0.5 && meets2(angle)) angle -= 0.1;
    function meets2(a: number) { const R = sum / Math.sin(a), h = -R * Math.cos(a); return all.some((v) => { const H = Math.sqrt(Math.max(0, v.R * v.R - v.r * v.r)); return Math.hypot(v.c[0] + v.n[0] * H - c[0] - n[0] * h, v.c[1] + v.n[1] * H - c[1] - n[1] * h, v.c[2] + v.n[2] * H - c[2] - n[2] * h) < v.R + R + 0.003; }); }
    if (slim(c[0], c[1], c[2]) < 0.045) continue; const ballOf = (a: number) => (a > Math.PI / 2 ? sum / Math.sin(a) : sum); let angle2 = angle; if (o.large) { let k2 = Math.min(Math.max(k, 1) * 1.55, 1.35 * WIDEST / sum); while (k2 > Math.max(k, 1) && meets(k2, true)) k2 -= 0.05; if (k2 > Math.max(k, 1.001)) angle2 = Math.max(angle, Math.PI - Math.asin(1 / k2)); }
    all.push({ js, own: [sum, angle, Math.max(0.012, deep + 0.012 + (o.large ? 0.018 : 0)), o.day, chance, o.large ? angle2 : 0], rim: ways, large: o.large, r: sum, c, n, R: ballOf(angle), R2: ballOf(angle2) });
  }

  // --- the corners they are drawn with, and how they lay on every day ---
  const { at, index } = sackSkin(all);
  // --- the threads: how wide each is where it leaves, how long, and the round skin that is laid about it, closer at its stalk than along the rest ---
  const fine: { js: number[]; own: number[] }[] = [];
  for (const o of places) { if (o.as !== 'thread') continue; const room = roomIn(o, 16, false, true); if (!room || room.deep > 0.12) continue; const i = o.cells[0], least = Math.min(...room.ways); fine.push({ js: room.js, own: [least, Math.max(0.02, room.deep + 0.02), Math.min(0.80 * least, mix(0.0085, 0.0125, lot(i, 6))), mix(0.95, 2.35, lot(i, 7) ** 1.3) * mix(0.8, 1.15, feelsOf(g)), o.day, lot(i, 8)] }); }
  const { at: at2, index: index2 } = threadSkin(fine.length);

  // --- and how the rim of each lay on every day ---
  const each = 2, moments = last * each + 1, laid = [all, fine].map((of) => ({ of, full: of.map((o) => lies(o.js, o.js[0], J, Jn).r), stands: new Float32Array(moments * of.length * STANDS) }));
  for (let m = 0; m < moments; m++) { const p = pose(m / each); for (const { of, full, stands } of laid) of.forEach((o, w) => { const { c, n, t, r } = lies(o.js, o.js[0], p.J, p.Jn); stands.set([...c, ...n, ...t, Math.min(1.05, r / full[w])], (m * of.length + w) * STANDS); }); }
  const own = (of: { own: number[] }[]) => Float32Array.from(of.flatMap((o) => o.own));
  // (a wide opening has several places, all over it; and all of them count for no more than two pores do)
  const vents = places.flatMap((o) => { const large = o.as === 'large', every = large ? Math.max(1, Math.floor(o.cells.length / 7)) : 1, some = o.cells.filter((_, k) => k % every === 0); return some.flatMap((i) => [...net.C.subarray(i * 3, i * 3 + 3), ...net.Cn.subarray(i * 3, i * 3 + 3), Math.max(o.day, ...Array.from(walls[i], (w) => net.since[w < 0 ? -w - 1 : w]).filter((v) => v < 900)), large ? 2 / some.length : o.as === 'thread' ? 1 : 0.25]); });
  return { sacs: { many: all.length, shown: Math.min(all.length, Math.round(all.filter((o) => o.large).length + all.filter((o) => !o.large).length / MANY)), own: own(all), each, stands: laid[0].stands, at, index }, threads: { many: fine.length, shown: Math.min(fine.length, Math.round(threadsOf(g))), own: own(fine), each, stands: laid[1].stands, at: at2, index: index2 }, path: Float32Array.from(g.mass.laid.flatMap((day, k) => [g.mass.path[k * 4], g.mass.path[k * 4 + 1], g.mass.path[k * 4 + 2], day])), vents: Float32Array.from(vents) };
}
