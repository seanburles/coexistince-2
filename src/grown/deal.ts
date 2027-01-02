// How a body of a month gets its kind. It is reckoned here from no more than its days, so the Creator can do it in the page.
// (What else is known of a month, and where that is kept: gather.ts, which is for the server.)

import { kindOf, monthOf, weigh, type Weight } from './kinds.ts';
import type { Laid } from './laid.ts';
import type { Made } from './made.ts';
import type { Row } from './nature.ts';
import { placeOf, seedOf } from './places.ts';
import { isMeasured, isUnseen, MEASURED, type Usual } from './water.ts';

/** a month at a place (or a season), with all that a body is made from it by; how much each of the seven kinds weighs in it; and the kind that its measured water makes, where somebody measures that and did so in these days */
export interface Gathered { place: string; days: Row[]; usual?: Usual; ph?: number; marks?: number[][]; weights: Weight[]; measured?: Laid }
/** Where somebody measures what the water does, that counts for so much, and the readings that every place has for the rest: so most of the bodies of a place are its own, and some of them what the weather of that month would have made anywhere */
const SEEN = 0.5;
/** what those days weigh */
export function weighed(place: string, days: Row[], ph?: number): Pick<Gathered, 'weights' | 'measured'> { const m = MEASURED[place], weights = weigh(monthOf(days, placeOf(place)!.year, ph)); return m && (isMeasured(place, m.kind, days) || isUnseen(place, m.kind, days)) ? { weights: weights.map((w) => ({ ...w, share: (1 - SEEN) * w.share + (w.kind === m.kind ? SEEN : 0) })), measured: m.kind } : { weights }; }
/** the kind of one of the bodies of a month: the first has what the water there makes, and every other one is dealt its own */
export const dealt = (g: Pick<Gathered, 'place' | 'days' | 'weights' | 'measured'>, other: number): Laid => kindOf(g.weights, other ? seedOf(`${g.place} ${g.days[0].date.slice(0, 7)} kind`, other) / 1e6 : null, g.measured);
/** and one of those bodies */
export const madeFrom = (g: Gathered, other = 0): Omit<Made, 'hands' | 'tint'> & { kind: Laid } => { const kind = dealt(g, other); return { place: g.place, other, days: g.days, kind, ...(g.usual ? { usual: g.usual } : {}), ...(g.ph === undefined ? {} : { ph: g.ph }), ...(kind === 'shield' && g.marks ? { marks: g.marks } : {}) }; };
