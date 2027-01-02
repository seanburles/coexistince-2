// A body that folds: the way of the place where the ground is warmer than the air.
//
// It has no front and no back end, and nothing about it is a limb. Two bars of bone run side by side, and how far they stand apart where they
// were laid on a day is what the water of its place did on that day. Each of them is three strands, with one long opening after another between
// them, the wider the more it rained. Two more wind round what lives between the bars, the one in front of it while the other is behind. It grows
// at one end; and each time its water begins to rise again it leaves that end, where each bar runs out in a thorn, and goes on at the other. From what it has left a sheet sets out on either side, and is laid on at its
// edge day by day: the more the water did, the more longer each row is than the last, so that it has to fold (sheets.ts). Ribs hold the sheets along
// the ridges of their largest folds, and run out a little past the edge.

import { chance, clamp, mix, smooth, type Day } from './sim.ts';
import { sheetOf, type Row, type V3 } from './sheets.ts';
import type { Hollow, Strands } from './bars.ts';
import { braided, outer, paired, threaded, woven } from './cores.ts';
import type { Build } from './plans.ts';
import { AFTER, handOf, leansBy, paceOf, rises, said, seams, unit, type Panel, type Raw, type Said } from './raw.ts';

/** how far it grows on in a day; and half of how far its bars stand apart, by what the water did */
const ON = 0.036, gap = (own: number) => 0.125 + 0.45 * own ** 2.1;
/** and how far to the side it goes for each step on, where the wind blows as hard as it can */
const LEANS = 0.62;

