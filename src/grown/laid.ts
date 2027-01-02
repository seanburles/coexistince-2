// The seven ways that a body can grow.
//
// Water does seven things at the places of this project, and each of them is a way for a body to grow. They are unlike one another from the
// first days on, and not only when they are done:
//
//   rooms     the sea rises and falls, and its floor with it   it winds outward in a spiral, chamber after chamber (coiled.ts): the higher that stood, the wider the chamber, and the further it moved, the wider the spiral opens
//   mantle    the water is warmer than the air                 thin sheets grow out of two bars of bone (folded.ts): the warmer it was, the longer each row of them than the one before, so they fold
//   waist     the river stands high or low                     it is streams that part and meet, as a river is (branched.ts): the higher that stood, the further they ran that day, and the wider they opened
//   basket    rain falls, and runs off again                   it is knotted as a net, one knot after another (netted.ts): the more it rained, the wider the meshes and the broader the body
//   shield    it dries, and leaves pools                       it is foam that has set (foamed.ts): the more ground its pools cover, the fewer and larger its bubbles, and where a large one lay they have burst
//   slit      it is frozen shut, and leaks                     it cracks as ice does (cracked.ts): what lives in it runs outward as lightning runs, and the larger the stain, the more often that forks
//   ledges    a shore draws back, or comes                     it twists (twisted.ts): the further the shore moved in a day, the further its ridges turn there, and the larger the flakes of salt that set on them
//
// `own` is that reading by the day, from nothing to one. How each of them grows stands in the file that is named beside it. (`Laid`, as a kind of these
// is called in the code, is from when all of them lay on their side, tail to the left. Of the seven only the last still does.)
//
// What stands below is how they grew before that, until the end of December 2026: each as one skin of cells, laid along a trunk (trunk.ts), with a wall
// of its own (walls.ts) and what lives in it in lobes (within.ts). It is kept, and nothing on the site is grown by it any more.

import { chance as dealt, clamp, mix, ownWander, smooth } from './sim.ts';
import { alongWall, buds, onSheet, opened, OPENS, SLICE, spot, sunk, trunkOf } from './trunk.ts';
import type { Build, Mouth, Now, Plan, Start } from './plans.ts';

export const LAID = ['rooms', 'mantle', 'waist', 'basket', 'shield', 'slit', 'ledges'] as const;
export type Laid = (typeof LAID)[number];
/** those whose wall is a shell, closed from the first */
export const SHELLS: ReadonlySet<Laid> = new Set(['shield', 'slit', 'ledges']);

/** how long a body is that has all the days of its month (of a shield, how high it is; of a shell that winds, how far its last turn lies from the middle of it; and of rooms, how large they are against one another); and how far apart its slices are kept */
const LONG: Record<Laid, number> = { rooms: 1, mantle: 1.85, waist: 1.80, basket: 1.50, shield: 0.27, slit: 1.95, ledges: 0.66 }, EVERY: Record<Laid, number> = { rooms: 0.018, mantle: 0.020, waist: 0.020, basket: 0.020, shield: 0.005, slit: 0.020, ledges: 0.018 };
/** how a shell winds: how many turns it makes, how many times larger each is than the one before it, how broad it is for how far out it lies, and how much less it hurries the larger it is */
const WINDS = { turns: 1.70, grows: 2.60, tube: 0.375, eases: 0.40 };
/** how far a pod is curled up to either side of its middle; how far each room lies off to the side of the one before it; and a whole turn parted in the golden ratio, by which they go round, as leaves do on a stem */
const CURLED = 66 * Math.PI / 180, ASIDE = 47 * Math.PI / 180, GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** how much broader it lays its days while it is fed by another, and how much slimmer while it gives; and how much longer or shorter the arms are that it puts out then */
const FED = 0.24, REACH = 0.30;
/** in how many days a room is blown up; and after how many a small one is added, if the water has not risen again */
const BLOWN = 3.4, WAITS = 5.8;

/** between which heights the arms of each kind leave it, in degrees up from its side */
const TILTS: Record<Laid, [number, number]> = { rooms: [-34, 15], mantle: [-42, 54], waist: [-52, 62], basket: [-38, 44], shield: [-66, 66], slit: [8, 24], ledges: [52, 52] };
/** how soon its outline has gone most of the way to that of its day, in parts of a day: at once where the water leaves an edge, and slowly where it dries, or where it breathes. What is drawn in faster than that the skin could not follow, and it would hang there like a tent */
const SOON: Record<Laid, number> = { rooms: 0.05, mantle: 0.40, waist: 0.40, basket: 0.40, shield: 1.10, slit: 0.40, ledges: 0.50 };
/** for how many days it is quite soft behind its living end, and after how many it has set (a pod not before it has opened); and how much sooner than others it does */
const SOFT: Record<Laid, [number, number]> = { rooms: [0.9, 2.8], mantle: [1.6, 4.6], waist: [1.4, 4.2], basket: [1.6, 4.6], shield: [1.0, 2.8], slit: [4.6, 6.8], ledges: [0.7, 2.0] }, SETS: Record<Laid, number> = { rooms: 1.5, mantle: 1, waist: 1, basket: 1, shield: 1.7, slit: 1.8, ledges: 2.2 };
/** so close together, in days of growth, two spines would be one */
const BESIDE = 2.2;
/** so much has to fall on a day for that to be one of heavy rain, in mm; so many spines a crown has at the most, and so much of its rim there has to be for each; how many days before the end that begins, and how much faster than an arm its spines grow */
export const HEAVY = 10;
const CROWN = 14, APIECE = 0.200, BEFORE = 5.2, QUICK = 1.25;
/** an arm: the slice it leaves, how far it is turned up toward the back, which way it sets out and which way it ends (from straight out, toward the front, in degrees), how long and how thick it is */
interface Limb { day: number; tilt: number; from: number; to: number; long: number; thick: number; /** on which side it is the longer, from -1 to 1; and the only side it is on */ side?: number; only?: number; /** how far a second pair is turned up that a maker wants behind it, where that is not plain */ more?: number; /** what chance has in it: dealt when it is due, so that it is the same whatever else is moved */ lots?: number[] }
/** a room: its middle, how large it is, which way it is entered and which way it is left, how far from its middle the one and the other lie, on which day it was begun and in how many it is blown */
interface Room { c: number[]; R: number; from: number[]; to: number[]; s0: number; s1: number; day: number; days: number; armed?: boolean }

