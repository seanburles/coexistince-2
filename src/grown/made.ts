// A grown body as its maker has it: a place, the days it was grown from, which of the bodies of those days it is, and what was moved by hand.
//
// Out of these it can be grown again at any time, the same to the last pore. They are all that a body is: what is kept beside them
// (the body itself, and its picture) is there so that nobody has to wait for it.

import { lyingOf, steepOf, type Stance } from './frame.ts';
import { moved, type Hands, type Outs } from './hands.ts';
import { stamp } from './keep.ts';
import { habitLaid, monthOf, sendsOf } from './kinds.ts';
import type { Laid } from './laid.ts';
import { daysOf, habitOf, type Row } from './nature.ts';
import type { From } from './one.ts';
import { coloursFor, type Colours, type Tint } from './palette.ts';
import { placeOf, seedOf } from './places.ts';
import { chance, type Day, type Habit } from './sim.ts';
import { hasSkin } from './skin.ts';
import { laidDays, type Usual } from './water.ts';

export interface Made {
  place: string; /** which of the bodies of its place and its days: nought is the first */ other: number; days: Row[]; hands: Hands; /** its colours, and what comes out of it: neither is grown */ tint: Tint & Outs;
  /** Which of the seven kinds it is (laid.ts says what they are). The bodies from before that have none, and stand on a point */ kind?: Laid;
  /** what is usual there in the months of its days (water.ts); how sour the water is; what lay at its place one by one (own.ts); and how many of its days are grown together as one */ usual?: Usual; ph?: number; marks?: number[][]; each?: number;
}
/** whether it reaches for others with tendrils: none of the kinds does that lets something into the water instead */
export const threaded = (m: Pick<Made, 'kind' | 'tint'>): boolean => !!m.kind && !sendsOf(m.kind) && (m.tint.threads ?? 0) > -1;
const yearOf = (m: Made) => placeOf(m.place)!.year;
/** its days as its growing takes them */
export const daysMade = (m: Made): Day[] => (m.kind ? laidDays(m.place, m.kind, m.days, yearOf(m), m.usual, m.ph, m.each) : daysOf(m.days, yearOf(m)));
/** (a body of foam winds the way round on which its openings stand steep, as it is held) */
const steep = (h: Habit, held: Stance): Habit => (h.build!.kind === 'shield' ? { ...h, build: { ...h.build!, turns: steepOf(held) } } : h);
/** (chance is dealt anew for every month of a place, and for every one of the bodies of that month. `held`: how it is, if it is not by itself on its own page) */
export const habitMade = (m: Made, held: Stance = lyingOf(m.kind)): Habit => moved(m.kind ? steep(habitLaid(m.kind, yearOf(m), seedOf(`${m.place} ${m.days[0].date.slice(0, 7)}`, m.other), daysMade(m), monthOf(m.days, yearOf(m), m.ph), m.other, m.marks), held) : habitOf(yearOf(m), seedOf(m.place, m.other)), m.hands);
/** says which body it is: one that was kept by another stamp is out of date */
export const stampOf = (m: Made): string => stamp(m.kind ? daysMade(m) : m.days, habitMade(m));
/** how much comes out of it, as its maker has it. (One that sends out something else has no threads; the same slider moves that) */
export const outsOf = (kind: Laid | undefined, t: Outs): Outs => ({ sacs: t.sacs, ...(sendsOf(kind) ? { threads: -1, sends: t.threads } : { threads: t.threads }), ...(hasSkin(kind) ? { skin: t.skin } : {}) });
/** what it is grown from; and where it is kept, if it is */
export const fromMade = (m: Made, url?: string, held?: Stance): From => ({ ...(url ? { kept: { url, from: stampOf(m) } } : {}), grow: { days: daysMade(m), habit: habitMade(m, held) }, outs: outsOf(m.kind, m.tint), ...(m.kind ? { stance: lyingOf(m.kind) } : {}) });
/** Its colours are those of its place and of its month; and each of the others of the same month is a little off from the first, by chance: so far that they can be told apart, and not so far that one would not know them for its own */
export function coloursMade(m: Made): Colours {
  const c = chance(seedOf(`${m.place} ${m.days[0].date.slice(0, 7)} colour`, m.other) + 1), apart: [number, number] | undefined = m.other ? [30 * (c() - 0.5), 0.34 * (c() - 0.5)] : undefined;
  return coloursFor(placeOf(m.place)!, m.tint, m.kind, { air: m.days.reduce((s, r) => s + r.air, 0) / m.days.length, sun: m.days.reduce((s, r) => s + r.sun, 0) / m.days.length, ph: m.ph, apart });
}
