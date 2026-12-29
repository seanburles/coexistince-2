// The seven ways that a body can be a month lying on its side.
//
// Water does seven things at the places of this project, and each of them is the outline of one kind of body:
//
//   rooms     the sea rises and falls, and its floor with it   a room for each time that it rose, and a neck for each that it fell
//   mantle    the water is warmer than the air                 a thin sheet along both its sides, in folds, as steam folds over a hot spring
//   waist     the river stands high or low                     a waist where the surface is: below it long arms, above it short ones
//   basket    rain falls, and runs off again                   an open basket of long pores, broad where it was wet, with a crown of spines round its mouth
//   shield    it dries, and leaves pools                       a broad flat shield with a cracked crust, and a spine for every pool (or for every rain that dried again)
//   slit      it is frozen shut, and leaks                     a closed shell, open along its back as far as the stain reached
//   ledges    a shore draws back, or comes                     a shell with a ledge at every shore
//
// `own` is that reading by the day, from nothing to one. A day is told what it is by what has been until then, and never by what comes
// after: so a body can be grown while its month goes by.

import { chance as dealt, clamp, mix, ownWander, smooth, wander, type Day } from './sim.ts';
import { onSheet, opened, OPENS, SLICE, spot, sunk } from './trunk.ts';
import type { Build, Mouth, Now, Plan, Start } from './plans.ts';

export const LAID = ['rooms', 'mantle', 'waist', 'basket', 'shield', 'slit', 'ledges'] as const;
export type Laid = (typeof LAID)[number];

/** how long a body is that has all the days of its month; and how far apart its slices are kept */
const LONG: Record<Laid, number> = { rooms: 1.90, mantle: 1.70, waist: 1.80, basket: 1.50, shield: 1.45, slit: 1.75, ledges: 1.70 }, EVERY = 0.020;

/** between which heights the arms of each kind leave it, in degrees up from its side */
const TILTS: Record<Laid, [number, number]> = { rooms: [-34, 15], mantle: [-42, 54], waist: [-27, 17], basket: [-38, 44], shield: [16, 42], slit: [8, 24], ledges: [12, 12] };
/** how soon its outline has gone most of the way to that of its day, in parts of a day: at once where the water leaves an edge, and slowly where it dries, or where it breathes. What is drawn in faster than that the skin could not follow, and it would hang there like a tent */
const SOON: Record<Laid, number> = { rooms: 0.75, mantle: 0.40, waist: 0.40, basket: 0.40, shield: 1.10, slit: 0.40, ledges: 0.18 };
/** so close together, in days of growth, two spines would be one */
const BESIDE = 2.2;
/** so much has to fall on a day for that to be one of heavy rain, in mm; so many spines a crown has at the most, and so much of its rim there has to be for each; how many days before the end that begins, and how much faster than an arm its spines grow */
export const HEAVY = 10;
const CROWN = 14, APIECE = 0.200, BEFORE = 5.2, QUICK = 1.25;
/** an arm: the slice it leaves, how far it is turned up toward the back, which way it sets out and which way it ends (from straight out, toward the front, in degrees), how long and how thick it is */
interface Limb { day: number; tilt: number; from: number; to: number; long: number; thick: number; /** on which side it is the longer, from -1 to 1; and the only side it is on */ side?: number; only?: number; /** what chance has in it: dealt when it is due, so that it is the same whatever else is moved */ lots?: number[] }

/** How the basins of a pool lie together: by basin where its middle is and how wide it is to its rim, all of them within a circle of one. Each has the golden part of the ground of the one before it, and lies against the last two: so no two of them are alike, or they would look out like a pair of eyes */
const BASINS = [2, 3, 4, 5].map((many) => {
  const RIM = 0.10, r = Array.from({ length: many }, (_, k) => 0.618034 ** (k / 2)), at: number[][] = [[0, 0], [r[0] + r[1] + RIM, 0]];
  for (let k = 2; k < many; k++) { const [p, q] = [at[k - 2], at[k - 1]], a = r[k - 2] + r[k] + RIM, b = r[k - 1] + r[k] + RIM, dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), u = (a * a - b * b + d * d) / (2 * d), v = Math.sqrt(Math.max(0, a * a - u * u)) * (k % 2 ? -1 : 1); at.push([p[0] + (dx * u - dy * v) / d, p[1] + (dy * u + dx * v) / d]); }
  // (the smallest circle about them all, near enough)
  const c = [0, 0]; let R = 9; for (let turn = 0; turn < 400; turn++) { let far = 0, k = 0; at.forEach((o, i) => { const d = Math.hypot(o[0] - c[0], o[1] - c[1]) + r[i]; if (d > far) { far = d; k = i; } }); R = far; const l = Math.hypot(at[k][0] - c[0], at[k][1] - c[1]) || 1; for (let i = 0; i < 2; i++) c[i] += (at[k][i] - c[i]) / l * 0.4 / (turn + 2); }
  return at.map((o, i) => [(o[0] - c[0]) / R, (o[1] - c[1]) / R, r[i] / R]);
});

