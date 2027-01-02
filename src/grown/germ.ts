// What a body begins as: a small ball of what lives in it, and nothing else.
//
// It is hardly larger than a speck at first, and it swells. Then the first threads of its bone come up at its skin. For as long as nothing of them has set
// all of it is soft, and goes on swelling, the threads with the rest (`swelling`): so it opens, and the ball goes over into what lives between them. By the time
// that has a shape of its own nothing is left of it. (Whatever grows out of it does so as out of a drop: the skin of both is one: `melt`.) (Where a wall is a closed bud from the first, that swells up in the same way, and what is in it fills it.)
//
// Its days are those of the body's own (speed.ts): it is there for a little more than one of them before there is any bone.

import { AMPLE } from './raw.ts';
import type { V3 } from './sheets.ts';
import { chance, clamp, mix, smooth } from './sim.ts';

/** For how many of its own days it is alone; how large it is when it begins, and when the first of its bone comes: from its middle to its skin */
export const ALONE = 1.1;
const SPECK = 0.022, BALL = 0.052;
/** In how many days it comes to that size; how long after the first of what lives there has come it begins to go over into that, but not before so many days, and in how many it has; and in a bud from when until when */
const COMES = 1.3, GOES = 0.3, SOONEST = 2, IN = 2.1, GOES_IN = [2.3, 4.6], /** (or later, where what comes after it is slow to fill the bud: else there would be a small dot in a large clear drop, and that is an eye) */ STAYS = [3.3, 5.4];
/** how uneven it is at first, and as it goes; and by what part of its size it may swell and draw in: it is alive, and no pearl */
const UNEVEN = [0.13, 0.42], BREATHES = 0.16;
/** in how many days what is young has swollen to what it is once it sets; by how much the ball fills a bud, or goes over the first threads that it holds, and how flat it may be there; and when the clear skin of the bud comes over it, and when before that it has lifted off from it: from when until when */
const SWELLS = 3.6, FILLS = 0.96, HOLDS = 1.02, FLAT = 0.62, SKINS = [1.9, 3.6], LIFTS = [1.8, 3.0];
/** over how much of its size its skin goes over into that of what comes out of it; and how far below its own skin it is where that lies deep in it */
/** Where the wall of a body is a tube, the ball goes ahead of the mouth of that and leaves the tube behind it. It goes into it little by little, from so many days after the first of it until so many, and then fills it behind its mouth: up to so many days behind the edge, for so many days back from there, and by so much of its width. And there it goes later. (It is no larger before that than so much of what another is) */
const DRAWN = [0.2, 4.6], SMALL = 0.76, BEHIND = 0.12, LONG = 3, FULL = 0.76, GOES_LATE = [5.4, 9], GOES_SOON = [2.2, 5.0];
const MELTS = 0.34, UNDER = 0.035, /** (and in a bud: how much of the room there it takes, and how softly it keeps to that) */ FITS = 0.94, SOFT = 0.14;
/** how much of the skin of a bud is still missing, so many days after its first; and how large that is by then, against what it will be: it lies in the ball at first, and lifts off from that */
export const bare = (day: number, first: number): number => 1 - smooth(SKINS[0], SKINS[1], day - first + ALONE);
/** and a wall that stands from the first, as one of ice does, comes over the ball as clear glass, and is as white as it will be after that */
export const frosts = (day: number, first: number): number => 1 - smooth(FROSTS[0], FROSTS[1], day - first);
const FROSTS = [1.9, 4.2];
export const lifts = (day: number, first: number): number => mix(0.78, 1, smooth(LIFTS[0], LIFTS[1], day - first + ALONE));

export interface Germ {
  corners: number; index: Uint32Array;
  /** from which of its days on it is there, and how far round its middle: for whoever has to know where it is */ day: number; wide: number;
  /** how it lies on one of its days: x, y, z of every corner, and four numbers more that say what it looks like there. Gives nothing back once it is gone */ lay(day: number, pos: Float32Array, kind: Float32Array, from: number): boolean;
  /** What lives in the body comes out of it as out of a drop: so many corners of that are moved out to its skin where they lie in it, and a little beyond where they are to leave it; and there they look as it does */ melt(day: number, pos: Float32Array, kind: Float32Array, many: number): void;
}

/** (what is knit between two others begins as none) */
export const NO_DROP: Germ = { corners: 0, index: new Uint32Array(0), day: 0, wide: 0, lay: () => true, melt: () => {} };

