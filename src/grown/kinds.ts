// Which of the seven kinds a body is, and what it is like in that.
//
// It is decided by what the water does at its place in its month. Seven readings are set against one another, each on the same measure for
// the whole world, and each speaks for one kind:
//
//   it rises and falls          rooms     the share of sea about it, and how high that comes up with its tide and its waves
//   it is warmer than the air   mantle    by how many degrees the water (or the ground, where there is none) is warmer than the air: unless it is frozen over
//   it stands high              waist     how much runs in the river there, and how high that stands against the rest of the year
//   it falls as rain            basket    how much fell in the month
//   it dries away               shield    how much more the air took than fell
//   it is frozen                slit      how far below nought it was
//   its shore moves             ledges    where about as much falls as the air takes, and now the one is more and now the other
//
// What the water is made of leans on that a little. Shells with rooms, ledges and closed walls are built of lime in nature, which sour water
// takes away again, and limy water gives. None of it settles the kind. It gives each of them a weight. The first body of a month is of the
// kind that weighs most (or, at the six places where somebody measures what the water does, of the kind that this makes), and every other one
// is dealt its kind by those weights: so where two of the readings are alike, or for as long as a season brings one place the weather of
// another, their kinds cross over.

import { chance, clamp, mix, smooth, type Day, type Habit } from './sim.ts';
import { LAID, type Laid } from './laid.ts';
import { habitOf, reachOf, sourness, thirst, type Row, type Year } from './nature.ts';
import type { By } from './plans.ts';

/** What each is called, what the water does that it is made by, and how it is to be read: one plain sentence, for whoever sees it the first time. And what stands out of it: one of those, and what gives them */
export const CALLED: Record<Laid, { name: string; water: string; looks: string; limb: [one: string, by: string] }> = {
  rooms: { name: 'A row of rooms', water: 'The water rises and falls', looks: 'It buds: each time the water has risen it blows up one more round room, the larger the higher that rose.', limb: ['arm', 'how often the water rose'] },
  mantle: { name: 'A folded mantle', water: 'The water is warmer than the air', looks: 'It spreads like a leaf: a slim body with a thin sheet in folds along both its sides. The warmer the water was than the air, the wider the sheet and the more folds there are in it.', limb: ['streamer', 'the warmth of its water'] },
  waist: { name: 'A stem on long arms', water: 'The river stands high', looks: 'It reaches first and stands up after: a slim stem on long arms. Its waist is where the surface of the river was, and one pair of arms after another grows for as long as it is below that.', limb: ['arm', 'how long it was under water'] },
  basket: { name: 'An open basket', water: 'The water falls as rain', looks: 'It stands open, as a basket of long pores: the more rain fell, the broader it is and the wider they stand. Every day of heavy rain put a spine in its crown, for as long as there was room.', limb: ['spine', 'its days of heavy rain'] },
  shield: { name: 'A round shield', water: 'The water dries away', looks: 'It widens all round at once, in plates, as ground does that dries. Where pools were left it stands open in basins, and a spine stands up for them.', limb: ['spine', 'its pools, or the rain that dried again'] },
  slit: { name: 'A closed pod', water: 'The water is frozen', looks: 'It is curled up: a pod of bands that lie over one another, and the colder it was the closer they follow. It is open along its back only as far as something could thaw.', limb: ['spine', 'its windiest days'] },
  ledges: { name: 'A shell in a crust', water: 'The shore moves', looks: 'It winds up as a snail’s shell does, in a crust of flat plates that lie over one another. The further the shore moved on a day, the further the plates of that day stand off, as salt does that flakes.', limb: ['thorn', 'the days on which its shore moved far'] },
};

/** What of some of them goes through the wall into the water, where all others have threads: brine from under the ice, cells, salt, or what an acid pool gives off (drift.ts) */
export type Sort = 'brine' | 'cells' | 'salt' | 'gas';
const SENDS: Partial<Record<Laid, Sort>> = { waist: 'cells', basket: 'cells', slit: 'brine', ledges: 'salt', shield: 'gas' };
/** (one that two others have made does as the one whose wall it has, if anything goes through that) */
export const sendsOf = (kind?: Laid, wall?: Laid): Sort | null => (kind && ((wall && SENDS[wall]) || SENDS[kind])) || null;

/** a month as a whole, in the measures it was read in */
export interface Month {
  /** what fell or melted in it, and what the air could have taken, as millimetres of water in thirty days */ fell: number; took: number; air: number;
  /** how much warmer than the air the water was, °C: or the ground */ over: number;
  /** how high the sea came up, m, where that is known, and the share of sea about it */ reach: number | null; sea: number;
  /** how much runs in the river there, m³ a second, and how high that is against the year: nothing where only a tenth of its days are lower, one where only a tenth are higher */ river: { runs: number; high: number } | null;
  ph: number | null;
}
const mean = (a: (number | null | undefined)[]): number | null => { const b = a.filter((v): v is number => typeof v === 'number'); return b.length ? b.reduce((s, v) => s + v, 0) / b.length : null; };
export function monthOf(rows: Row[], y: Year, ph?: number | null): Month {
  const runs = mean(rows.map((r) => r.river)), e = y.ends.river, log = (v: number) => Math.log(v + 1e-3);
  return {
    fell: 30 * (mean(rows.map((r) => r.wet)) ?? 0), took: 30 * (mean(rows.map(thirst)) ?? 0), air: mean(rows.map((r) => r.air)) ?? 10, over: mean(rows.map((r) => { const w = y.sea >= 0.5 ? r.sea ?? r.ground : r.ground ?? r.sea; return typeof w === 'number' ? w - r.air : null; })) ?? 0,
    reach: mean(rows.map(reachOf)), sea: clamp(y.sea), river: runs && e ? { runs, high: clamp((log(runs) - log(e[0])) / Math.max(0.7, log(e[2]) - log(e[0]))) } : null, ph: mean(rows.map((r) => r.ph)) ?? ph ?? null,
  };
}