const unit = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** How the basins of a pool lie together: by basin where its middle is and how wide it is to its rim, all of them within a circle of one. Each has the golden part of the ground of the one before it, and lies against the last two: so no two of them are alike, or they would look out like a pair of eyes */
const BASINS = [2, 3, 4, 5].map((many) => {
  const RIM = 0.10, r = Array.from({ length: many }, (_, k) => 0.618034 ** (k / 2)), at: number[][] = [[0, 0], [r[0] + r[1] + RIM, 0]];
  for (let k = 2; k < many; k++) { const [p, q] = [at[k - 2], at[k - 1]], a = r[k - 2] + r[k] + RIM, b = r[k - 1] + r[k] + RIM, dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), u = (a * a - b * b + d * d) / (2 * d), v = Math.sqrt(Math.max(0, a * a - u * u)) * (k % 2 ? -1 : 1); at.push([p[0] + (dx * u - dy * v) / d, p[1] + (dy * u + dx * v) / d]); }
  // (the smallest circle about them all, near enough)
  const c = [0, 0]; let R = 9; for (let turn = 0; turn < 400; turn++) { let far = 0, k = 0; at.forEach((o, i) => { const d = Math.hypot(o[0] - c[0], o[1] - c[1]) + r[i]; if (d > far) { far = d; k = i; } }); R = far; const l = Math.hypot(at[k][0] - c[0], at[k][1] - c[1]) || 1; for (let i = 0; i < 2; i++) c[i] += (at[k][i] - c[i]) / l * 0.4 / (turn + 2); }
  return at.map((o, i) => [(o[0] - c[0]) / R, (o[1] - c[1]) / R, r[i] / R]);
});

