// What is left of a second wall, inside the first.
//
// The skin of a body stands on a froth, and where the froth is cold silica settles on its next layer of bubbles as well.
// Most of that wall breaks when the bubbles do. What stays is plates with hollow sides, held to the outer net by struts,
// here and there still joined to one another, and elsewhere drawn out into thorns that point the way a join once went. It is
// laid down after the wall before it has set, from the struts outward, and once it is there it does not move.

import { chance, clamp, mix, smooth, wander, type Day } from './sim.ts';

export interface Inner {
  /** by junction of the net: whether there is a plate behind it, whether that hangs there on a strut of its own, the day it is there, and the one it grew out from */
  on: Uint8Array; strut: Uint8Array; day: Float32Array; of: Int32Array;
  /** where it is, the way out there, and how far the plate reaches into the pores between its arms */
  K: Float32Array; Kn: Float32Array; web: Float32Array; /** half as thick as it is */ thick: Float32Array;
  /** by thread: whether the plates at its two ends are joined (1), or a point goes that way from the second (2), from the first (3), from both (4), or nothing (0) */
  way: Uint8Array;
  /** by thread: half the width of a join at its middle. And by thread and end: how far a point goes, and how far it is bent in or out */
  waist: Float32Array; far: Float32Array; lift: Float32Array;
}

interface Outer { junctions: number; threads: number; ends: Int32Array; J: Float32Array; Jn: Float32Array; form: Float32Array; since: Float32Array; gone: Uint8Array; bore: Float32Array; shut: Uint8Array; fill: Float32Array; deep: Float32Array; loop: Int32Array[]; C: Float32Array; /** by junction: whether nothing is to stand behind it */ free?: Uint8Array }

/** `slim` says of each cell how near the middle of a point it is: where a body is as narrow as that there is no room for a second wall */
export function innerOf(net: Outer, slim: Float32Array, days: Day[], much = 1): Inner {
  const { junctions: nj, threads: nk, ends, J, Jn, form, bore, shut, fill, deep, loop } = net, rnd = chance(40961), lot = Float32Array.from({ length: Math.max(nj, nk) * 2 }, () => rnd());
  const room = new Float32Array(nj).fill(9), size = new Float32Array(nj), thick = new Float32Array(nj), had = new Uint8Array(nj), set = new Float32Array(nj), next = new Int32Array(nj * 3).fill(-1), by = new Int32Array(nj * 3).fill(-1), used = new Uint8Array(nj), bad = new Uint8Array(nj);
  loop.forEach((js, i) => { for (const j of js) { room[j] = Math.min(room[j], slim[i]); size[j] += bore[i]; had[j]++; if (shut[i] || fill[i] > 0.35) bad[j] = 1; } }); for (let j = 0; j < nj; j++) { size[j] /= had[j] || 1; if (net.free?.[j]) bad[j] = 1; }
  for (let e = 0; e < nk; e++) { const p = ends[e * 2], q = ends[e * 2 + 1]; by[p * 3 + used[p]] = e; next[p * 3 + used[p]++] = q; by[q * 3 + used[q]] = e; next[q * 3 + used[q]++] = p; set[p] = Math.max(set[p], form[e]); set[q] = Math.max(set[q], form[e]); thick[p] += deep[e] / 3; thick[q] += deep[e] / 3; }
  // where each plate would be: behind its junction, and off to a side, so that it shows through the pores and not behind the threads
  const K = new Float32Array(nj * 3), web = new Float32Array(nj), low = new Float32Array(nj), w3 = (x: number, y: number, z: number, k: number) => [0, 1, 2].map((c) => wander(x, y, z, k + c) - 0.5);
  for (let j = 0; j < nj; j++) {
    const o = j * 3, x = J[o], y = J[o + 1], z = J[o + 2], n = [Jn[o], Jn[o + 1], Jn[o + 2]], s = w3(x * 7, y * 7, z * 7, 141), u = s[0] * n[0] + s[1] * n[1] + s[2] * n[2], deep = (low[j] = mix(0.024, 0.058, wander(x * 6, y * 6, z * 6, 133)) * mix(0.8, 1.2, lot[j])), off = 2.6 * Math.min(size[j], 0.03);
    for (let c = 0; c < 3; c++) K[o + c] = J[o + c] - n[c] * deep + (s[c] - n[c] * u) * off;
    web[j] = size[j] * mix(0.13, 0.24, lot[nj + j]); thick[j] = clamp(0.8 * thick[j], 0.0030, 0.0046);
  }
  // how cold it was in the days after its wall had set says how much of the wall behind it there is
  const cold = (t: number) => { let s = 0, m = 0; for (let d = Math.floor(t); d < Math.min(days.length, t + 6); d++) { s += days[Math.max(0, d)].cold; m++; } return m ? s / m : 0; };
  const on = new Uint8Array(nj), strut = new Uint8Array(nj), way = new Uint8Array(nk), waist = new Float32Array(nk), far = new Float32Array(nk * 2), lift = new Float32Array(nk * 2);
  for (let j = 0; j < nj; j++) { const o = j * 3; on[j] = !bad[j] && had[j] === 3 && room[j] > 0.085 && wander(J[o] * 3.6, J[o + 1] * 3.6, J[o + 2] * 3.6, 131) + 0.24 * (lot[j] - 0.5) > mix(0.60, 0.33, clamp(cold(set[j]) * 1.6)) + 0.3 * (1 - much) ? 1 : 0; }
  // (where the outer wall is bent so sharply that a wall behind it would be crushed, there is none)
  for (let e = 0; e < nk; e++) { const p = ends[e * 2] * 3, q = ends[e * 2 + 1] * 3; let a = 0, b = 0, c = 0; for (let k = 0; k < 3; k++) { const u = J[q + k] - J[p + k], v = K[q + k] - K[p + k]; a += u * u; b += u * v; c += v * v; } if (b < 0.45 * a || c > 3.2 * a) { on[p / 3] = on[q / 3] = 0; } }
  for (let j = 0; j < nj; j++) if (on[j] && lot[j * 2] < 0.42) strut[j] = 1;
  for (let e = 0; e < nk; e++) {
    const p = ends[e * 2], q = ends[e * 2 + 1], l = lot[e], m = lot[nk + e]; far[e * 2] = mix(0.42, 0.80, lot[(e * 7919 + 1) % nk]); far[e * 2 + 1] = mix(0.42, 0.80, lot[(e * 104729 + 1) % nk]); lift[e * 2] = 0.022 * (lot[(e * 31 + 5) % nk] - 0.62); lift[e * 2 + 1] = 0.022 * (lot[(e * 37 + 11) % nk] - 0.62);
    if (on[p] && on[q]) way[e] = l < 0.60 ? 1 : m < 0.60 ? 4 : m < 0.75 ? 2 : m < 0.90 ? 3 : 0; else if (on[p]) way[e] = l < 0.80 ? 3 : 0; else if (on[q]) way[e] = l < 0.80 ? 2 : 0;
    if (way[e] === 4 && far[e * 2] + far[e * 2 + 1] > 0.86) { const s = 0.86 / (far[e * 2] + far[e * 2 + 1]); far[e * 2] *= s; far[e * 2 + 1] *= s; }
    waist[e] = mix(0.0022, 0.0062, lot[(e * 13 + 3) % nk] ** 2);
  }
  // It spreads from the struts, from one plate to the next. What no strut holds has fallen away
  const day = new Float32Array(nj).fill(1e9), of = new Int32Array(nj).fill(-1), all: number[] = []; for (let j = 0; j < nj; j++) if (strut[j]) { day[j] = set[j] + 2.5 + 3 * lot[nj + j]; all.push(j); } all.sort((a, b) => day[a] - day[b]);
  while (all.length) { const j = all.shift()!; for (let s = 0; s < 3; s++) { const q = next[j * 3 + s], e = by[j * 3 + s]; if (e < 0 || way[e] !== 1 || strut[q]) continue; const t = Math.max(day[j] + 0.9, set[q] + 2); if (t < day[q] - 1e-4 && (of[q] < 0 || day[q] > 9e8)) { day[q] = t; of[q] = j; let i = all.length; while (i > 0 && day[all[i - 1]] > t) i--; all.splice(i, 0, q); } } }
  for (let j = 0; j < nj; j++) if (on[j] && day[j] > 9e8) on[j] = 0; for (let e = 0; e < nk; e++) { const p = on[ends[e * 2]], q = on[ends[e * 2 + 1]], w = way[e]; way[e] = p && q ? w : p ? (w === 1 || w === 3 || w === 4 ? 3 : 0) : q ? (w === 1 || w === 2 || w === 4 ? 2 : 0) : 0; }
  return { on, strut, day, of, K, Kn: Jn.slice(), web, thick, way, waist, far, lift };
}