/** how much each kind weighs in a month: what its reading comes to, from nothing to one; by how much the water leans on that; and its share of all seven */
export interface Weight { kind: Laid; reading: number; lean: number; share: number }
/** how sharply the stronger reading wins over the weaker: at 1 they would only be shared out, and the larger it is the more often the strongest has it */
const SHARP = 3;
/** by how much sour water speaks for a kind, or against it; and limy water */
const SOUR: Record<Laid, number> = { rooms: -0.15, mantle: 0, waist: 0.05, basket: 0.20, shield: 0.15, slit: -0.10, ledges: -0.20 }, LIMY: Record<Laid, number> = { rooms: 0.12, mantle: 0, waist: 0.05, basket: -0.10, shield: 0, slit: 0.05, ledges: 0.15 };
export function weigh(m: Month): Weight[] {
  const land = 1 - m.sea, s = m.ph === null ? 0 : sourness(m.ph), part = (m.fell + 4) / (m.took + 4), log = Math.log, reading: Record<Laid, number> = {
    rooms: m.sea * (0.58 + 0.40 * clamp((m.reach ?? 1) / 2.8)),
    mantle: clamp((m.over - 0.6) / 7) * mix(1, 0.72, smooth(-6, -18, m.air)),
    waist: m.river ? smooth(log(0.4), log(12), log(m.river.runs)) * (0.42 + 0.58 * m.river.high) * (1 - 0.5 * m.sea) : 0,
    basket: 0.96 * clamp(log(Math.max(1, m.fell) / 32) / log(11)) * (1 - 0.42 * m.sea) * smooth(-3, 5, m.air),
    shield: clamp((m.took - m.fell - 15) / 110) * land,
    slit: clamp((1.5 - m.air) / 14),
    ledges: 0.80 * Math.exp(-((log(part) / 0.70) ** 2)) * clamp((m.air + 6) / 10) * (1 - 0.7 * m.sea),
  };
  const all = LAID.map((kind) => ({ kind, reading: reading[kind], lean: 1 + (s > 0 ? s * SOUR[kind] : -s * LIMY[kind]) })), power = all.map((w) => Math.pow(w.reading * w.lean + 0.02, SHARP)), sum = power.reduce((a, v) => a + v, 0);
  return all.map((w, i) => ({ ...w, share: power[i] / sum }));
}
/** the kind of a body: the first of its month has the one that weighs most, or the one of what is measured at its place; and the others are dealt theirs. `lot` is from nothing to one */
export function kindOf(all: Weight[], lot: number | null, measured?: Laid): Laid {
  if (lot === null) return measured ?? all.reduce((a, b) => (b.share > a.share ? b : a)).kind;
  let sum = 0; for (const w of all) { sum += w.share; if (lot < sum) return w.kind; } return all[all.length - 1].kind;
}

/** how far, by chance alone, one body of a month can be from the first of it: as far as a maker's hand could move it with three quarters of a slider */
const APART = 0.75;
/**
 * What a body of a kind is like from there. Its days draw its outline, so what is left is what its month is like as a whole: the wetter that was, the more porous it
 * is, and the drier, the more a shell; the warmer, the longer and the thinner its arms; and the more there was of what it is made by, the larger it is.
 * The first body of a month (`other` is nought) is no more than that. Those that are born after it, of the same days, are like brothers and sisters: longer or shorter in all of it, more bent or less, by chance
 */
export function habitLaid(kind: Laid, y: Year, seed: number, days: Day[], m: Month, other = 0, marks?: number[][]): Habit {
  const much = days.reduce((s, d) => s + (d.own ?? 0.5), 0) / Math.max(1, days.length), round = (v: number) => Math.round(v * 1000) / 1000, lots = chance(seed ^ 0x3c6ef372), off = () => round(APART * (2 * lots() - 1)), by: By | undefined = other ? { arms: off(), long: off(), curl: round(0.7 * off()), hang: round(0.5 * off()), full: round(0.8 * off()), tall: round(0.8 * off()) } : undefined, wind = other ? round(1.2 + 1.1 * off()) : 1, arch = other ? round(1 + 1.5 * off()) : 1;
  // (what lives in the sea is always wet)
  const wet = mix(clamp(0.30 + 0.24 * Math.log((m.fell + 4) / (m.took + 4))), 0.66, smooth(0.5, 0.95, m.sea)), pore = mix(0.046, 0.060, wet) * (other ? 2 ** (0.42 * off()) : 1);
  return { ...habitOf(y, seed), pore: round(kind === 'basket' ? 1.10 * pore : pore), unlike: 0.8, tight: 0.10, full: 0.12, build: { kind, size: round(clamp(much)), slender: round(clamp((m.air + 12) / 40)), rows: 0.5, lot: 1 + (seed % 997), ...(other ? { wind, arch } : {}), ...(marks ? { marks } : {}), ...(by ? { by } : {}) } };
}