export function lying(b: Build, chance: () => number, days: number): Plan {
  const kind = b.kind, hand = b.by ?? {}, long = LONG[kind] * mix(0.9, 1.1, b.size) * 2 ** (0.42 * (hand.tall ?? 0)), broad = 1 + 0.30 * (hand.full ?? 0), a = long / days, T: number[] = [], told: number[] = [], wander = ownWander(b.lot);
  const p: Plan = { front: [0, 0, 0], wide: 0.09, axis: [0, 1, 0], trunk: T, balls: [], mouths: [], close: 0.86, begins: 0.75, step, grain, sticks, girth, tender, bore, push };
  let time = 0, w = 0.085, h = 0.075, fin = 0, wave = chance() * 6, stood = NaN, level = 0.5, since = 99, ledge = 0, high = 0, low = 0, rising = true, lean = 0, tip = 0, near = 0, last = -9, taken = -9, asked = 0, legs = 0, wets = 0, turns = 0; const crowned: number[] = [], full: number[] = [], filled = new Set<number>(), rains = dealt((b.lot ?? 0) * 31 + 7); const due: Limb[] = [], turn = chance() * 2 * Math.PI, mouth: Mouth | null = kind === 'basket' ? { at: [0, 0, 0], way: [0, 1, 0], wide: 0, day: 3 } : null; if (mouth) p.mouths.push(mouth);
  // (pools that lie side by side share one spine, as large as all of them together: it stands where the largest of them lies. Each on its own would raise one so close to the next that they would grow into a bundle)
  const pools: number[][] = []; for (const [place, side, size] of b.marks ?? []) { const lead = pools.findLast((q) => q[3] > 0); if (lead && (place - lead[4]) * (days - 8) < BESIDE) { const all = Math.hypot(lead[3], size); if (size > lead[2]) { pools.push([place, side, size, all, lead[4], lead[5] + 1]); lead[3] = 0; } else { lead[3] = all; lead[5]++; pools.push([place, side, size, 0, 0, 0]); } } else pools.push([place, side, size, size, place, 1]); }
  /**
   * An arm is due. How it comes out is the doing of its place, and of the day it sets out on. Where it is warm arms are long and thin, and where it is cold short and stout, as
   * those of all animals are (Allen's rule). Rain lets it grow longer; and the harder the wind blows, the further it is bent.
   * A maker can have fewer of them, or a second pair behind some: which ones is dealt once and for all, so that with every step of the slider there is one less or one more, and the rest stay as they are
   */
  const limb = (n: Now, l: Limb, extra = false) => {
    const lot = (asked++ * 0.618034 + 0.37) % 1, lots = [0, 0, 0, 0, 0, 0].map(chance), more = hand.arms ?? 0; if (extra ? lot >= more : lot < -0.92 * more) return;
    const wind = n.day.wind - 0.5, bent = l.to - l.from, way = { ...l, to: l.to + clamp(0.34 * bent, -34, 34) * wind, from: l.from - clamp(0.14 * bent, -14, 14) * wind, long: l.long * mix(0.76, 1.24, b.slender) * mix(0.84, 1.18, clamp(n.day.wet)), thick: l.thick * mix(1.24, 0.84, b.slender), side: clamp((l.side ?? 0) + 0.45 * clamp(n.wx, -1, 1), -1, 1), lots };
    due.push(way); if (extra || more <= 0 || lot >= more) return;
    // (the feet of a basket stand far apart already, over its back and under its belly: there is room for one pair more, between them)
    if (kind !== 'basket' || l.tilt < 0) due.push({ ...way, day: l.day + (kind === 'mantle' ? 0.2 : 1.3), tilt: kind === 'basket' ? 3 : l.tilt + (l.tilt < 0 ? -30 : 30), long: 0.74 * way.long, thick: 0.86 * way.thick, lots: lots.map((v) => 1 - v) });
  };
  /** And such as only a maker can ask for, on bodies whose days gave them few or none. What chance has in these is their own, so nothing else is dealt differently for them */
  const spare = (k: number, l: Limb) => { if ((k * 0.618034 + 0.37) % 1 < (hand.arms ?? 0)) due.push({ ...l, lots: [0, 1, 2, 3, 4, 5].map((q) => (q * 0.7548777 + k * 0.5698403 + 0.21) % 1) }); };
  /** how far it is drawn in toward its two ends */
  const ends = (t: number) => mix(0.42, 1, smooth(-0.5, 4.5, t)) * mix(1, 0.50, smooth(days - 4, days + 0.5, t));
  /** how broad and how high the slice of a day is, and how far its sheets reach */
  const slice = (t: number, n: Now): number[] => outline(t, n).map((v) => v * broad);
  function outline(t: number, n: Now): [number, number, number] {
    const own = n.own, e = ends(t), u = t / days;
    if (kind === 'rooms') { const r = (0.085 + 0.355 * own ** 1.5) * e; return [r, r * 0.84, 0]; }
    if (kind === 'waist') {
      const g = 5 + 20 * own - t, under = 0.250 + 0.130 * own, over = 0.195, neck = 0.105, r = (g > 0 ? mix(neck, under, smooth(0.2, 4.2, g)) : mix(neck, over, smooth(-0.2, -3.6, g))) * e; return [r, r * mix(0.84, 0.92, smooth(2, 0, Math.abs(g))), 0];
    }
    // (a basket is broad where it was wet, and drawn in where that was over; its mouth is narrower than its belly)
    if (kind === 'basket') { const r = (0.165 + 0.265 * own) * mix(0.36, 1, smooth(-0.8, 9, t)) * mix(1, 0.66, smooth(0.55 * days, days, t)); return [r, r * 0.92, 0]; }
    if (kind === 'slit') { const r = mix(0.10, 0.30, Math.sin(Math.PI * clamp(0.06 + 0.88 * u)) ** 0.8) * (0.92 + 0.16 * own); return [r, r * 0.86, 0]; }
    if (kind === 'shield') {
      // (the ground at Dallol is measured once a month: there the whole of it is as large as its pools. Elsewhere each day spreads as far as it dried)
      if (b.marks) { const r = 0.58 * smooth(-0.20, 0.44, u) * mix(1, 0.34, smooth(0.42, 1, u) ** 1.2) * (0.66 + 0.40 * own); return [Math.max(0.085, r), Math.max(0.075, r * mix(0.74, 0.42, smooth(0.12, 0.34, r))), 0]; }
      const r = (0.13 + 0.56 * own ** 1.25) * smooth(-0.13, 0.27, u) * mix(1, 0.44, smooth(0.70, 1, u) ** 1.2); return [Math.max(0.085, r), Math.max(0.075, r * mix(0.74, 0.42, smooth(0.16, 0.36, r))), 0];
    }
    // (a shell widens evenly from its first day on, and has a rib at every ledge, with a furrow behind it)
    if (kind === 'ledges') {
      const full = clamp(0.24 + 0.62 * ((Number.isNaN(stood) ? own : level) - 0.5), 0.12, 0.40), r = 0.085 + (full - 0.085) * clamp(2.4 * u), lip = ledge * clamp(r / 0.24, 0.42, 1.1) * Math.exp(-(((since - 0.45) / 0.62) ** 2)) * smooth(0.5, 7, t), furrow = 0.17 * r * smooth(0.9, 1.7, since) * smooth(4.4, 1.9, since);
      return [r + lip - furrow, (r + 0.92 * lip - furrow) * 0.88, 0];
    }
    const r = mix(0.095, 0.225, Math.sin(Math.PI * clamp(0.08 + 0.84 * u)) ** 1.1); return [r, r * 0.86, (0.22 + 0.62 * own) * smooth(-1.6, 4.2, t) * mix(1, 0.30, smooth(days - 8, days + 0.5, t))];
  }
  /** where the slice of a day is, and how it lies: its middle, the way it goes, the way to the right and the way up */
  const lies = (day: number) => { const i = Math.min(T.length / SLICE - 1, Math.max(0, Math.round((day * a) / EVERY))) * SLICE, c = [T[i], T[i + 1], T[i + 2]], s = spot(T, c[0], c[1], c[2]); return { c, e: s.e.slice(), n: s.n.slice(), x: s.a.slice() }; };
  /** How far up from its side an arm stands, in degrees. A maker can have all of them point up, or down: they turn together then and keep their distance, for two that lie in one plane would grow into one another; and none goes so far that the two of a pair meet over its back, or under its belly */
  const aimed = (tilt: number): number => {
    const much = hand.hang ?? 0, [lo, hi] = TILTS[kind], near = hi - lo > 60 ? 0.45 : 1, full = much < 0 ? Math.min(66, hi + 55) - (hi - tilt) * near : Math.max(-66, lo - 55) + (tilt - lo) * near; return much ? clamp(mix(tilt, full, Math.min(1.2, Math.abs(much))), Math.min(tilt, -70), Math.max(tilt, 70)) : tilt;
  };
  const pair = (l: Limb): Start[] => {
    const { c, e, n, x } = lies(l.day), up = aimed(l.tilt) * Math.PI / 180, curl = hand.curl ?? 0, end = curl < 0 ? mix(l.to, l.from, -0.9 * curl) : l.to + 75 * curl * Math.sign(l.to - l.from), lots = l.lots!;
    return (l.only ? [l.only] : [1, -1]).map((side, i) => {
      const o = [0, 1, 2].map((q) => e[q] * side * Math.cos(up) + n[q] * Math.sin(up)), f = (l.from + 9 * (lots[i * 3] - 0.5)) * Math.PI / 180, to = (end + 16 * (lots[i * 3 + 1] - 0.5)) * Math.PI / 180;
      return { u: [0, 1, 2].map((q) => o[q] * Math.cos(f) + x[q] * Math.sin(f)), from: c, long: l.long * 2 ** (0.75 * (hand.long ?? 0)) * mix(0.90, 1.10, lots[i * 3 + 2]) * (1 + 0.45 * side * (l.side ?? 0)) * (1 + 0.42 * side * clamp(near, -1, 1)), arm: { thick: l.thick, out: o, along: x, from: f, to } };
    });
  };
  /** the crown of a basket: spines round its mouth, that lean out and turn forward, one for every heavy rain so far, as long as there is room for them. The first stand evenly all round it, and one that comes later where the widest gap is. (A maker can have more of them, or fewer) */
  const crown = (n: Now): Start[] => {
    const { c, e, n: v, x } = lies(n.t - 0.4), more = hand.arms ?? 0, room = 2 * Math.PI * Math.max(w, h) / APIECE, many = Math.round(clamp(wets * 2 ** (0.9 * more) + 5 * Math.max(0, more), 0, Math.max(crowned.length, Math.min(CROWN, room)))), first = crowned.length, all = 2 * Math.PI;
    return Array.from({ length: Math.max(0, many - first) }, (_, i) => {
      let f = turn + all * (i + 0.2 * (chance() - 0.5)) / Math.max(1, many); if (first) { const at = crowned.map((v) => ((v % all) + all) % all).sort((a, b) => a - b), gaps = at.map((v, k) => (at[(k + 1) % at.length] - v + all) % all || all), k = gaps.indexOf(Math.max(...gaps)); f = at[k] + gaps[k] / 2; } crowned.push(f);
      const o = [0, 1, 2].map((q) => e[q] * Math.cos(f) + v[q] * Math.sin(f)), from = 20 * Math.PI / 180, to = (mix(66, 84, chance()) - 40 * (hand.hang ?? 0) + 30 * (hand.curl ?? 0)) * Math.PI / 180;
      return { u: [0, 1, 2].map((q) => o[q] * Math.cos(from) + x[q] * Math.sin(from)), from: c, long: mix(0.30, 0.52, chance()) * mix(0.76, 1.24, b.slender) * 2 ** (0.75 * (hand.long ?? 0)), arm: { thick: 0.028 * mix(1.20, 0.90, b.slender), out: o, along: x, from, to, pace: QUICK } };
    });
  };
  function step(n: Now): Start[] {
    const { t, dt } = n, starts: Start[] = []; time = t;
    // (whether a moment has just come: once, and only once, whatever is lost in the adding up of many small steps)
    const comes = (day: number) => t >= day - 1e-6 && t - dt < day - 1e-6, dawn = comes(Math.round(t));
    // (the wind bends it the way it blows, and it leans toward another that draws it, or away from it; and it is a little arched, as whatever lies on the ground is)
    lean += (n.wx * 0.062 * (b.wind ?? 1) + n.px * 0.062 - lean * 0.10) * dt; tip += (n.wz * 0.036 * (b.wind ?? 1) + n.pz * 0.03 - tip * 0.10) * dt; near += (n.px - near) * 0.35 * dt; { const u = t / days, v = [lean, 1, tip + 0.34 * (b.arch ?? 1) * (0.5 - u)], l = Math.hypot(v[0], v[1], v[2]); p.axis = v.map((q) => q / l); }
    const go = a * smooth(-0.2, 0.5, t) * dt; for (let c = 0; c < 3; c++) p.front[c] += p.axis[c] * go;
    const [w1, h1, f1] = slice(t, n), k = 1 - Math.exp(-dt / SOON[kind]); w += (w1 - w) * k; h += (h1 - h) * k; fin += (f1 - fin) * (1 - Math.exp(-dt * 1.2));
    const o = T.length - SLICE; if (o < 0 || Math.hypot(p.front[0] - T[o], p.front[1] - T[o + 1], p.front[2] - T[o + 2]) >= EVERY) { T.push(p.front[0], p.front[1], p.front[2], w, h, t, fin, (0.045 + 0.105 * n.own) * smooth(0.02, 0.16, fin) * Math.sin(wave)); told.push(n.own); p.balls.push([...p.front, 0.84 * Math.min(w, h), t]); full.push(w, h); }
    // (a shell with ledges is narrow where it has just come to be, and opens behind that)
    if (kind === 'ledges') for (let i = T.length / SLICE - 1; i >= 0 && t - T[i * SLICE + 5] < OPENS + 1; i--) { const q = i * SLICE, age = t - T[q + 5]; T[q + 3] = opened(full[2 * i], age); T[q + 4] = opened(full[2 * i + 1], age); p.balls[i][3] = 0.84 * Math.min(T[q + 3], T[q + 4]); }
    p.wide = Math.max(0.02, (kind === 'ledges' ? opened(Math.max(w, h), 0) : Math.max(w, h)) + 0.9 * fin - 0.045);
    // --- what the day begins on it ---
    const own = n.own;
    // (a mantle folds the more often and the higher, the warmer its water is than the air)
    wave += (0.80 + 1.7 * own) * 2 * Math.PI / 7 * dt;
    // (Two pairs of long thin arms trail behind it, one from its back and one from its belly, as long as the water was warm against the air when they set out. They leave it at its tail: further on the mantle is in their way)
    if (kind === 'mantle') { if (comes(1.2)) limb(n, { day: t - 0.4, tilt: 54, from: -34, to: -116, long: 0.58 + 0.56 * own, thick: 0.032, side: 0.3 }); if (comes(2.0)) limb(n, { day: t - 0.4, tilt: -42, from: -30, to: -100, long: 0.46 + 0.50 * own, thick: 0.030, side: -0.25 }); }
    // (a basket stands on four feet, that are the first of it. It counts the days of heavy rain, and at the end there is a spine in its crown for each)
    if (mouth) {
      if (dawn) wets += n.day.hard ?? 0;
      if (comes(1.0)) limb(n, { day: t - 0.4, tilt: -38, from: -30, to: -52, long: 0.40, thick: 0.040 }); if (comes(1.6)) limb(n, { day: t - 0.4, tilt: 44, from: -26, to: -50, long: 0.36, thick: 0.038 });
      if (comes(days - BEFORE) || (dawn && t > days - BEFORE && t < days - 2.4)) starts.push(...crown(n));
      const r = Math.max(w, h); mouth.at = p.front.map((v, c) => v + p.axis[c] * 0.78 * r); mouth.way = p.axis.slice(); mouth.wide = 0.80 * r;
    }
    // (every pool raises a spine at its own place from north to south, longer on the side it lies on; the larger it is, the longer)
    if (kind === 'shield') pools.forEach(([place, side, , all, , count], g) => {
      if (!all) return; const much = Math.sqrt(all), day = 3.5 + place * (days - 8); if (comes(day)) limb(n, { day: t - 0.4, tilt: 16 + 26 * (1 - much), from: mix(-26, 34, place), to: mix(-34, 44, place), long: 0.20 + 0.72 * much, thick: 0.028 + 0.030 * much, side, ...(much < 0.48 && Math.abs(side) > 0.12 ? { only: Math.sign(side) } : {}) });
      // (And it stands open in the crust where they lay: not as one round hole, but as such pools do, in basins with a thin rim between them. The larger they were, the more of these)
      const lie = BASINS[Math.round(3 * much)], R = Math.min(0.050 + 0.170 * much, 0.56 * w), turned = 6.283 * ((place * 7.7 + all * 3.1) % 1), hand = side < 0 ? -1 : 1; if (T.length) lie.forEach(([x0, y0, r0], k) => {
        const u = R * (x0 * Math.cos(turned) - y0 * Math.sin(turned)) * hand, v = R * (x0 * Math.sin(turned) + y0 * Math.cos(turned)), key = g * 8 + k; if (filled.has(key) || t < day + 0.6 + v / a) return; filled.add(key);
        const s = spot(T, ...(p.front as [number, number, number])), x = clamp(clamp(side, -1, 1) * Math.max(0, 0.66 - R / w) + u / w, -0.82, 0.82), y = Math.sqrt(1 - x * x), n0 = [0, 1, 2].map((i) => s.e[i] * x / w + s.n[i] * y / h), l = Math.hypot(...n0); p.mouths.push({ at: [0, 1, 2].map((i) => p.front[i] + s.e[i] * x * w + s.n[i] * y * h), way: n0.map((v) => v / l), wide: r0 * R, day: t + 0.8, along: s.a.slice(), longer: 1, ...(k ? { lesser: true } : { pools: count }) }); });
    });
    // (where nobody measures any pools, every rain on the dry ground has left one, and that has dried again)
    if (kind === 'shield' && !b.marks && dawn && (n.day.mm ?? 0) >= 1 && t > 3 && t < days - 3 && t - last > BESIDE) { last = t; const u = t / days, much = Math.sqrt(clamp((n.day.mm ?? 0) / 20)); limb(n, { day: t - 0.4, tilt: 16 + 26 * (1 - much), from: mix(-26, 34, u), to: mix(-34, 44, u), long: 0.22 + 0.56 * much, thick: 0.028 + 0.026 * much }); }
    [6, 11, 16, 21].forEach((day, k) => {
      if (!comes(day)) return; const u = day / days, at = t - 0.4;
      if (kind === 'slit') spare(k, { day: at, tilt: 24, from: 6, to: 44, long: 0.32, thick: 0.034 }); else if (kind === 'rooms') spare(k, { day: at, tilt: 66, from: 16, to: 96, long: 0.40, thick: 0.040 });
      else if (kind === 'shield' && !b.marks) spare(k, { day: at + 1, tilt: 34, from: mix(-26, 34, u), to: mix(-34, 44, u), long: 0.40, thick: 0.036 });
    });
    // (water that comes or draws back leaves a ledge at every height that it stood at)
    since += dt; level += (own - level) * (1 - Math.exp(-dt / 0.9)); if (kind === 'ledges') { if (Number.isNaN(stood)) stood = level = own; if (Math.abs(level - stood) > 0.004 + 0.020 * (1 - (2 * stood - 1) ** 2) && t > 2 && t < days - 3 && since > 1.9) { ledge = Math.min(0.125, 0.070 + 1.1 * Math.abs(level - stood)); stood = level; since = 0; if (t > 4.5 && t < days - 2.5) limb(n, { day: t + 0.45, tilt: 12, from: 2, to: 26, long: 0.32, thick: 0.030 }, true); } }
    if (kind === 'slit') { const u = t / days, wide = own <= 0.01 ? 0 : (0.018 + 0.115 * own) * smooth(0.13, 0.32, u) * smooth(0.90, 0.70, u) * mix(0.86, 1.14, wander(t * 0.45, 3.3, 0.5, 433)); if (wide > 0.008 && T.length && T[T.length - 3] === t) { const s = spot(T, ...(p.front as [number, number, number])), m = (p.mouths[0] ??= { at: [0, 0, 0], way: [0, 0, 1], wide: 0.2, day: t, line: [], open: [] }), side = 0.06 * w * Math.sin(t * 0.55); m.line!.push(...[0, 1, 2].map((c) => p.front[c] + s.n[c] * h * 0.99 + s.e[c] * side), wide); m.open!.push(t + 1.2); } }
    if (kind === 'slit' && t > 3 && t < days - 1 && dawn && n.day.wind > 0.86 && t - last > 1.5) { last = t; limb(n, { day: t - 0.4, tilt: 8, from: 6, to: 44, long: 0.30, thick: 0.034, only: n.day.wx < 0 ? -1 : 1 }); }
    if (kind === 'rooms') {
      // (each of the pairs lies at a height of its own, so that none is in the way of the next. A room is known by its having begun to close: then arms go out from where it was widest, a pair to all sides and a pair that reaches back over its neck and one that reaches on over the next, by turns higher and lower, for those of two rooms may be side by side: the larger the room the longer, and no more of them than there is space for beside those of the one before)
      if (rising) { if (own > high) { high = own; last = t; } else if (own < high - 0.05 && t > 3) { rising = false; const rose = high - low; low = own; const free = last - taken, m = (0.20 + 0.62 * high) * mix(0.42, 1, smooth(-7, 2, free)), k = 0.040 + 0.026 * high, far = m * mix(0.76, 1.24, b.slender) / a; if (last > 4 && rose > 0.14) { limb(n, { day: last + 0.4, tilt: 15, from: -10, to: 62, long: m * 1.10, thick: k }); taken = Math.max(taken, last + 0.35 * far); } if (last > 4 && rose > 0.30 && free > 3) limb(n, { day: last - 2.1, tilt: -7, from: -22, to: -150, long: m * 0.94, thick: k }); if (last <= 4 || (high > 0.42 && free > -5)) { const at = Math.max(3.4, last + 2.7); limb(n, { day: at, tilt: legs++ % 2 ? -34 : -12, from: 24, to: 158, long: m, thick: k * 0.94 }); taken = Math.max(taken, at + 0.55 * far); } } }
      else if (own < low) { low = own; } else if (own > low + 0.05) { rising = true; high = own; last = t; }
    }
    if (kind === 'waist') {
      const g = 5 + 20 * own - t;
      // (arms come one pair after another while it is under water, and the higher that stands the closer they follow. They float up toward the surface; and each pair lies at another height than the two before it, as legs do that must not touch)
      if (g > 1.4 && t > 3.6 && t - last > mix(3.7, 2.7, own)) { last = t; limb(n, { day: t - 0.4, tilt: 17 - 22 * (legs++ % 3), from: -28, to: mix(112, 140, chance()), long: (0.50 + 0.50 * own) * mix(0.72, 1, smooth(3, 9, t)), thick: 0.056 }); }
      if (g < -3.2 && t - last > 2.6 && t < days - 1) { last = t; limb(n, { day: t - 0.4, tilt: 10, from: 20, to: 58, long: 0.20, thick: 0.026 }); }
    }
    // (Rain opens windows in its sides, one at a time, by turns on the one side and on the other as leaves stand on a stem; the first of them where the wind drove it against. The harder it fell, the wider.
    // Two of them at one height would look out like a pair of eyes, and so would a single one toward either end: there are none. A basket is open as it is)
    if (n.day.wet > 0.60 && (n.day.mm ?? 9) > 3 && dawn && t > 0.19 * days && t < 0.80 * days && kind !== 'slit' && kind !== 'basket') {
      const side = turns ? -turns : n.day.wx > 0 ? -1 : 1, wide = 0.975 * mix(0.84, 1.10, rains()) * Math.min(0.40 * w, mix(0.045, 0.105, smooth(0.60, 1, n.day.wet))), th = (34 + 8 * (rains() - 0.5)) * Math.PI / 180, c = Math.cos(th), q = Math.sin(th), s = spot(T, ...(p.front as [number, number, number]));
      const at = [0, 1, 2].map((i) => p.front[i] + s.e[i] * side * w * c + s.n[i] * h * q), way = [0, 1, 2].map((i) => s.e[i] * side * c / w + s.n[i] * q / h), l = Math.hypot(...way), was = p.mouths.at(-1);
      if (p.mouths.every((m) => Math.hypot(...at.map((x, i) => x - m.at[i])) > 1.5 * (wide + m.wide) + 0.03) && (!was || (t + 0.8 - was.day) * a > 1.1 * (wide + was.wide))) { turns = side; p.mouths.push({ at, way: way.map((x) => x / l), wide, day: t + 0.8, along: s.a.slice(), longer: 1.5 }); }
    }
    for (let i = due.length - 1; i >= 0; i--) if (t >= due[i].day + 0.5) starts.push(...pair(due.splice(i, 1)[0]));
    return starts;
  }
  /** (the skin is drawn tight, and would span a step as a tent does: on a shell with ledges it clings to that, wherever it is not far off) */
  function push(x: number, y: number, z: number, to: number[]): number { if (!T.length) return -9; const deep = sunk(T, x, y, z, to, time); if (kind === 'ledges') to[3] = Math.max(to[3], 0.8 * smooth(0.11, 0.06, -deep)); return deep; }
  /** how soft it is still kept at a place: all round the living end, and for a few days behind that */
  function tender(x: number, y: number, z: number): number { if (!T.length) return 1; const s = spot(T, x, y, z), behind = (p.front[0] - x) * p.axis[0] + (p.front[1] - y) * p.axis[1] + (p.front[2] - z) * p.axis[2]; if (s.past > 0) return 1; const out = onSheet(s, time), on = kind === 'ledges' ? OPENS - 2.2 : 0; return Math.max(1 - smooth((1.6 + on) * a, (4.6 + on) * a, behind), out > 0 ? smooth(0.0, 0.25, out) * (1 - smooth(5.2, 6.8, time - s.day)) : 0); }
  function sticks(x: number, y: number, z: number, to: number[]): number { if (T.length < 2 * SLICE) { to[0] = to[1] = to[2] = 0; return 0; } const s = spot(T, x, y, z), behind = (p.front[0] - x) * p.axis[0] + (p.front[1] - y) * p.axis[1] + (p.front[2] - z) * p.axis[2]; for (let c = 0; c < 3; c++) to[c] = s.a[c]; return s.past > 0 ? 0 : 0.95 * smooth(-0.02, 0.10, behind); }
  function girth(x: number, y: number, z: number): number { if (!T.length) return 0.1; const s = spot(T, x, y, z); return Math.min(s.w, s.h); }
  /** how large its pores may grow at a place, against the others: small along its back and toward its ends, and large at its sides. Those of a basket are large where it was wet, all round, and it is finely woven toward its rim: there they are small and round, or the spines of its crown would slip out between them */
  const rim = (day: number) => smooth(days - BEFORE - 3.2, days - BEFORE - 0.6, day);
  function bore(x: number, y: number, z: number): number {
    if (!T.length) return 1; const s = spot(T, x, y, z), end = 1 - smooth(0, 0.10, Math.min(s.at / (T.length / SLICE), 1 - s.day / days) + 0.02); if (kind === 'basket') return mix(mix(0.72, 1.30, told[Math.min(told.length - 1, Math.round(s.at))]), 0.55, Math.max(0.8 * end, 0.85 * rim(s.day)));
    const u = Math.abs(s.side) / s.w; if (s.fin > 0.01) { const f = smooth(0.92, 1.12, u); if (f > 0) return mix(1.10, 0.74, f); } const back = s.up > 0 ? 1 - smooth(0.04, 0.30, u) : 0, flank = smooth(0.30, 0.62, u) * (1 - smooth(0.90, 1.05, u));
    return mix(0.80 + 0.45 * flank, 0.46, Math.max(back, 0.8 * end));
  }
  function grain(x: number, y: number, z: number, to: number[]): number { if ((kind !== 'waist' && kind !== 'basket') || !T.length) { to[0] = to[1] = to[2] = 0; return 1; } const s = spot(T, x, y, z); for (let c = 0; c < 3; c++) to[c] = s.a[c]; return mix(1, kind === 'basket' ? mix(2.9, 1.2, rim(s.day)) : 1.9, b.rows); }
  return p;
}