/** a round net of triangles, no two of its corners much further apart than any others: which way each of them lies */
function netOf(times: number): { way: number[][]; faces: number[][] } {
  const g = (1 + Math.sqrt(5)) / 2, unit = (p: number[]) => { const l = Math.hypot(p[0], p[1], p[2]); return p.map((v) => v / l); }, way = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit);
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < times; k++) { const had = new Map<string, number>(), amid = (a: number, b: number) => { const key = a < b ? `${a} ${b}` : `${b} ${a}`; let v = had.get(key); if (v === undefined) { v = way.push(unit(way[a].map((x, c) => x + way[b][c]))) - 1; had.set(key, v); } return v; }; faces = faces.flatMap(([a, b, c]) => { const x = amid(a, b), y = amid(b, c), z = amid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  return { way, faces };
}

/** Three ways at right angles to one another along which some places lie the furthest apart, and the least far; and how far they lie from the middle along each */
function axesOf(places: V3[], mid: V3): { way: V3[]; far: number[] } {
  const way: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => places.reduce((s, p) => s + (p[i] - mid[i]) * (p[j] - mid[j]), 0)));
  // (Jacobi's way: it is turned about one of the three after another, until none has to do with any other)
  for (let k = 0; k < 30; k++) {
    const [i, j] = [[0, 1], [0, 2], [1, 2]].reduce((a, b) => (Math.abs(m[b[0]][b[1]]) > Math.abs(m[a[0]][a[1]]) ? b : a)); if (Math.abs(m[i][j]) < 1e-12) break; const t = 0.5 * Math.atan2(2 * m[i][j], m[i][i] - m[j][j]), c = Math.cos(t), s = Math.sin(t);
    for (let n = 0; n < 3; n++) { const p = m[n][i], q = m[n][j]; m[n][i] = c * p + s * q; m[n][j] = c * q - s * p; } for (let n = 0; n < 3; n++) { const p = m[i][n], q = m[j][n]; m[i][n] = c * p + s * q; m[j][n] = c * q - s * p; } const p = way[i], q = way[j]; way[i] = p.map((v, n) => c * v + s * q[n]) as V3; way[j] = q.map((v, n) => c * v - s * p[n]) as V3;
  }
  return { way, far: way.map((e) => places.reduce((r, p) => Math.max(r, Math.abs((p[0] - mid[0]) * e[0] + (p[1] - mid[1]) * e[1] + (p[2] - mid[2]) * e[2])), 0)) };
}

/** What lives in a bud lies in the ball too at first, and comes to its size as that goes: how large it is by then, against what it will be */
export const inBud = (day: number, first: number): number => mix(0.6, 1, smooth(GOES_IN[0] - 0.2, GOES_IN[1] - 0.5, day - first + ALONE));
/** and by how much of the way the ball has gone by then from the midst of the bud to that of what lives in it */
export const goesTo = (day: number, first: number, later = false): number => { const [a, b] = later ? STAYS : GOES_IN; return smooth(a, b - 0.6, day - first + ALONE); };

/** How far it is from a place to the skin of a bud, on every side: it is as far as to the nearest that lies there, or close beside that. (`all`: x, y, z of whatever the bud is made of, one after another) */
export function roomOf(all: ArrayLike<number>, at: V3): (x: number, y: number, z: number) => number {
  const NY = 16, NX = 32, least = new Float64Array(NY * NX).fill(Infinity), of = (y: number, a: number) => clamp(y, 0, NY - 1) * NX + ((a % NX) + NX) % NX; for (let o = 0; o + 2 < all.length; o += 3) { const x = all[o] - at[0], y = all[o + 1] - at[1], z = all[o + 2] - at[2], d = Math.hypot(x, y, z); if (d < 1e-6) continue; const k = of(Math.min(NY - 1, Math.floor((y / d + 1) / 2 * NY)), Math.floor((Math.atan2(z, x) / 2 / Math.PI + 0.5) * NX)); if (d < least[k]) least[k] = d; }
  const over = (l: Float64Array, make: (near: number[]) => number) => l.map((_, k) => { const y = Math.floor(k / NX), a = k % NX, near: number[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) near.push(l[of(y + i, a + j)]); return make(near); });
  let l = over(least, (n) => Math.min(...n)); for (let k = 0; k < 6 && l.includes(Infinity); k++) l = over(l, (n) => (n[4] < Infinity ? n[4] : Math.min(...n))); l = over(l, (n) => n.reduce((s, v) => s + v, 0) / 9);
  // (at its poles all sides are one)
  for (const [y, by] of [[0, 1], [NY - 1, 1], [1, 0.5], [NY - 2, 0.5]]) { const row = l.subarray(y * NX, y * NX + NX), mean = row.reduce((s, v) => s + v, 0) / NX; for (let a = 0; a < NX; a++) row[a] = mix(row[a], mean, by); }
  // (and in between it goes on without any corner)
  const part = (u: number) => { const v = 1 - u; return [v * v * v / 6, (3 * u * u * u - 6 * u * u + 4) / 6, (3 * v * v * v - 6 * v * v + 4) / 6, u * u * u / 6]; };
  return (x, y, z) => { const p = (y + 1) / 2 * NY - 0.5, q = (Math.atan2(z, x) / 2 / Math.PI + 0.5) * NX - 0.5, i = Math.floor(p), j = Math.floor(q), a = part(p - i), b = part(q - j); let s = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) s += a[m] * b[n] * l[of(i + m - 1, j + n - 1)]; return s; };
}

