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
// is dealt its kind by those weights (where the water is measured that weighs as much as all the readings together: deal.ts): so where two of the readings are alike, or for as long as a season brings one place the weather of
// another, their kinds cross over.

import { chance, clamp, mix, smooth, type Day, type Habit } from './sim.ts';
import { LAID, type Laid } from './laid.ts';
import { habitOf, reachOf, sourness, thirst, type Row, type Year } from './nature.ts';
import type { By } from './plans.ts';

/** What each is called, what the water does that it is made by, and how it is to be read: one plain sentence, for whoever sees it the first time. And what stands out of it: one of those, and what gives them */
export const CALLED: Record<Laid, { name: string; water: string; looks: string; limb: [one: string, by: string] }> = {
  rooms: { name: 'An open spiral', water: 'The water rises and falls', looks: 'It winds outward in a spiral, one chamber after another. Where the water stood high there is a wide chamber with horns, and where it sank there is a neck. The further it moved, the wider the spiral opens there.', limb: ['horn', 'its chambers, and its windiest days'] },
  mantle: { name: 'A folded mantle', water: 'The water is warmer than the air', looks: 'Thin sheets grow out of two bars of bone, row by row. The warmer the water was than the air, the longer each row is than the one before it, so the sheets have to fold.', limb: ['thorn', 'the turns of its water, and the wind'] },
  waist: { name: 'A branching stem', water: 'The river stands high', looks: 'It is nothing but streams. They lie together in its middle, and at both ends they divide, and some meet again. The higher the river stood, the further they ran that day and the wider they opened.', limb: ['fork', 'the rain, and how high the river stood'] },
  basket: { name: 'An open net', water: 'The water falls as rain', looks: 'It is a net, knotted one knot after another, each so far round from the last that its threads wind about it both ways. The more rain fell, the wider its meshes and the broader the body. Days of heavy rain drew thorns out of its crests.', limb: ['thorn', 'its days of heavy rain'] },
  shield: { name: 'A shell of foam', water: 'The water dries away', looks: 'It is foam that has set hard. The more ground its pools covered, the longer the foam went on by its own law, by which large bubbles take the place of small ones. Where a large pool lay its bubbles have burst, and what lives in it swells out there.', limb: ['thorn', 'its pools, and its windiest days'] },
  slit: { name: 'A cracked shell', water: 'The water is frozen', looks: 'It has cracked as ice does, and what lives in it runs through the cracks as lightning runs: from the middle to the edge, and it forks on its way. The further the frost let go, the more often it forks. Where a day was mild the crack stands open.', limb: ['thorn', 'how many of its cracks came to its edge'] },
  ledges: { name: 'A twisted shell', water: 'The shore moves', looks: 'Broad ridges wind round it, with lace between them. The further the shore moved on a day, the further they turn there, and the larger the flakes of salt that stand on them, square within square.', limb: ['thorn', 'its windiest days'] },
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
  const wet = mix(clamp(0.30 + 0.24 * Math.log((m.fell + 4) / (m.took + 4))), 0.66, smooth(0.5, 0.95, m.sea)), pore = mix(0.042, 0.064, wet) * (other ? 2 ** (0.42 * off()) : 1);
  return { ...habitOf(y, seed), pore: round(kind === 'basket' ? 1.10 * pore : pore), unlike: 0.8, tight: 0.10, full: 0.12, build: { kind, size: round(clamp(much)), slender: round(clamp((m.air + 12) / 40)), rows: 0.5, lot: 1 + (seed % 997), ...(other ? { wind, arch } : {}), ...(marks ? { marks } : {}), ...(by ? { by } : {}) } };
}
