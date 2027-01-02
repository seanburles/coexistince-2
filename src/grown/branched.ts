// A body that is one river: streams that part and run together again, and divide, and nothing else.
//
// Eight of them lie round its middle, and touch there by turns, as the arms of a river do round its islands. At both its ends they go on, side by side, and open to a bell:
// the higher the river stood on a day, the faster they went on, and the more they turned outward. Each of them keeps clear of the two beside it. Where there is
// more room between them than it can fill it divides, by the law that Murray found for vessels in 1926: the cube of how thick it is is the sum of the cubes of
// the two that go on from there, and how far each of them turns off follows from that. Now and then the two of them meet again behind an island. So it is stout and white in its
// middle, and the further out the finer and the clearer: and what lives in it runs in every stream, and comes to light toward their ends. It has no sheets and no thorns.

import { chance, clamp, mix, smooth, wander, type Day } from './sim.ts';
import type { V3 } from './sheets.ts';
import type { Strands } from './bars.ts';
import type { Build } from './plans.ts';
import { AFTER, fullBy, handOf, leansBy, paceOf, said, seams, unit, type Panel, type Raw, type Said } from './raw.ts';
import { PANELS } from './webs.ts';

/** how many streams there are in its middle, and how thick each of them is there; how far from the midst of it they lie; how far a stream goes on in a day; how far from its neighbours one is that divides no more; and after how much of its way a place of it is kept */
const MANY = 8, STOUT = 0.0188, WAIST = 0.100, ON = 0.0255, ROOM = 0.060, EVERY = 0.017;
/** how much all of its days may come to, each as far as its river stood: where it stood high for a whole month every day counts for a little less, or the body would outgrow the room. And how much of
 * stream there is in all of it at the most */
const RUNS = 35, MOST = 125;
/** how broad it is to its side and to its front; after what length a stream of its middle touches the same neighbour again; how much of a stream is what lives in it; and what part of all that runs in one of its middle the last of them have */
const SIDE = 1.14, FRONT = 0.86, AGAIN = 0.29, LIVES = 0.68, LAST = 1 / 14, TAU = 2 * Math.PI;
/** how far they turn out from the length of the body, by how high the river stands, and at the least (where it was low for a whole month they open all the same: else it would be a pipe with a fringe at its end, and that is a mouth); and after how much of their way they have come to do so */
const turns = (own: number, least: number) => mix(least, 1.25, smooth(0.30, 0.64, own)), EASES = 0.105;

/** how far what lives in a stream is ahead of its bone */
const AHEAD = 0.0085, apart = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number) => Math.hypot(a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]);

interface Stream { /** where it is: how far round, how far out, how far along; how far its way has turned out from the length of the body, and how far to its side */ a: number; r: number; y: number; out: number; off: number; /** how quick it is among the others; how much runs in it */ quick: number; flow: number; /** how far it has come since it last divided, and in all; and where its last place was kept */ since: number; s: number; kept: number; lot: number; /** its own chances: what is moved on the body changes when it divides, and never how */ die: () => number; path: number[]; depth: number; /** it has parted round an island: how far apart the two are at the most, where that began, how long it is, how much runs in the one; and the other of them */ isle?: { wide: number; from: number; long: number; k: number; path: number[] } }