/** `first`: the day on which the first of its bone is laid, and `lives`: of what lives in it; `at`: its middle on a day, and by how large it is then; `lot`: a number of its own; `bud`: where the skin of a bud lies that it is in, if it is, how large that is on a day against what it is once it sets, and how far from the middle of it to that on every side. (Without that they are the first threads of its bone, and it holds them.) `tube`: or the middle of a tube on a day, and how wide that is there. `soon`: it goes as soon as there is anything else, and `later`: once there is as much of that as of it */
export function germOf(first: number, lives: number, at: (day: number, wide: number) => V3, lot: number, bud?: { places: V3[]; swells?: (day: number) => number; room?: (x: number, y: number, z: number) => number; tube?: (day: number) => number[]; soon?: boolean; later?: boolean }): Germ {
  const { way, faces } = netOf(3), { way: axes, far } = axesOf(bud?.places ?? [], at(first, BALL)), begins = first - ALONE, reach = Math.max(...far), room = bud?.room, long = far.map((r) => Math.max(FLAT * reach, r) * (room ? FILLS : HOLDS)), from = Math.max(SOONEST, lives - begins + GOES), tube = bud?.tube, goes = room ? (bud?.later ? STAYS : GOES_IN) : tube ? GOES_LATE : bud?.soon ? GOES_SOON : [from, from + IN];
  const half = (u: number): number[] => { const r = mix(SPECK, BALL * (tube ? SMALL : 1), smooth(0, COMES, u)), left = 1 - smooth(goes[0], goes[1], u); return bud?.swells ? long.map((l) => l * bud.swells!(begins + u) * left) : [r * left, r * left, r * left]; };
  // (broad waves go about it, each its own way: nothing on it is flat, and there is no edge)
  const die = chance(Math.round(lot * 977) + 91), wavesOf = (all: number[]) => all.map((f, k) => { const y = 1 - 2 * die(), a = 2 * Math.PI * die(), r = Math.sqrt(1 - y * y); return { x: f * r * Math.cos(a), y: f * y, z: f * r * Math.sin(a), at: 2 * Math.PI * die(), on: (k % 2 ? -1 : 1) * (0.55 + 0.17 * k), much: 0.62 / f }; }), waves = wavesOf([1.3, 1.7, 2.3, 2.9, 3.7]), sum = (l: typeof waves, x: number, y: number, z: number, u: number) => { let s = 0; for (const w of l) s += w.much * Math.sin(w.x * x + w.y * y + w.z * z + w.at + w.on * u); return s; };
  // (and what it looks like goes the same way, in much smaller waves: one large spot on something round would be an eye)
  const spots = wavesOf([7.1, 8.9, 11.3]), lights = wavesOf([6.3, 9.7, 12.1]), tone = (x: number, y: number, z: number) => clamp(0.50 + 1.3 * sum(spots, x, y, z, 0)), high = (x: number, y: number, z: number) => clamp(0.90 + 0.75 * sum(lights, x, y, z, 0));
  /** how it is on a day: how far it is gone, where its middle is, and how much room it has to breathe; and how far its skin is from there on any side */
  const on = (day: number) => {
    const u = day - begins, a = half(u), left = 1 - smooth(goes[0], goes[1], u), uneven = mix(UNEVEN[0], UNEVEN[1], smooth(goes[0] - 0.8, goes[1], u)), /** (it lies within the skin of its bud from when that can be seen) */ most = room ? bud!.swells!(day) * lifts(day, first) * mix(1.5, FITS, smooth(LIFTS[0] - 0.3, SKINS[0], u)) : 0;
    return { u, a, gone: u >= goes[1], alive: 0.55 + 0.45 * smooth(0, 1, u), mid: at(day, Math.max(...a)), held: 64 + 30 * (1 - clamp(BREATHES * Math.min(...a) / AMPLE)), skin: (x: number, y: number, z: number): number => {
      const i = (x * axes[0][0] + y * axes[0][1] + z * axes[0][2]) / a[0], j = (x * axes[1][0] + y * axes[1][1] + z * axes[1][2]) / a[1], k = (x * axes[2][0] + y * axes[2][1] + z * axes[2][2]) / a[2], l = Math.hypot(i, j, k), r = (1 + uneven * sum(waves, i / l, j / l, k / l, u)) / l; if (!most) return r;
      const m = most * room!(x, y, z) * mix(0.5, 1, left), h = clamp(0.5 + 0.5 * (r - m) / (SOFT * m)); return mix(r, m, h) - SOFT * m * h * (1 - h);
    } };
  }, tones = way.map(([x, y, z]) => tone(x, y, z)), highs = way.map(([x, y, z]) => high(x, y, z));
  // (the middle line of a tube, piece by piece: x, y, z, how wide it is there, and how long it is up to there. Before its first end it goes straight on)
  const STEP = 0.08, line: number[][] = tube ? Array.from({ length: 170 }, (_, i) => [...tube(first + i * STEP).slice(0, 4), 0]) : []; line.forEach((p, i) => { if (i) p[4] = line[i - 1][4] + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1], p[2] - line[i - 1][2]); });
  const longBy = (day: number): number => { const x = clamp((day - first) / STEP, 0, line.length - 1.001), i = Math.floor(x); return mix(line[i][4], line[i + 1][4], x - i); }, along = (a: number): number[] => { let i = 0, j = line.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (line[m][4] <= a) i = m; else j = m; } const p = line[i], q = line[i + 1], f = Math.min(1, (a - p[4]) / (q[4] - p[4] || 1e-9)); return [0, 1, 2].map((c) => p[c] + (q[c] - p[c]) * f).concat(mix(p[3], q[3], Math.max(0, f))); };
  /** where a corner of it lies then, that goes the way x, y, z from its middle: as far along the tube, and as far out from there. It is a ball about its mouth, and what of it has gone in lies in the tube behind that. (`high`: how far it still stands out of that. Once it is only some times as wide as the mouth it stands on it as a bubble does on a pipe: it meets the rim all round, so that no part of it is half in the wall and half out of it) */
  const inTube = (day: number, much: number, left: number, uneven: number): ((x: number, y: number, z: number) => number[]) => {
    const mouth = longBy(day - BEHIND), size = BALL * SMALL, rim = along(mouth)[3] + 0.0012, high = mix(2 * size, 0.3 * rim, much), ball = (high * high + rim * rim) / (2 * high), on = smooth(5.2, 2.7, ball / rim), c = (high - ball) * (high < rim ? 1 : on), to = mouth + c + ball, from = mix(to - 2 * ball, longBy(day - BEHIND - LONG), Math.min(1, 1.15 * much)), mid = (from + to) / 2, half = (to - from) / 2, way = (a: number): V3 => { const p = along(a - 0.004), q = along(a + 0.004), d = [0, 1, 2].map((c) => q[c] - p[c]), l = Math.hypot(...d) || 1; return d.map((v) => v / l) as V3; }, T = way(mid);
    return (x, y, z) => { const s = clamp(x * T[0] + y * T[1] + z * T[2], -1, 1), a = mid + s * half, p = along(a), W = way(a), out = [x - s * T[0], y - s * T[1], z - s * T[2]], l = Math.hypot(...out) || 1, /** (it is turned with that, the shortest way) */ u = (out[0] * W[0] + out[1] * W[1] + out[2] * W[2]) / (1 + T[0] * W[0] + T[1] * W[1] + T[2] * W[2]), out_ = Math.sqrt(Math.max(0, ball ** 2 - (a - mouth - c) ** 2)) * (1 + (1 - on) * uneven * sum(waves, x, y, z, day - begins)), r = Math.max(a > mouth ? 0 : p[3] * mix(1.04, FULL, smooth(0, 0.012, mouth - a)) * (s < 0 ? Math.sqrt(1 - s ** 4) : 1), a < mouth && high < rim ? 0 : out_) * left; return [0, 1, 2].map((c) => p[c] + (out[c] - u * (T[c] + W[c])) / l * r); };
  };
  // (and where that comes out of it, its own skin rises to it all round: how far out it has come on each side, against how far that is. Else there would be an edge where the one goes through the other)
  const NY = 14, NX = 28, out = bud?.later ? new Float32Array(NY * NX) : null, cell = (y: number, a: number) => clamp(y, 0, NY - 1) * NX + ((a % NX) + NX) % NX, rises = (x: number, y: number, z: number): number => { const p = (y + 1) / 2 * NY - 0.5, q = (Math.atan2(z, x) / 2 / Math.PI + 0.5) * NX - 0.5, i = Math.floor(p), j = Math.floor(q), u = p - i, w = q - j; return mix(mix(out![cell(i, j)], out![cell(i, j + 1)], w), mix(out![cell(i + 1, j)], out![cell(i + 1, j + 1)], w), u); };
  return {
    corners: way.length, index: Uint32Array.from(faces.flat()), day: begins, wide: BALL * 0.9,
    lay(day, pos, kind, from) {
      const { gone, alive, mid, held, skin } = on(day); way.forEach(([x, y, z], i) => { const o = (from + i) * 3, q = (from + i) * 4, r = gone ? 0 : skin(x, y, z) * (out ? 1 + 0.94 * rises(x, y, z) : 1); pos[o] = mid[0] + x * r; pos[o + 1] = mid[1] + y * r; pos[o + 2] = mid[2] + z * r; kind[q] = highs[i]; kind[q + 1] = alive; kind[q + 2] = held; kind[q + 3] = tones[i]; });
      if (tube && day > first) { const k = smooth(0, 0.5, day - first), to = inTube(day, smooth(DRAWN[0], DRAWN[1], day - first), 1 - smooth(goes[0], goes[1], day - begins), UNEVEN[0]); way.forEach(([x, y, z], i) => { const o = (from + i) * 3, p = to(x, y, z); for (let c = 0; c < 3; c++) pos[o + c] = mix(pos[o + c], p[c], k); }); }
      return !gone;
    },
    melt(day, pos, kind, many) {
      if (tube) return; out?.fill(0); const { u, a, gone, alive, mid, held, skin } = on(day), most = Math.max(...a); if (gone || most < 1e-5 || u < 0) return; const far = (1.9 * most) ** 2;
      for (let v = 0; v < many; v++) {
        const o = v * 3, x = pos[o] - mid[0], y = pos[o + 1] - mid[1], z = pos[o + 2] - mid[2], d2 = x * x + y * y + z * z; if (d2 > far || d2 < 1e-12) continue;
        // (how far out it lies, by how large the ball is on that side)
        const d = Math.sqrt(d2), i = x / d, j = y / d, k = z / d, r = skin(i, j, k), l = d / r; if (out && l > 1 && l < 3) { const c = cell(Math.min(NY - 1, Math.floor((j + 1) / 2 * NY)), Math.floor((Math.atan2(k, i) / 2 / Math.PI + 0.5) * NX)); out[c] = Math.max(out[c], l - 1); } if (l > 1.7) continue; const top = 1 - UNDER * (1 - Math.min(1, l)), h = clamp(0.5 + 0.5 * (top - l) / MELTS); if (h <= 0) continue;
        // (what lies close to its middle stays there: it would go to all sides at once)
        const to = 1 + ((top - l) * h + MELTS * h * (1 - h)) / l * smooth(0.12, 0.55, l), q = v * 4; pos[o] = mid[0] + x * to; pos[o + 1] = mid[1] + y * to; pos[o + 2] = mid[2] + z * to; kind[q] = mix(kind[q], high(i, j, k), h); kind[q + 1] = mix(kind[q + 1], alive, h); kind[q + 2] = mix(kind[q + 2], held, h); kind[q + 3] = mix(kind[q + 3], tone(i, j, k), h);
      }
      if (out) for (let pass = 0; pass < 2; pass++) { const was = out.slice(); for (let y = 0; y < NY; y++) for (let a = 0; a < NX; a++) { let s = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) s += was[cell(y + i, a + j)]; out[y * NX + a] = s / 9; } }
    },
  };
}

/**
 * The first threads of some bodies stand in a ring, and a wall that is a closed bud from the first is there all at once: by itself either would come out of nothing, and as wide as it is on the first of its days. As
 * long as nothing in it has set all of it is soft, though, and swells up out of the ball. How large it is on a day, against what it is once it sets (`wide`: how far it reaches then)
 */
export const swelling = (first: number, wide: number) => { const least = Math.min(1, SPECK * 1.45 / Math.max(1e-6, wide)); return (day: number): number => (least > 0.6 ? 1 : least ** (1 - smooth(first - ALONE, first - ALONE + SWELLS, day))); };