/** the same as it stands on a day: only what has begun by then */
export function innerOn(i: Inner, ends: Int32Array, t: number): Inner {
  const on = i.on.map((v, j) => (v && i.day[j] - 1 < t ? 1 : 0)), way = i.way.map((w, e) => { const p = on[ends[e * 2]], q = on[ends[e * 2 + 1]]; return !w ? 0 : p && q ? (w === 1 && Math.max(i.day[ends[e * 2]], i.day[ends[e * 2 + 1]]) > t && i.of[ends[e * 2]] !== ends[e * 2 + 1] && i.of[ends[e * 2 + 1]] !== ends[e * 2] ? 0 : w) : p ? (w === 1 || w === 3 || w === 4 ? 3 : 0) : q ? (w === 1 || w === 2 || w === 4 ? 2 : 0) : 0; });
  return { ...i, on, way, strut: i.strut.map((v, j) => (v && on[j] ? 1 : 0)) };
}

/** where each plate has got to on a day, and how large it is by then: those on struts come down from the outer wall, and the others out of the plate beside them */
export function innerAt(i: Inner, t: number, from: (j: number) => [number, number, number], P: Float32Array, full: Float32Array) {
  const { on, strut, day, of, K } = i; for (let j = 0; j < on.length; j++) { if (!on[j]) continue; const l = smooth(day[j] - 1, day[j], t), o = j * 3, q = of[j] * 3, a = l >= 1 ? null : strut[j] ? from(j) : [K[q], K[q + 1], K[q + 2]]; for (let c = 0; c < 3; c++) P[o + c] = a ? mix(a[c], K[o + c], l) : K[o + c]; full[j] = smooth(day[j] - 0.5, day[j] + 2.2, t); }
}