/** The way that dried ground cracks: into plates, no two alike. How far a place is from the nearest crack, as a part of how large a plate is, and whose plate it is on */
function cracked(x: number, y: number, z: number, lot: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const r = dealt(((X + i) * 73856093) ^ ((Y + j) * 19349663) ^ ((Z + k) * 83492791) ^ (lot * 7919)), d = Math.hypot(X + i + r() - x, Y + j + r() - y, Z + k + r() - z); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a;
}

/**
 * How thick its wall is at a place, from clear lace to a closed plate. The cold thickens it, day by day, so that its cold days lie across it as white bands that run
 * forward from its back; along the back there is a ridge, and out on an arm it gets clearer toward the end. And each kind has its own way: a shield is a crust in plates, and light comes
 * through the cracks between them; a shell is closed at its ledges; a basket has no ridge, for it is alike all round; and where a room was blown wide its wall is thin
 */
export function thicknessOf(T: number[], days: Day[], b: Build, bone = 1): (x: number, y: number, z: number) => number {
  // (a maker can have more bone or less of it: then what is neither open nor closed goes the one way or the other, and what is quite open or a plate stays that)
  const lean = 2 ** (-1.25 * Math.log2(bone) / 1.1), much = (v: number) => (lean === 1 ? clamp(v) : clamp(v) ** lean), wander = ownWander(b.lot), n = T.length / SLICE, lip = Float32Array.from({ length: n }, (_, i) => { if (b.kind !== 'ledges') return 0; let s = 0, m = 0; for (let k = Math.max(0, i - 7); k <= Math.min(n - 1, i + 7); k++) { s += T[k * SLICE + 3]; m++; } return smooth(1.02, 1.16, T[i * SLICE + 3] / (s / m)); }), out = [0, 0, 0, 0];
  return (x, y, z) => {
    const s = spot(T, x, y, z), at = s.at, u = Math.abs(s.side) / s.w, back = s.up > 0 ? Math.exp(-((s.side / Math.max(0.03, 0.20 * s.w)) ** 2)) : 0, day = clamp(s.day - 2.4 * Math.min(1.2, u) + 1.1 * (wander(x * 4, y * 4, z * 4, 401) - 0.5), 0, days.length - 1), i = Math.min(days.length - 2, Math.floor(day)), part = smooth(0.2, 0.8, day - i), of = (k: 'cold' | 'moist' | 'own', none: number) => mix(days[i][k] ?? none, days[i + 1][k] ?? none, part), cold = of('cold', 0.5), dry = smooth(0.55, 0.05, of('moist', 0.6)), own = of('own', 0.5), w = wander(x * 5.5, y * 5.5, z * 5.5, 409);
    if (s.fin > 0.01 && u > 0.95) { const f = clamp((Math.abs(s.side) - 0.9 * s.w) / s.fin); const k = Math.min(n - 1, Math.round(at)) * SLICE, fold = T[k + 7] / (0.045 + 0.105 * own); return much(mix(0.16, 1.02, smooth(-0.55, 0.5, fold)) * mix(0.60, 1, smooth(0.0, 0.35, f)) * mix(1, 0.55, smooth(0.80, 1, f)) * mix(0.75, 1.25, w)); }
    const away = Math.max(0, -sunk(T, x, y, z, out)); let all = (0.20 + 0.72 * cold + 0.42 * dry) * mix(0.45, 1.40, smooth(0.2, 0.8, w)) * mix(1.1, 0.72, smooth(0.35, 0.85, u));
    if (b.kind === 'shield') { const lot = b.lot ?? 0, bend = 0.10, X = x + bend * (wander(x * 3, y * 3, z * 3, 421) - 0.5), Y = y + bend * (wander(x * 3, y * 3, z * 3, 431) - 0.5), wide = cracked(X * 2.6, Y * 2.1, z * 2.6, lot), fine = cracked(X * 5.6, Y * 5.6, z * 5.6, lot + 1), open = 0.17 * mix(0.5, 1.5, w); all = mix(all, mix(0.10, (0.74 + 0.26 * Math.max(cold, dry)) * mix(0.50, 1, smooth(0.03, 0.12, fine)), smooth(0.4 * open, open, wide)), 0.35 + 0.65 * dry); }
    else if (b.kind === 'basket') all = (0.10 + 0.42 * cold + 0.38 * (1 - own)) * mix(0.5, 1.4, smooth(0.2, 0.8, w));
    else if (b.kind === 'ledges') { const l = lip[Math.min(n - 1, Math.round(at))]; all = Math.max(0.95 * back, l, all * 0.92); }
    else all = Math.max(0.95 * back, all * (b.kind === 'rooms' ? mix(1.30, 0.70, own) : 1));
    return much(all) * Math.exp(-Math.min(9, away) / 0.30);
  };
}