export function lying(b: Build, chance: () => number, days: number): Plan {
  const kind = b.kind, hand = b.by ?? {}, large = mix(0.9, 1.1, b.size), part = b.part ?? 1, long = LONG[kind] * large * part * 2 ** (0.42 * (hand.tall ?? 0)), broad = (1 + 0.30 * (hand.full ?? 0)) * (kind === 'rooms' || kind === 'ledges' ? 1 : part ** (kind === 'shield' ? 1 : 0.75)), a = long / days, every = EVERY[kind], T = trunkOf(kind), told: number[] = [], wander = ownWander(b.lot);
  const p: Plan = { front: [0, 0, 0], wide: 0.09, axis: [0, 1, 0], trunk: T, balls: [], mouths: [], close: 0.86, begins: { rooms: 0.70, mantle: 0.55, waist: 0.66, basket: 0.75, shield: 0.62, slit: 0.60, ledges: 0.42 }[kind], sets: SETS[kind], even: SHELLS.has(b.wall ?? kind) ? 0.85 : (b.wall ?? kind) === 'rooms' ? 0.60 : 0, step, grain, sticks, girth, tender, bore, push };
  let time = 0, w = 0.085, h = 0.075, fin = 0, wave = chance() * 6, stood = NaN, level = 0.5, since = 99, fed = 0, high = 0, low = 0, rising = true, lean = 0, tip = 0, near = 0, last = -9, legs = 0, asked = 0, wets = 0, turns = 0, widest = 0; const crowned: number[] = [], full: number[] = [], filled = new Set<string>(), rains = dealt((b.lot ?? 0) * 31 + 7); const due: Limb[] = [], turn = chance() * 2 * Math.PI;
  // (a basket has its mouth at its living end, and so has a shell that winds)
  const mouth: Mouth | null = kind === 'basket' || kind === 'ledges' ? { at: [0, 0, 0], way: [0, 1, 0], wide: 0, day: kind === 'basket' ? 3 : 1.6 } : null; if (mouth) p.mouths.push(mouth);
  // (pools that lie side by side share one spine, as large as all of them together: it stands where the largest of them lies. Each on its own would raise one so close to the next that they would grow into a bundle)
  const pools: number[][] = []; for (const [place, side, size] of b.marks ?? []) { const lead = pools.findLast((q) => q[3] > 0); if (lead && (place - lead[4]) * (days - 8) < BESIDE) { const all = Math.hypot(lead[3], size); if (size > lead[2]) { pools.push([place, side, size, all, lead[4], lead[5] + 1]); lead[3] = 0; } else { lead[3] = all; lead[5]++; pools.push([place, side, size, 0, 0, 0]); } } else pools.push([place, side, size, size, place, 1]); }
  /**
   * An arm is due. How it comes out is the doing of its place, and of the day it sets out on. Where it is warm arms are long and thin, and where it is cold short and stout, as
   * those of all animals are (Allen's rule). Rain lets it grow longer; and the harder the wind blows, the further it is bent.
   * A maker can have fewer of them, or a second pair behind some: which ones is dealt once and for all, so that with every step of the slider there is one less or one more, and the rest stay as they are
   */
  const limb = (n: Now, l: Limb, extra = false) => {
    const lot = (asked++ * 0.618034 + 0.37) % 1, lots = [0, 0, 0, 0, 0, 0].map(chance), more = hand.arms ?? 0; if (extra ? lot >= more : lot < -0.92 * more) return;
    const wind = n.day.wind - 0.5, bent = l.to - l.from, way = { ...l, to: l.to + clamp(0.34 * bent, -34, 34) * wind, from: l.from - clamp(0.14 * bent, -14, 14) * wind, long: l.long * part ** 0.7 * (1 + REACH * fed) * mix(0.76, 1.24, b.slender) * mix(0.84, 1.18, clamp(n.day.wet)), thick: l.thick * part ** 0.35 * mix(1.24, 0.84, b.slender), side: clamp((l.side ?? 0) + 0.45 * clamp(n.wx, -1, 1), -1, 1), lots };
    due.push(way); if (extra || more <= 0 || lot >= more) return;
    // (The feet of a basket stand far apart already, over its back and under its belly: there is room for one pair more, between them. Of others the second pair stands thirty degrees further up than the first, or further down;
    // but no nearer to its own twin, over the back or under the belly, than to the first: arms that grow side by side would grow into one another. All those of a mantle leave it at its tail, so these are spread wider behind it)
    const up = Math.abs(l.tilt), next = l.more ?? (l.tilt < 0 ? -1 : 1) * (l.only ? up + 30 : Math.min(up + 30, (180 + up) / 3));
    if (kind !== 'basket' || l.tilt < 0) due.push({ ...way, day: l.day + (kind === 'mantle' ? 0.2 : 1.3), tilt: kind === 'basket' ? 3 : next, to: way.to + (kind === 'mantle' ? 34 : 0), long: 0.74 * way.long, thick: 0.86 * way.thick, lots: lots.map((v) => 1 - v) });
  };
  /** And such as only a maker can ask for, on bodies whose days gave them few or none. What chance has in these is their own, so nothing else is dealt differently for them */
  const spare = (k: number, l: Limb) => { if ((k * 0.618034 + 0.37) % 1 < (hand.arms ?? 0)) due.push({ ...l, lots: [0, 1, 2, 3, 4, 5].map((q) => (q * 0.7548777 + k * 0.5698403 + 0.21) % 1) }); };

  // --- where it goes ---
  // (a shell that winds: how much larger it is than at first, when so much of its days are gone; and how far round it has come by then. The same line as that of a shell in the sea: each turn so many times larger than the last)
  const wound = WINDS.turns * part ** 0.4 * 2 ** (0.40 * (hand.curl ?? 0)), times = WINDS.grows ** wound, ease = 1 / (1 - WINDS.eases), larger = (u: number) => (1 + (times ** (1 / ease) - 1) * u) ** ease, round = (u: number) => 2 * Math.PI * Math.log(larger(u)) / Math.log(WINDS.grows), far = (u: number) => long * larger(u) / times;
  // (a row of rooms)
  const rooms: Room[] = [], waiting: number[] = [], aside = ASIDE + 0.30 * (hand.curl ?? 0), heads = (k: number) => { const f = turn + k * GOLDEN; return unit([Math.sin(aside) * Math.cos(f) + 0.8 * lean, Math.cos(aside), Math.sin(aside) * Math.sin(f) + 0.8 * tip]); };
  const inRoom = (o: Room, s: number) => { const R = Math.max(o.s0, o.s1) * 1.0005, f = clamp((Math.asin(clamp(s / o.R, -1, 1)) + Math.asin(o.s0 / o.R)) / (Math.asin(o.s1 / o.R) + Math.asin(o.s0 / o.R))), x = unit([0, 1, 2].map((c) => mix(o.from[c], o.to[c], f))); void R; return { x, at: o.c.map((v, c) => v + x[c] * s), r: Math.sqrt(Math.max(1e-5, o.R * o.R - s * s)) }; };
  const nextRoom = (t: number, much: number) => {
    const k = rooms.length, was = rooms[k - 1], R = (0.082 + 0.225 * Math.pow(clamp(much), 1.2)) * mix(0.66, 1.18, clamp(t / days)) * long * broad * (1 + FED * fed), neck = was ? Math.min(0.46 * was.R, 0.80 * R) : 0.42 * R, from = was ? was.to : unit([0.5 * lean, 1, 0.5 * tip]), s0 = Math.sqrt(R * R - neck * neck), base = was ? inRoom(was, was.s1).at : p.front.slice();
    rooms.push({ c: base.map((v, c) => v + from[c] * s0), R, from, to: heads(k), s0, s1: Math.sqrt(1 - 0.46 ** 2) * R, day: t, days: Math.min(BLOWN, Math.max(1.6, days - t)) });
  };

  // --- how broad it is ---
  /** how broad and how high the slice of a day is, and how far its sheets reach */
  const slice = (t: number, n: Now): number[] => outline(t, n).map((v) => v * broad * (kind === 'shield' ? 1 : 1 + FED * n.fed));
  function outline(t: number, n: Now): [number, number, number] {
    const own = n.own, u = t / days;
    const sheets = (much: number) => much * (0.24 + 0.66 * own) * smooth(-1.6, 5.0, t) * mix(1, 0.22, smooth(days - 9 * Math.min(1, days / 31), days + 0.5, t));
    if (kind === 'waist') {
      const g = 5 + 20 * own - t, under = 0.120 + 0.110 * own, over = 0.185, neck = 0.062, r = (g > 0 ? mix(neck, under, smooth(0.2, 5.2, g)) : mix(neck, over, smooth(-0.2, -5.0, g))) * mix(0.75, 1, smooth(-0.5, 3, t)) * mix(1, 0.62, smooth(days - 3, days + 0.5, t)); return [r, r * 0.92, b.wall === 'mantle' ? sheets(0.9) : 0];
    }
    // (a basket is broad where it was wet, and drawn in where that was over; its mouth is narrower than its belly)
    if (kind === 'basket') { const r = (0.165 + 0.265 * own) * mix(0.36, 1, smooth(-0.8, 9, t)) * mix(1, 0.66, smooth(0.55 * days, days, t)); return [r, r * 0.92, 0]; }
    if (kind === 'slit') { const r = mix(0.075, 0.315, Math.sin(Math.PI * clamp(0.07 + 0.88 * u)) ** 1.10) * (0.90 + 0.20 * own); return [r * 0.96, r, 0]; }
    // (A shield is as broad as what has dried by now, and as its pools are: it only ever widens. It is a little longer than it is wide)
    if (kind === 'shield') { const r = 0.61 * large * (0.13 + 0.87 * smooth(-0.05, 0.44, u) ** 0.85) * (b.marks ? 0.62 + 0.44 * own : 0.70 + 0.42 * own) * (1 + FED * n.fed); widest = Math.max(widest, r, 0.085); return [widest * 0.93, widest * 1.06, 0]; }
    if (kind === 'ledges') { const r = WINDS.tube * far(clamp(u)) * (0.90 + 0.26 * (own - 0.5)) * mix(1, 1.10, smooth(days - 1.2, days, t)); return [r * 0.90, r, 0]; }
    const r = mix(0.062, 0.140, Math.sin(Math.PI * clamp(0.06 + 0.86 * u)) ** 1.1); return [r, r * 0.92, sheets(1)];
  }
  /** the slice that was laid on a day */
  const laidOn = (day: number) => { let i = 0, j = T.length / SLICE - 1; while (j - i > 1) { const m = (i + j) >> 1; if (T[m * SLICE + 5] <= day) i = m; else j = m; } return Math.abs(T[j * SLICE + 5] - day) < Math.abs(T[i * SLICE + 5] - day) ? j : i; };
  /** where the slice of a day is, and how it lies: its middle, the way it goes, the way to the right and the way up */
  const lies = (day: number) => { const i = laidOn(day) * SLICE, c = [T[i], T[i + 1], T[i + 2]], s = spot(T, c[0], c[1], c[2]); return { c, e: s.e.slice(), n: s.n.slice(), x: s.a.slice() }; };

  // --- what stands out of it ---
  /** How far up from its side an arm stands, in degrees. A maker can have all of them point up, or down: they turn together then and keep their distance, for two that lie in one plane would grow into one another; and none goes so far that the two of a pair meet over its back, or under its belly */
  const aimed = (tilt: number): number => {
    if (kind === 'rooms' || kind === 'shield') return tilt;
    const much = hand.hang ?? 0, [lo, hi] = TILTS[kind], near = hi - lo > 60 ? 0.45 : 1, full = much < 0 ? Math.min(66, hi + 55) - (hi - tilt) * near : Math.max(-66, lo - 55) + (tilt - lo) * near; return much ? clamp(mix(tilt, full, Math.min(1.2, Math.abs(much))), Math.min(tilt, -70), Math.max(tilt, 70)) : tilt;
  };
  /** (those of a shield, and of rooms, that have no up and down to turn to, rise from it the more steeply instead, or lie the flatter) */
  const leaning = kind === 'rooms' || kind === 'shield' ? -34 * (hand.hang ?? 0) : 0;
  const pair = (l: Limb): Start[] => {
    const { c, e, n, x } = lies(l.day), up = aimed(l.tilt) * Math.PI / 180, curl = hand.curl ?? 0, end = (curl < 0 ? mix(l.to, l.from, -0.9 * curl) : l.to + 75 * curl * Math.sign(l.to - l.from)) + leaning, lots = l.lots!;
    return (l.only ? [l.only] : [1, -1]).map((side, i) => {
      const o = [0, 1, 2].map((q) => e[q] * side * Math.cos(up) + n[q] * Math.sin(up)), f = (l.from + leaning + 9 * (lots[i * 3] - 0.5)) * Math.PI / 180, to = (end + 16 * (lots[i * 3 + 1] - 0.5)) * Math.PI / 180;
      return { u: [0, 1, 2].map((q) => o[q] * Math.cos(f) + x[q] * Math.sin(f)), from: c, long: l.long * 2 ** (0.75 * (hand.long ?? 0)) * mix(0.90, 1.10, lots[i * 3 + 2]) * (1 + 0.45 * side * (l.side ?? 0)) * (1 + 0.42 * side * clamp(near, -1, 1)), arm: { thick: l.thick, out: o, along: x, from: f, to } };
    });
  };
  /** the crown of a basket: spines round its mouth, that lean out and turn forward, one for every heavy rain so far, as long as there is room for them. The first stand evenly all round it, and one that comes later where the widest gap is. (A maker can have more of them, up to as many as there is room for, or fewer) */
  const crown = (n: Now): Start[] => {
    const { c, e, n: v, x } = lies(n.t - 0.4), more = hand.arms ?? 0, room = 2 * Math.PI * Math.max(w, h) / APIECE, most = Math.min(CROWN, room), many = Math.round(clamp(more > 0 ? mix(wets, Math.max(wets, most), more) : wets * 2 ** (0.9 * more), 0, Math.max(crowned.length, most))), first = crowned.length, all = 2 * Math.PI;
    return Array.from({ length: Math.max(0, many - first) }, (_, i) => {
      let f = turn + all * (i + 0.2 * (chance() - 0.5)) / Math.max(1, many); if (first) { const at = crowned.map((v) => ((v % all) + all) % all).sort((a, b) => a - b), gaps = at.map((v, k) => (at[(k + 1) % at.length] - v + all) % all || all), k = gaps.indexOf(Math.max(...gaps)); f = at[k] + gaps[k] / 2; } crowned.push(f);
      const o = [0, 1, 2].map((q) => e[q] * Math.cos(f) + v[q] * Math.sin(f)), from = 20 * Math.PI / 180, to = (mix(66, 84, chance()) - 40 * (hand.hang ?? 0) + 30 * (hand.curl ?? 0)) * Math.PI / 180;
      return { u: [0, 1, 2].map((q) => o[q] * Math.cos(from) + x[q] * Math.sin(from)), from: c, long: mix(0.30, 0.52, chance()) * mix(0.76, 1.24, b.slender) * 2 ** (0.75 * (hand.long ?? 0)), arm: { thick: 0.028 * mix(1.20, 0.90, b.slender), out: o, along: x, from, to, pace: QUICK } };
    });
  };
  /** Where a place on the wall is that is just being laid, so far round it (from its right side up over its back), and which way is out from there */
  const onRim = (f: number): { at: number[]; way: number[] } => {
    const s = spot(T, p.front[0], p.front[1], p.front[2]), low = Math.sin(f) < 0 ? T.belly : 1, x = Math.cos(f), y = Math.sin(f), n0 = [0, 1, 2].map((i) => s.e[i] * x / w + s.n[i] * y / (h * low)), l = Math.hypot(...n0), slope = kind === 'shield' ? 1.15 : 0;
    return { at: [0, 1, 2].map((i) => p.front[i] + s.e[i] * x * w + s.n[i] * y * h * low), way: unit(n0.map((v, i) => v / l - s.a[i] * slope)) };
  };

  function step(n: Now): Start[] {
    const { t, dt } = n, starts: Start[] = [], u = t / days; time = t; fed = n.fed;
    // (whether a moment has just come: once, and only once, whatever is lost in the adding up of many small steps)
    const comes = (day: number) => t >= day - 1e-6 && t - dt < day - 1e-6, dawn = comes(Math.round(t)), own = n.own;
    // (the wind bends it the way it blows, and it leans toward another that draws it, or away from it; and it is a little arched, as whatever lies on the ground is)
    lean += (n.wx * 0.062 * (b.wind ?? 1) + n.px * 0.062 - lean * 0.10) * dt; tip += (n.wz * 0.036 * (b.wind ?? 1) + n.pz * 0.03 - tip * 0.10) * dt; near += (n.px - near) * 0.35 * dt;
    // (water that has risen, and begins to fall)
    let crest = -1; if (rising) { if (own > high) high = own; else if (own < high - 0.05 && t > 1) { rising = false; crest = high; low = own; } } else if (own < low) low = own; else if (own > low + 0.05) { rising = true; high = own; }

    // --- it goes on ---
    if (kind === 'rooms') {
      if (crest >= 0) waiting.push(crest); let o = rooms[rooms.length - 1]; if (!o) { nextRoom(0, own); o = rooms[0]; }
      if (t >= o.day + o.days && days - t > 1.9 && (waiting.length || t - o.day > WAITS)) { nextRoom(t, waiting.length ? Math.max(...waiting) : own); waiting.length = 0; o = rooms[rooms.length - 1]; }
      const q = clamp((t + dt - o.day) / o.days), s = mix(-o.s0, o.s1, q), { x, at, r } = inRoom(o, s); p.front = at; p.axis = x; w = h = r;
    } else {
      if (kind === 'ledges') { const f = round(clamp(u)), g = round(clamp((t + dt) / days)); p.axis = unit([0.42 * lean, Math.cos((f + g) / 2), -Math.sin((f + g) / 2)]); for (let c = 0; c < 3; c++) p.front[c] += p.axis[c] * (g - f) * far(clamp(u)); }
      else if (kind === 'slit') { const f = mix(-1, 1, clamp(u)) * CURLED * clamp(0.75 + 0.25 * (b.arch ?? 1), 0.6, 1.3) * (1 + 0.35 * (hand.curl ?? 0)); p.axis = unit([0.8 * lean, Math.cos(f), -Math.sin(f)]); for (let c = 0; c < 3; c++) p.front[c] += p.axis[c] * a * smooth(-0.2, 0.5, t) * dt; }
      else if (kind === 'shield') { /* (its slices all lie level; and it is drawn up in the middle, the more steeply the further out) */ }
      else { p.axis = unit([lean, 1, tip + 0.34 * (b.arch ?? 1) * (0.5 - u)]); const go = a * smooth(-0.2, 0.5, t) * dt; for (let c = 0; c < 3; c++) p.front[c] += p.axis[c] * go; }
      const [w1, h1, f1] = slice(t, n), k = 1 - Math.exp(-dt / SOON[kind]), was = h; w += (w1 - w) * k; h += (h1 - h) * k; fin += (f1 - fin) * (1 - Math.exp(-dt * 1.2));
      if (kind === 'shield') { const R = 0.62 * large * broad, dr = Math.max(0, h - was); p.axis = [0, 1, 0]; p.front[1] += long * 1.45 * Math.pow(clamp(h / R, 0.02, 1.2), 0.45) * dr / R + 0.0016 * dt; p.front[2] += 0.15 * dr; p.front[0] += 0.25 * lean * dr; }
    }
    const o = T.length - SLICE; if (o < 0 || Math.hypot(p.front[0] - T[o], p.front[1] - T[o + 1], p.front[2] - T[o + 2]) >= every) {
      T.push(p.front[0], p.front[1], p.front[2], w, h, t, ...(T.faces ? [p.axis[0], p.axis[2]] : [fin, (0.050 + 0.120 * own) * smooth(0.02, 0.16, fin) * Math.sin(wave)])); told.push(own); p.balls.push([...p.front, kind === 'shield' ? Math.min(0.12, 0.8 * w) : 0.84 * Math.min(w, h), t]); full.push(w, h);
    }
    // (a pod is narrow where it has just come to be, and opens behind that)
    if (buds(kind)) for (let i = T.length / SLICE - 1; i >= 0 && t - T[i * SLICE + 5] < OPENS + 1; i--) { const q = i * SLICE, age = t - T[q + 5]; T[q + 3] = opened(full[2 * i], age); T[q + 4] = opened(full[2 * i + 1], age); p.balls[i][3] = 0.84 * Math.min(T[q + 3], T[q + 4]); }
    p.wide = Math.max(0.02, (buds(kind) ? opened(Math.max(w, h), 0) : Math.max(w, h)) + (kind === 'mantle' ? 0.25 * fin : 0) - 0.045);

    // --- what the day begins on it ---
    // (a mantle folds the more often and the higher, the warmer its water is than the air)
    wave += (0.80 + 1.7 * own) * 2 * Math.PI / 7 * dt;
    // (Two pairs of long thin arms trail behind it, one from its back and one from its belly, as long as the water was warm against the air when they set out. They leave it at its tail: further on the mantle is in their way)
    if (kind === 'mantle') { if (comes(1.2)) limb(n, { day: t - 0.4, tilt: 54, from: -34, to: -116, long: 0.58 + 0.56 * own, thick: 0.032, side: 0.3 }); if (comes(2.0)) limb(n, { day: t - 0.4, tilt: -42, from: -30, to: -100, long: 0.46 + 0.50 * own, thick: 0.030, side: -0.25 }); }
    // (a basket stands on four feet, that are the first of it. It counts the days of heavy rain, and at the end there is a spine in its crown for each)
    if (kind === 'basket') {
      if (dawn) wets += n.day.hard ?? 0;
      if (comes(1.0)) limb(n, { day: t - 0.4, tilt: -38, from: -30, to: -52, long: 0.40, thick: 0.040 }); if (comes(1.6)) limb(n, { day: t - 0.4, tilt: 44, from: -26, to: -50, long: 0.36, thick: 0.038 });
      if (comes(days - BEFORE) || (dawn && t > days - BEFORE && t < days - 2.4)) starts.push(...crown(n));
    }
    if (mouth) { const r = Math.max(w, h), out = kind === 'basket' ? 0.78 : 0.50; mouth.at = p.front.map((v, c) => v + p.axis[c] * out * r); mouth.way = p.axis.slice(); mouth.wide = (kind === 'basket' ? 0.80 : 0.76) * r; }
    // (every pool raises a spine, and they stand all round it, as the thorns of an urchin do: up from the plates, and out. The larger the pool, the longer)
    if (kind === 'shield') pools.forEach(([place, side, , all, , count], g) => {
      if (!all) return; const much = Math.sqrt(all), day = 2.6 + place * (days - 8), f = turn + g * GOLDEN; if (comes(day)) limb(n, { day: t - 0.2, tilt: 66 * (2 * ((g * 0.618034 + 0.31) % 1) - 1), from: -54, to: 4, long: 0.18 + 0.62 * much, thick: 0.026 + 0.026 * much, side, ...(much < 0.48 && Math.abs(side) > 0.12 ? { only: Math.sign(side) } : {}) });
      // (And it stands open in the crust where they lay: not as one round hole, but as such pools do, in basins with a thin rim between them. The larger they were, the more of these. Each opens as the rim of the shield comes past it)
      const lie = BASINS[Math.round(3 * much)], R = 0.045 + 0.135 * much, at = 0.30 + 0.26 * place; if (T.length) lie.forEach(([x0, y0, r0], k) => {
        const key = `${g}.${k}`, off = at * large + R * y0; if (filled.has(key) || t < 2 || h < off) return; filled.add(key); const q = onRim(f + R * x0 / Math.max(0.12, off)); p.mouths.push({ ...q, wide: r0 * R, day: t + 0.8, along: p.axis.slice(), longer: 1, ...(k ? { lesser: true } : { pools: count }) }); });
    });
    // (where nobody measures any pools, every rain on the dry ground has left one, and that has dried again)
    if (kind === 'shield' && !b.marks && dawn && (n.day.mm ?? 0) >= 1 && t > 1.6 && t < days - 3 && t - last > BESIDE) { last = t; const much = Math.sqrt(clamp((n.day.mm ?? 0) / 20)); limb(n, { day: t - 0.2, tilt: 66 * (2 * ((legs++ * 0.618034 + 0.31) % 1) - 1), from: -54, to: 4, long: 0.20 + 0.48 * much, thick: 0.026 + 0.022 * much }); }
    [3, 7, 12, 18].forEach((day, k) => {
      if (!comes(day)) return; const at = t - 0.4;
      if (kind === 'slit') spare(k, { day: at, tilt: 24, from: 6, to: 44, long: 0.32, thick: 0.034 }); else if (kind === 'rooms') spare(k, { day: at, tilt: 66, from: 16, to: 96, long: 0.40, thick: 0.034 });
      else if (kind === 'shield' && !b.marks) spare(k, { day: at + 0.2, tilt: 66 * (2 * ((k * 0.618034 + 0.62) % 1) - 1), from: -54, to: 4, long: 0.38, thick: 0.034 }); else if (kind === 'ledges') spare(k, { day: at, tilt: 52, from: 8, to: 52, long: 0.26, thick: 0.026 });
    });
    // (water that comes or draws back far in one day drives a thorn out of the back of a shell, on either side)
    since += dt; level += (own - level) * (1 - Math.exp(-dt / 0.6)); if (Number.isNaN(stood)) stood = level = own; if (kind === 'ledges' && dawn) { const moved = Math.abs(own - stood); if (moved > 0.085 && t > 5 && t < days - 2 && since > 1.9) { since = 0; limb(n, { day: t - 0.3, tilt: 52, from: 6, to: 50, long: 0.16 + 0.9 * Math.min(0.3, moved), thick: 0.024 }); } stood = own; }
    if (kind === 'slit') { const wide = own <= 0.01 ? 0 : (0.016 + 0.084 * own) * smooth(0.13, 0.32, u) * smooth(0.90, 0.70, u) * mix(0.86, 1.14, wander(t * 0.45, 3.3, 0.5, 433)); if (wide > 0.008 && T.length && T[T.length - 3] === t) { const s = spot(T, p.front[0], p.front[1], p.front[2]), m = (p.mouths[0] ??= { at: [0, 0, 0], way: [0, 0, 1], wide: 0.2, day: t, line: [], open: [] }), side = 0.06 * w * Math.sin(t * 0.55); m.line!.push(...[0, 1, 2].map((c) => p.front[c] + s.n[c] * h * 0.99 + s.e[c] * side), wide); m.open!.push(t + 1.2); } }
    if (kind === 'slit' && t > 3 && t < days - 1 && dawn && n.day.wind > 0.86 && t - last > 1.5) { last = t; limb(n, { day: t - 0.4, tilt: 8, from: 6, to: 44, long: 0.30, thick: 0.034, only: n.day.wx < 0 ? -1 : 1 }); }
    // (Each room has two arms, once it is round: they leave it where neither the room before it nor the one after it is in their way. The larger it is, the longer)
    if (kind === 'rooms') { const o = rooms[rooms.length - 1], q = (t - o.day) / o.days; if (q > 0.62 && !o.armed && t < days - 2.2) { o.armed = true; const day = mix(o.day, o.day + o.days, 0.5), s = lies(day), f = unit(cross(o.from, o.to)), tilt = Math.atan2(dot(f, s.n), dot(f, s.e)) * 180 / Math.PI, long1 = 0.20 + 2.0 * o.R, thick = 0.022 + 0.085 * o.R; limb(n, { day, tilt, from: -14, to: 54, long: long1, thick, only: 1 }); limb(n, { day, tilt: tilt + 180, from: 6, to: -46, long: 0.86 * long1, thick, only: 1 }); } }
    if (kind === 'waist') {
      const g = 5 + 20 * own - t;
      // (The first three pairs come at once, and stand all round it: it lies on these, and they trail. After them comes one pair after another, for as long as it is under water, and the higher that stands the closer they follow. These float up toward the surface; and each pair lies at another height than the two before it, as legs do that must not touch)
      if (legs < 3) { if (comes(0.6 + 0.7 * legs)) { limb(n, { day: t - 0.3, tilt: [6, 62, -52][legs], more: [-23, 34, -77][legs], from: -36, to: [-104, -128, -84][legs], long: (0.62 + 0.62 * own) * [1, 0.86, 0.92][legs], thick: 0.034 }); legs++; last = t; } }
      else if (g > 1.4 && t > 4.4 && t - last > mix(5.0, 3.6, own)) { last = t; limb(n, { day: t - 0.4, tilt: 17 - 22 * (legs++ % 3), from: -20, to: mix(112, 140, chance()), long: (0.52 + 0.56 * own) * mix(0.80, 1, smooth(3, 9, t)), thick: 0.037 }); }
    }
    // (Rain opens windows in its sides, one at a time, by turns on the one side and on the other as leaves stand on a stem; the first of them where the wind drove it against. The harder it fell, the wider.
    // Two of them at one height would look out like a pair of eyes, and so would a single one toward either end: there are none. A basket is open as it is)
    if (n.day.wet > 0.60 && (n.day.mm ?? 9) > 3 && dawn && t > 0.19 * days && t < 0.80 * days && kind !== 'slit' && kind !== 'basket') {
      const side = turns ? -turns : n.day.wx > 0 ? -1 : 1, shell = kind === 'ledges', wide = 0.975 * mix(0.84, 1.10, rains()) * Math.min((shell ? 0.24 : 0.40) * Math.min(w, h), mix(0.045, 0.105, smooth(0.60, 1, n.day.wet))), th = (34 + 8 * (rains() - 0.5)) * Math.PI / 180, q = onRim(kind === 'shield' ? turn + 1.9 + p.mouths.length * GOLDEN : side > 0 ? th : Math.PI - th), was = p.mouths.at(-1);
      if (p.mouths.every((m) => m === mouth || Math.hypot(...q.at.map((x, i) => x - m.at[i])) > 1.5 * (wide + m.wide) + 0.03) && (!was || was === mouth || kind === 'shield' || (t + 0.8 - was.day) * (kind === 'ledges' ? 0.12 : a) > 1.1 * (wide + was.wide))) { turns = side; p.mouths.push({ ...q, wide, day: t + 0.8, along: spot(T, p.front[0], p.front[1], p.front[2]).a.slice(), longer: kind === 'shield' ? 1 : 1.5 }); }
    }
    for (let i = due.length - 1; i >= 0; i--) if (t >= due[i].day + 0.5) starts.push(...pair(due.splice(i, 1)[0]));
    return starts;
  }

  // --- what the skin asks of it ---
  /** (the skin is drawn tight, and would span a hollow as a tent does: between two rooms, and in the turns of a shell, it clings to what is laid, wherever that is not far off) */
  function push(x: number, y: number, z: number, to: number[]): number { if (!T.length) return -9; const deep = sunk(T, x, y, z, to, time); if (T.wound) to[3] = Math.max(to[3], 0.8 * smooth(0.11, 0.06, -deep)); return deep; }
  /** how soft it is still kept at a place: all round the living end, and for a few days behind that */
  function tender(x: number, y: number, z: number): number { if (!T.length) return 1; const s = spot(T, x, y, z); if (s.past > 0) return 1; const age = time - s.day, out = onSheet(s, time), [from, to] = SOFT[kind]; return Math.max(1 - smooth(from, to, age), out > 0 ? smooth(0.0, 0.25, out) * (1 - smooth(6.0, 7.6, age)) : 0); }
  function sticks(x: number, y: number, z: number, to: number[]): number { if (T.length < 2 * SLICE) { to[0] = to[1] = to[2] = 0; return 0; } const s = spot(T, x, y, z); alongWall(s, to); return s.past > 0 ? 0 : 0.95 * smooth(-0.3, 1.6, time - s.day); }
  function girth(x: number, y: number, z: number): number { if (!T.length) return 0.1; const s = spot(T, x, y, z); return Math.min(s.w, s.h); }
  /** How large its pores may grow at a place, against the others: small along its back and toward its ends, and large at its sides. Those of a basket are large where it was wet, all round, and it is finely woven toward its rim: there they are small and round, or the spines of its crown would slip out between them. And where it is to be a shell they are small everywhere, or its ribs would have no edge */
  const rim = (day: number) => smooth(days - BEFORE - 3.2, days - BEFORE - 0.6, day), wall = b.wall ?? kind;
  function bore(x: number, y: number, z: number): number {
    if (!T.length) return 1; const s = spot(T, x, y, z); if (wall === 'rooms') return 0.70; if (SHELLS.has(wall)) return 0.56;
    const end = 1 - smooth(0, 0.10, Math.min(s.at / (T.length / SLICE), 1 - s.day / days) + 0.02); if (wall === 'basket') return mix(mix(0.72, 1.30, told[Math.min(told.length - 1, Math.round(s.at))]), 0.55, kind === 'basket' ? Math.max(0.8 * end, 0.85 * rim(s.day)) : 0.8 * end);
    const u = Math.abs(s.side) / s.w; if (s.fin > 0.01) { const f = smooth(0.92, 1.12, u); if (f > 0) return mix(1.10, 0.74, f); } const back = s.up > 0 ? 1 - smooth(0.04, 0.30, u) : 0, flank = smooth(0.30, 0.62, u) * (1 - smooth(0.90, 1.05, u));
    return mix(0.80 + 0.45 * flank, 0.46, Math.max(back, 0.8 * end));
  }
  function grain(x: number, y: number, z: number, to: number[]): number { if ((wall !== 'waist' && wall !== 'basket') || !T.length) { to[0] = to[1] = to[2] = 0; return 1; } const s = spot(T, x, y, z); for (let c = 0; c < 3; c++) to[c] = s.a[c]; return mix(1, wall === 'basket' ? mix(2.9, 1.2, kind === 'basket' ? rim(s.day) : 0) : 2.2, b.rows); }
  return p;
}