/** (one that comes out larger than it may be is laid once more, and runs a little less far on each of its days) */
export function branchedOf(days: Day[], seed: number, build?: Build): Raw { const one = laid(days, seed, build), long = one.strands.reduce((s, { at }) => { for (let k = 5; k < at.length; k += 5) s += apart(at, k, at, k - 5); return s; }, 0); return long > MOST ? laid(days, seed, build, Math.sqrt(MOST / long)) : one; }
function laid(days: Day[], seed: number, build?: Build, less = 1): Raw {
  const { times, much } = handOf(build), pace = paceOf(days, build), last = days.length, rnd = chance(seed * 43 + 11), seam = seams(days), of = (n: Said, t: number) => said(days, n, Math.max(0, t)), phase = [0, 1, 2, 3, 4].map(() => TAU * rnd());
  const strands: Strands[] = [], soft: Strands[] = [], line: number[] = [], across: number[] = [], thorns: Raw['thorns'] = [], wound = build?.arch ?? 1, gusts = build?.wind ?? 1, DT = 1 / 8;
  /** it has its middle from a mantle: that is longer, and has room for a stem; and between its streams there are skins */ const mantle = build?.wall === 'mantle', START = mantle ? 1.4 : 0.3, long_ = times('tall', 1.3), broad = times('full', 0.34), MID = (mantle ? 0.165 : 0.100) * long_, LAID = Math.max(4, Math.round((mantle ? 14 : 8) * long_)), islands = (build?.pores ?? 1) ** 1.6, panels: Panel[] = [];
  const runs = (t: number) => 0.45 + 1.12 * of('own', t), stood = days.reduce((s, d) => s + (d.own ?? 0.5), 0) / last, least = mix(0.80, 0.25, smooth(0.34, 0.44, stood)), /** (and where it was high for a whole month they keep more room between them, and none divides where there is none for both: else they would all run into one another, and be a plate) */ high = smooth(0.52, 0.72, stood), close = mix(0.78, 1.12, high), held = Math.min(1, (RUNS / days.reduce((s, _, d) => s + runs(d + 0.5), 0)) ** 0.75), on = (t: number) => ON * less * held * (mantle ? 1.5 * pace : Math.sqrt(pace)) * times('long', 0.50) * runs(t), ends = ([1, -1] as const).map((up) => { const places: { t: number; y: number }[] = Array.from({ length: LAID }, (_, k) => ({ t: mix(-2, START, k / LAID), y: up * MID * k / LAID })); let y = MID; for (let t = START; t <= last + 1e-6; t += DT) { places.push({ t, y: up * y }); y += on(t) * DT; } return places; });
  const leans = leansBy(days, ends, 0.45 * gusts), bend = (y: number): V3 => { const [x, z] = leans(y); return [wound * 0.055 * (Math.sin(2.6 * y + phase[0]) - Math.sin(phase[0])) + x, y, wound * 0.060 * (Math.sin(2.1 * y + phase[1]) - Math.sin(phase[1])) + z]; }, winds = much('curl'), twist = (y: number) => (winds < 0 ? 0.9 * (1 + winds) : 0.9 + 5.2 * winds) * y + 0.2 * (1 + Math.min(0, winds)) * Math.sin(3.1 * y + phase[2]);
  const waist = WAIST * (mantle ? 1.22 : 1) * times('full', 0.40), thick = (flow: number, t: number) => Math.cbrt(flow) * (0.86 + 0.32 * of('cold', t) + 0.4 * seam(t));

  for (const up of [1, -1] as const) {
    const put = (a: number, r: number, y: number): V3 => { const c = bend(up * y), q = twist(up * y), ca = Math.cos(q), sa = Math.sin(q), X = Math.cos(a) * r * SIDE * broad, Z = Math.sin(a) * r * FRONT * broad; return [c[0] + X * ca - Z * sa, c[1], c[2] + X * sa + Z * ca]; };
    /** one of them, and what lives in it. (That goes ahead of its bone by a little, always as far: so it looks out of every end that grows, and of every one there is in the end. In one that has the stem of another it stays within) */
    const lay = (path: number[], depth: number, ends = false) => {
      const n = path.length; if (n < 10) return; strands.push({ at: Float32Array.from(path), clear: clamp(0.15 + 0.2 * depth) }); const live: number[] = [], far = [0]; for (let k = 5; k < n; k += 5) far.push(far[far.length - 1] + apart(path, k - 5, path, k));
      for (let k = 0, j = 0; k < n; k += 5) { let t = path[k + 4] + 0.4; if (!mantle) { const s = far[k / 5] - AHEAD; while (j + 1 < far.length - 1 && far[j + 1] < s) j++; t = s <= 0 ? path[4] + 0.1 * Math.max(0, 1 + s / AHEAD) : mix(path[j * 5 + 4], path[j * 5 + 9], clamp((s - far[j]) / (far[j + 1] - far[j] || 1))); } live.push(path[k], path[k + 1], path[k + 2], path[k + 3] * LIVES * fullBy(of('moist', path[k + 4])) * times('life', 0.95) * (mantle ? 0.7 : 1), t); }
      if (ends && !mantle) { const d = unit([path[n - 5] - path[n - 10], path[n - 4] - path[n - 9], path[n - 3] - path[n - 8]]), r = path[n - 2], t = live[n - 1]; live[n - 2] = r * 0.9 * times('life', 0.5); live.push(...[0, 1, 2].map((c) => path[n - 5 + c] + d[c] * r * 1.1), r * 0.95 * times('life', 0.5), Math.min(last, t + 0.5)); } soft.push({ at: Float32Array.from(live) });
    };
    // --- its middle: each stream in turn nearer to the one of its neighbours and to the other ---
    let all: Stream[] = Array.from({ length: MANY }, (_, i) => { const die = chance(seed * 1009 + i * 37 + (up > 0 ? 0 : 501)), lot = die(), path: number[] = []; let a = 0, was = 0, r = 0; for (let k = 0; k <= LAID; k++) { const y = MID * k / LAID; r = waist * (0.94 + 0.12 * Math.sin(9 * up * y + i * 2.3)); was = a; a = TAU * (i + 0.5) / MANY + (i % 2 ? -1 : 1) * 0.92 * Math.PI / MANY * Math.sin(TAU * up * y / AGAIN + phase[3]); path.push(...put(a, r, y), thick(STOUT ** 3, 0), mix(-2, START, k / LAID)); } return { a, r, y: MID, out: 0, off: Math.atan2((a - was) * r, MID / LAID), quick: mix(0.95, 1.05, die()), flow: STOUT ** 3, since: 0.05 * die(), s: 0, kept: 0, lot, die, path, depth: 0 }; });
    // (and what ties them together there from the first: it goes up and down between them, as they do)
    if (up > 0) { const tie = Array.from({ length: 65 }, (_, k) => [...put(TAU * k / 64, waist, 0).map((v, c) => (c === 1 ? 0.034 * Math.sin(TAU * k / 64 * MANY / 2 + phase[1]) : v)), 0.0165, -2]).flat(); strands.push({ at: Float32Array.from(tie) }); if (!mantle) soft.push({ at: Float32Array.from(tie.map((v, i) => (i % 5 === 3 ? v * LIVES : v))) }); }
    /** and what lies between each of them and the next, if they come from one: where the two were, time after time */ let gaps: (number[] | null)[] = all.map(() => null);
    // --- and where they go on ---
    for (let t = START + DT; t <= last + 1e-6; t += DT) {
      const step = on(t) * DT * (up > 0 ? 1 : 0.88), far = ROOM * mix(1.30, close, of('own', t)) * mix(0.86, 1.16, of('wet', t)) / times('arms', 0.75) * mix(1.75, 0.92, smooth(0, 0.50, all.reduce((m, s) => m + s.s, 0) / all.length)), more: Stream[] = [], wide: (number[] | null)[] = [], n = all.length, gap = all.map((s, i) => { const q = all[(i + 1) % n], d = ((q.a - s.a) % TAU + TAU) % TAU; return d * (s.r + q.r) / 2; });
      all.forEach((s, i) => {
        const before = gap[(i + n - 1) % n], after = gap[i], lobe = 0.5 + 0.5 * Math.sin(3 * s.a + phase[4]) * Math.cos(2 * s.a + phase[2] + up), go = step * s.quick * mix(0.86, 1.14, lobe);
        // (it keeps to the middle between its two neighbours)
        const want = clamp(1.1 * (after - before) / (after + before + 1e-6) + 0.9 * (wander(s.s * 11 + s.lot * 50, 1.5, s.lot * 31, 7) - 0.5), -0.8, 0.8); s.off = mix(s.off, want, 1 - Math.exp(-go / 0.030)); s.out = mix(s.out, clamp(turns(of('own', t), least) * times('hang', 0.8) * mix(0.86, 1.14, lobe), 0.1, 1.55), 1 - Math.exp(-go / EASES));
        s.a += Math.sin(s.off) * go / s.r; s.r = Math.max(0.5 * waist, s.r + Math.cos(s.off) * Math.sin(s.out) * go); s.y += Math.cos(s.off) * Math.cos(s.out) * go; s.s += go; s.since += go; more.push(s); wide.push(gaps[i]);
        const r = thick(s.flow, t), I = s.isle, keep = s.s - s.kept > EVERY || t > last - DT; if (keep) s.kept = s.s;
        // (the two that have parted round an island meet again behind it)
        if (I) { const v = (s.s - I.from) / I.long, w = I.wide * Math.sin(Math.PI * Math.min(1, v)) ** 0.8 / s.r; if (v >= 1) { I.path.push(...put(s.a, s.r, s.y), r * 0.8, t); lay(I.path, s.depth); s.isle = undefined; s.since = 0; s.path.push(...put(s.a, s.r, s.y), r, t); } else if (keep) { s.path.push(...put(s.a + w, s.r, s.y), thick(s.flow * mix(1, I.k, smooth(0, 0.2, v) * (1 - smooth(0.8, 1, v))), t), t); I.path.push(...put(s.a - w, s.r, s.y), thick(s.flow * (1 - I.k), t), t); } return; }
        if (keep) s.path.push(...put(s.a, s.r, s.y), r, t);
        // (a stout one divides where it has little room, and a fine one only where it has more than enough)
        const stout = s.flow / (STOUT ** 3 * LAST), wants = Math.max(far * 1.30 * clamp(stout ** -0.30, 0.50, 1.25), high * (2.7 * r + 0.015)); if ((before + after) / 2 < wants || stout < 0.8 || s.since < 0.7 * far || last - t < 0.9) return;
        if (!keep) { s.path.push(...put(s.a, s.r, s.y), r, t); s.kept = s.s; }
        const [u0, u1, u2, u3, u4, u5] = [s.die(), s.die(), s.die(), s.die(), s.die(), s.die()], k = mix(0.50, 0.72, u0), to = after > before ? 1 : -1; thorns.push({ day: t, at: put(s.a, s.r, s.y), wind: false }); if (u1 < 0.30 * islands * (1 - smooth(2, 5, s.depth)) && last - t > 5) { s.isle = { wide: 0.45 * far * mix(0.7, 1.2, u2) * clamp(islands, 0.6, 1.6) ** 0.5, from: s.s, long: far * mix(2.0, 3.6, u3), k, path: s.path.slice(-5) }; return; }
        const r1 = Math.cbrt(k), r2 = Math.cbrt(1 - k), a1 = Math.acos(clamp((1 + r1 ** 4 - r2 ** 4) / (2 * r1 * r1), -1, 1)), a2 = Math.acos(clamp((1 + r2 ** 4 - r1 ** 4) / (2 * r2 * r2), -1, 1)), new1: Stream = { ...s, off: s.off + to * a2, a: s.a + to * 1e-4, flow: s.flow * (1 - k), quick: clamp(s.quick * mix(0.94, 1.05, u4), 0.84, 1.12), since: 0, lot: (u5 * 7919) % 1, die: chance(Math.floor(u5 * 0x7fffffff)), path: s.path.slice(-5), depth: s.depth + 1 };
        s.off -= to * a1; s.flow *= k; s.since = 0; s.depth++; /* (what lay between it and the next one lies now between that and the new one; and between the two of them something begins) */ if (to > 0) { more.push(new1); wide.splice(wide.length - 1, 0, []); } else { more.splice(more.length - 1, 0, new1); wide.splice(wide.length - 1, 0, []); }
      });
      all = more; gaps = wide; if (mantle && Math.round(t / DT) % 4 === 0) all.forEach((s, i) => { const q = all[(i + 1) % all.length], off = (v: Stream) => (v.isle ? v.isle.wide * Math.sin(Math.PI * clamp((v.s - v.isle.from) / v.isle.long)) ** 0.8 / v.r : 0); gaps[i]?.push(t, ...put(s.a + off(s), s.r, s.y), ...put(q.a - off(q), q.r, q.y)); });
      // (the days are read along the upper half of it: where it is broadest)
      if (up > 0 && Math.round(t / DT) % 2 === 0) { let y = 0, w = 0; for (const s of all) { y += s.y / all.length; w += s.r / all.length; } line.push(...bend(y), w * SIDE * broad, 0.05, t); across.push(...put(Math.PI, w, y), ...put(0, w, y)); }
    }
    for (const s of all) { if (s.isle) lay(s.isle.path, s.depth, true); lay(s.path, s.depth, true); }
    // --- the skins between them, if it has any: each of them is laid after the two that hold it, and stands out a little, as a sail does ---
    gaps.forEach((g, i) => {
      if (!g || g.length < 28) return; const rows = g.length / 7, COLS = 17; const P: number[] = [], day: number[] = [], far: number[] = [], long: number[] = []; let way = 0, was: V3 | null = null;
      for (let r = 0; r < rows; r++) { const o = r * 7, A = g.slice(o + 1, o + 4) as V3, B = g.slice(o + 4, o + 7) as V3, M = [0, 1, 2].map((c) => (A[c] + B[c]) / 2) as V3, q = Math.min(rows - 1, r + 1) * 7, p = Math.max(0, r - 1) * 7, on = [0, 1, 2].map((c) => g[q + 1 + c] + g[q + 4 + c] - g[p + 1 + c] - g[p + 4 + c]), to = [0, 1, 2].map((c) => B[c] - A[c]), n = unit([on[1] * to[2] - on[2] * to[1], on[2] * to[0] - on[0] * to[2], on[0] * to[1] - on[1] * to[0]]), broad = Math.hypot(...to); if (g[o] > last - AFTER) break; if (was) way += Math.hypot(M[0] - was[0], M[1] - was[1], M[2] - was[2]); was = M;
        for (let c = 0; c < COLS; c++) { const u = c / (COLS - 1); P.push(...[0, 1, 2].map((v) => mix(A[v], B[v], u) + n[v] * up * 0.16 * broad * Math.sin(Math.PI * u))); } day.push(g[o] + AFTER); far.push(way); long.push(Math.max(broad, 1e-4)); }
      if (day.length > 3 && Math.max(...long) > 0.03) panels.push({ rows: day.length, cols: COLS, P: Float32Array.from(P), day: Float32Array.from(day), far: Float32Array.from(far), long: Float32Array.from(long), ridges: [], side: up, ring: i % 7, held: [], from: day[0], taut: true, drawn: 0.12 });
    });
  }
  // (and the stem of the other of the two that it has come from, in its middle: as broad as that leaves it room, and it ends before the streams go apart. It is there first of all, and goes on both ways from its midst)
  if (mantle) for (const up of [1, -1]) { const at: number[] = []; for (let k = 0; k <= 20; k++) { const u = up * k / 20, y = u * (MID + 0.05), c = bend(y); at.push(c[0] + 0.012 * Math.sin(9 * y + phase[3]), c[1], c[2] + 0.012 * Math.cos(7 * y + phase[2]), 0.50 * waist * (0.82 + 0.20 * Math.sin(17 * y + phase[0])) * Math.sqrt(1 - 0.94 * u ** 4) * times('life', 0.95), mix(-2.2, START + 1, Math.abs(u))); } soft.push({ at: Float32Array.from(at) }); }
  return { strands, hollows: [], panels: panels.sort((a, b) => Math.max(...b.long) - Math.max(...a.long)).slice(0, PANELS), soft, line, across, thorns, asOne: true, ...(mantle ? { held: true } : {}), fine: [0.0132, 0.0098], fills: 0.5, melts: 0.007, flesh: 0.0105 };
}