export function foldedOf(days: Day[], seed: number, build?: Build): Raw {
  const STOUT = 0.0225, { times, much } = handOf(build), pace = paceOf(days, build), wound = build?.arch ?? 1, blown = build?.wind ?? 1, wider = clamp(build?.pores ?? 1, 0.6, 1.7), tube = build?.wall === 'waist';
  const last = days.length, rnd = chance(seed * 31 + 11), strands: Strands[] = [], hollows: Hollow[] = [], panels: Panel[] = [], soft: Strands[] = [], line: number[] = [], across: number[] = [], thorns: Raw['thorns'] = [], of = (n: Said, t: number) => said(days, n, t), seam = seams(days);
  // --- how its middle lies: it is bent a little, one way and the other, and turned on itself; and it leans as the wind blew (that is known when its places are) ---
  let leans: (y: number) => [number, number] = () => [0, 0];
  const way = [0, 1, 2, 3].map(() => 6.283 * rnd()), bend = (y: number): V3 => { const [x, z] = leans(y); return [wound * (0.075 * Math.sin(1.9 * y + way[0]) - 0.075 * Math.sin(way[0])) + x, y, wound * (0.12 * Math.cos(1.5 * y) - 0.12) + 0.05 * Math.sin(2.7 * y + way[1]) + z]; }, turned = (y: number) => 0.22 * Math.sin(1.7 * y + way[2]) + 0.35 * y, open = (own: number) => gap(own) * times('full', 0.62);
  type Place = { t: number; y: number; w: number; up: number; /** how far round those that wind between its bars have come */ turn: number; stout: number };
  const ends = ([1, -1] as const).map((up) => ({ up, y: 0, w: open(of('own', 0)), turn: 0, places: [] as Place[], spans: [] as [number, number][] })), at = (p: Place, s: number): V3 => { const c = bend(p.y), a = turned(p.y); return [c[0] + s * p.w * Math.cos(a), c[1], c[2] + s * p.w * Math.sin(a) + 0.022 * Math.sin(9 * p.y + way[3])]; };
  // --- day by day, now at the one end and now at the other ---
  const turns = rises(days), STEP = 1 / 6, put = (e: (typeof ends)[0], t: number, on: number, swing: number, held: number) => {
    e.y += e.up * on; e.turn += swing; e.w = mix(e.w, open(of('own', Math.max(0, t))), held);
    e.places.push({ t, y: e.y, w: e.w, up: e.up, turn: e.turn, stout: STOUT * (0.86 + 0.42 * of('cold', t)) });
  };
  for (const e of ends) { for (let k = 0; k <= 12; k++) put(e, mix(-2, 0.4, k / 12), k ? 0.10 / 12 : 0, k ? Math.PI / 2 / 12 : 0, 1); e.spans.push([0, 12]); }
  let now = 0; const from = (e: (typeof ends)[0]) => { e.spans.push([e.places.length - 1, e.places.length - 1]); }, leave = (e: (typeof ends)[0], t: number) => { const s = e.spans[e.spans.length - 1]; s[1] = e.places.length - 1; void t; }; from(ends[0]);
  for (let t = 0.4 + STEP; t <= last + 1e-6; t += STEP) {
    if (turns.length && t >= turns[0]) { turns.shift(); leave(ends[now], t); now = 1 - now; from(ends[now]); }
    put(ends[now], t, ON * pace * times('tall', 0.42) * STEP * (0.86 + 0.28 * of('warm', t)), Math.PI / 8.6 * STEP * (0.70 + 0.6 * of('wind', t)), 0.26);
  }
  leave(ends[now], last);
  // (whenever it leaves an end those that wind have come round to its bars, the one to the right one and the other to the left: nothing of them is left to end in the water between)
  for (const e of ends) { const was = e.places.map((p) => p.turn); for (const [a, b] of e.spans.slice(1)) { const all = was[b] - was[a], k = all > 1e-6 ? Math.PI * Math.round(all / Math.PI) / all : 0; for (let i = a + 1; i <= b; i++) e.places[i].turn = e.places[a].turn + (was[i] - was[a]) * k; } }
  leans = leansBy(days, ends.map((e) => e.places), LEANS * blown);
  // (where an end has come to a stop for good its two bars run together: so it has no open end, and nothing there that could be taken for a head)
  const day = ON * pace * times('tall', 0.42), stops = (p: Place) => Math.abs(ends[p.up > 0 ? 0 : 1].places.at(-1)!.y - p.y) / day; for (const e of ends) for (const p of e.places) p.w *= mix(0.06, 1, smooth(-0.6, 9, stops(p)));
  /** how far it is from where it once came to a stop, in days: there each of its bars is one, and runs out in a thorn */ const rests = ends.map((e) => e.spans.slice(1, -1).map(([, b]) => e.places[b].y)), whole = (p: Place) => rests[p.up > 0 ? 0 : 1].reduce((m, y) => Math.min(m, smooth(0, 2, Math.abs(p.y - y) / day)), 1);

  // --- its middle, and what lives in it (cores.ts): two bars and two that wind between them; or, if it has that from another, a woven tube ---
  const wall = (p: Place, a: number, out = 1): V3 => { const c = bend(p.y), g = turned(p.y), x = Math.cos(a) * p.w * out, z = Math.sin(a) * p.w * out * 0.80; return [c[0] + x * Math.cos(g) - z * Math.sin(g), c[1], c[2] + x * Math.sin(g) + z * Math.cos(g) + 0.022 * Math.sin(9 * p.y + way[3])]; };
  const say = { ends: (p: Place) => last - p.t, shuts: stops, whole, cold: (p: Place) => of('cold', p.t) + 2.2 * seam(p.t), wet: (p: Place) => of('wet', p.t), moist: (p: Place) => of('moist', p.t), phase: way };
  for (const e of ends) { if (tube) { strands.push(...woven(e.places, wall, say, 0.37, true)); soft.push(...braided(e.places, wall, say, times('life', 0.95))); } else { strands.push(...paired(e.places, wall, say, (p) => p.turn, wider, { stout: STOUT, ring: 0.074 })); soft.push(...threaded(e.places, wall, say, times('life', 0.95))); } }
  for (const e of [ends[1], ends[0]]) { const list = e.up < 0 ? e.places.slice(1).reverse() : e.places; for (const p of list) { const c = bend(p.y), a = at(p, 1), b = at(p, -1); line.push(...c, p.w + 0.03, 0.05, Math.max(0, p.t)); across.push(...b, ...a); } }

  /** where something is held by the bar on one of its sides */ const holds = (p: Place, s: number): V3 => (tube ? at(p, s) : outer(p, s, wall, say, wider));
  // --- where it left an end two thorns stay: each of its bars runs out in one, that bends away to its side, and there it goes on when it comes back; and where it does not come back the end runs out in one ---
  const thorn = (p: V3, d: V3, long: number, thick: number, from: number, lasts: number, curl: V3, wind = false) => { const at: number[] = [], n = 14; thorns.push({ day: from, at: p, wind }); for (let k = 0; k <= n; k++) { const u = k / n, v = long * u; at.push(...[0, 1, 2].map((c) => p[c] + d[c] * v + curl[c] * v * v), mix(thick, 0.0016, u ** 0.85), from + lasts * u); } strands.push({ at: Float32Array.from(at) }); };
  for (const e of ends) e.spans.slice(1).forEach(([, b], i, all) => {
    const p = e.places[b], w = of('wind', p.t - 0.5); if (i === all.length - 1) {
      // (it begins well before the end, as stout as its bars are there, and gets finer from there on: so there is no knob at its foot)
      const left = clamp((last - p.t + 1) / 5, 0.3, 1), from = e.places.slice(Math.max(0, b - 21), b + 1), c = bend(p.y), q = bend(from[0].y), d = unit([c[0] - q[0], c[1] - q[1], c[2] - q[2]]), curl: V3 = [0.8 * (rnd() - 0.5), 0, 0.9 * of('wz', p.t)], long = (0.12 + 0.13 * w) * left, on = Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]), at: number[] = [], thick = (s: number) => mix(p.stout, 0.0016, clamp(s / (on + long)) ** 0.85);
      thorns.push({ day: from[0].t, at: q, wind: false }); from.forEach((f, k) => at.push(...bend(f.y), thick(on * k / Math.max(1, from.length - 1)), f.t)); for (let k = 1; k <= 12; k++) { const v = long * k / 12; at.push(c[0] + d[0] * v + curl[0] * v * v, c[1] + d[1] * v, c[2] + d[2] * v + curl[2] * v * v, thick(on + v), p.t + Math.min(5, last - p.t) * k / 12); } strands.push({ at: Float32Array.from(at) }); return;
    }
    if (p.t > last - 2.4 || stops(p) < 4) return; const q = e.places[Math.max(0, b - 5)]; for (const s of [1, -1]) { const g = turned(p.y), a = holds(q, s), c = holds(p, s), out: V3 = [s * Math.cos(g), 0, s * Math.sin(g)], on = unit([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), far = 0.30 + 0.25 * rnd(); thorn(a, unit([on[0] + far * out[0], on[1], on[2] + far * out[2] + 0.25 * (rnd() - 0.5)]), 0.115 + 0.115 * w * (0.8 + 0.4 * rnd()), p.stout, q.t, 4.5, [out[0] * 2.6, -0.6 * e.up, out[2] * 2.6 + 0.7 * of('wz', p.t)]); }
  });
  // (and one for every day on which the wind was hardest, toward the front or the back, as it blew)
  days.forEach((d, i) => { if (d.wind < 0.80 || (days[i - 1]?.wind ?? 0) > d.wind || (days[i + 1]?.wind ?? 0) >= d.wind) return; const e = ends.find((e) => e.places.some((p) => p.t >= i + 0.4 && p.t <= i + 0.62)), p = e?.places.find((p) => p.t >= i + 0.4); if (!p || stops(p) < 5) return; const s = i % 2 ? 1 : -1, z = Math.sign((d.wz ?? 0) || 1); thorn(holds(p, s), unit([s * 0.45, 0.25 * e!.up, z]), 0.050 + 0.075 * d.wind, p.stout * 0.7, p.t, 4, [0.6 * s, 1.2 * e!.up, 0], true); });

  // --- from each piece that it has left a sheet to either side ---
  const pieces: { e: (typeof ends)[0]; a: number; b: number; from: number; ring: number; free: boolean }[] = [{ e: ends[0], a: -12, b: 12, from: 0.6, ring: 0, free: false }];
  for (const e of ends) { let a = 12; e.spans.slice(1).forEach(([, b], i, all) => { if (b - a < 36 && i < all.length - 1) return; if (e.places[b].t + 0.3 < last - 1.4) pieces.push({ e, a, b, from: e.places[b].t + 0.3, ring: 0, free: i >= all.length - 1 }); a = b; }); }
  pieces.sort((p, q) => p.from - q.from).forEach((p, i) => (p.ring = i));
  for (const { e, a, b, from, ring, free } of pieces) {
    const along = (u: number): Place => { const k = mix(a, b, u), list = k < 0 ? ends[1].places : e.places, q = clamp(Math.abs(k), 0, list.length - 1), i = Math.floor(q), f = q - i, A = list[i], B = list[Math.min(list.length - 1, i + 1)]; return { ...A, t: mix(A.t, B.t, f), y: mix(A.y, B.y, f), w: mix(A.w, B.w, f) }; }, tilt = [0.12, 0.98, -0.86, 0.46, -0.40][ring % 5] * (0.86 + 0.28 * rnd()) + 0.5 * blown * of('wz', from) + 0.45 * much('hang');
    for (const s of [1, -1] as const) {
      const mid = along(0.5), g = turned(mid.y), t = tilt * (0.88 + 0.24 * rnd()), out: V3 = [s * Math.cos(t) * Math.cos(g) - Math.sin(t) * Math.sin(g) * 0, 0, Math.sin(t) + s * Math.cos(t) * Math.sin(g)], o = unit(out), front: V3 = [-s * o[2], 0, s * o[0]].map((v) => v * (o[0] * s > 0 ? 1 : -1) * s) as V3;
      const base = Array.from({ length: 97 }, (_, k) => { const u = mix(0.06, 0.94, k / 96), p = along(e.up > 0 ? u : 1 - u), c = holds(p, s); return [c[0] + o[0] * 0.004, c[1], c[2] + o[2] * 0.004] as V3; });
      const rows: Row[] = []; for (let t = from; t < last - 0.01 - AFTER; t += 0.5) { const age = t - from, own = of('own', t); rows.push({ day: Math.min(last, t + 0.5 + AFTER), on: (ring ? 0.032 : 0.029) * Math.sqrt(pace) * times('long', 0.6) * Math.exp(-age / 12) * (0.78 + 0.45 * of('wet', t)) * (1 + 0.16 * s * of('wx', t)), k: (1.5 + 4.4 * own) * times('curl', 0.42), curl: 1.5 * (ring % 2 ? -1 : 1) + 1.4 * blown * of('wz', t) + 1.8 * much('hang'), drift: [0.10 * of('wx', t), ring ? 0.05 * e.up : 0, 0.10 * of('wz', t)] }); }
      const cols = 241, panel = sheetOf({ base, out: o, front, open: ring === 0 ? [0.9, 0.9] : e.up > 0 ? [0.75, free ? 1.45 : 0.95] : [free ? 1.45 : 0.95, 0.75], rows, cols, seed: seed + ring * 2 + (s > 0 ? 0 : 1) * (rnd() < 0.5 ? 0 : 1), wave: 0.42 });
      // (a rib to one ridge or two of its largest folds: the furthest from each other)
      const could = panel.ridges.filter((c) => c > 0.16 * cols && c < 0.84 * cols), want = clamp(Math.round(2 * times('arms', 1) + 0.9 * (((panels.length * 0.618034) % 1) - 0.5)), 0, 5), held = Array.from({ length: want }, (_, i) => cols * (want === 1 ? 0.5 : mix(0.30 - 0.03 * want, 0.72 + 0.03 * want, i / (want - 1)))).flatMap((at) => (could.length ? [could.reduce((m, c) => (Math.abs(c - at) < Math.abs(m - at) ? c : m))] : [])).filter((c, i, l) => l.indexOf(c) === i && (!i || Math.abs(c - l[i - 1]) >= 0.36 / Math.max(2, want) * cols));
      // (a rib runs evenly, however its fold came to lie from one day to the next: so the sheet is carried along with it on either side)
      for (const c of held) {
        const R = panel.rows, was = Float64Array.from({ length: R * 3 }, (_, i) => panel.P[(Math.floor(i / 3) * cols + c) * 3 + (i % 3)]), to = was.slice(), next = to.slice(); for (let pass = 0; pass < 160; pass++) { for (let r = 1; r < R - 1; r++) for (let k = 0; k < 3; k++) next[r * 3 + k] = (to[(r - 1) * 3 + k] + 2 * to[r * 3 + k] + to[(r + 1) * 3 + k]) / 4; to.set(next); }
        for (let r = 0; r < R; r++) for (let q = 0; q < cols; q++) { const f = Math.exp(-(((q - c) / (0.045 * cols)) ** 2)); if (f < 0.01) continue; for (let k = 0; k < 3; k++) panel.P[(r * cols + q) * 3 + k] += f * (to[r * 3 + k] - was[r * 3 + k]); }
      }
      panels.push({ ...panel, side: s, ring, held, from });
      for (const c of held) {
        const at: number[] = [], R = panel.rows - 1, p = (r: number): V3 => { const q = (r * cols + c) * 3; return [panel.P[q], panel.P[q + 1], panel.P[q + 2]]; }, past = (0.045 + 0.085 * rnd()) * smooth(0, 0.3, panel.far[R]), total = panel.far[R] + past, thick = (v: number) => (v > panel.far[R] ? mix(0.0125, 0.0036, ((v - panel.far[R]) / Math.max(1e-6, past)) ** 0.8) : mix(mix(0.0270, 0.0112, smooth(0, 0.26, v)), 0.0118, smooth(0.6 * panel.far[R], panel.far[R], v))) * (0.86 + 0.34 * of('cold', from)), when = (v: number) => { let r = 0; while (r < R && panel.far[r + 1] + past * smooth(0, 0.3, panel.far[r + 1]) < v) r++; return panel.day[Math.min(R, r + 1)] - AFTER; };
        const root = p(0); at.push(root[0] - o[0] * 0.02, root[1], root[2] - o[2] * 0.02, 0.019, from); for (let r = 0; r <= R; r++) at.push(...p(r), thick(panel.far[r]), when(panel.far[r]));
        const x = p(R), y = p(Math.max(0, R - 5)), d = unit([x[0] - y[0], x[1] - y[1], x[2] - y[2]]), curl = (rnd() - 0.5) * 1.2; for (let k = 1; k <= 8; k++) { const v = past * k / 8; at.push(x[0] + d[0] * v, x[1] + d[1] * v + curl * v * v, x[2] + d[2] * v + 0.8 * curl * v * v, thick(panel.far[R] + v), when(panel.far[R] + v)); } strands.push({ at: Float32Array.from(at), clear: 0.75 });
        // (and what lives in it goes out into each rib, ever finer: from beside its foot, and a little nearer to the middle, where it is older, so that it leaves as a twig leaves its stem, and no two of them from the same place)
        const beside = (u: number): V3 => { const q = along(e.up > 0 ? u : 1 - u); return wall(q, 0, 0.10 * Math.sin(q.y * 5.7 + way[1])); }, foot = mix(0.06, 0.94, c / (cols - 1)), c1 = beside(foot), older = !ring && c1[1] < 0 ? -0.45 : 1, c0 = beside(clamp(foot + (e.up > 0 ? -1 : 1) * older * 0.055 / Math.max(0.055, Math.abs(along(0).y - along(1).y)))), vein: number[] = []; for (let k = 0; k <= 6; k++) { const f = k / 6; vein.push(...[0, 1, 2].map((q) => (1 - f) ** 2 * c0[q] + 2 * f * (1 - f) * c1[q] + f * f * root[q]), mix(0.0085, 0.0060, f), from + 0.4 * f); } for (let r = 1; r <= R; r++) { const v = panel.far[r] / (0.72 * panel.far[R]); if (v > 1) break; vein.push(...p(r), Math.min(0.0060, thick(panel.far[r]) * 0.55) * (1 - v) ** 0.7 + 0.0007, when(panel.far[r]) + 0.6); } soft.push({ at: Float32Array.from(vein) });
      }
    }
  }
  return { strands, hollows, panels, soft, line, across, thorns, asOne: true, held: true, fine: [0.0115, 0.0085], flesh: 0.0125, melts: 0.0095 };
}
