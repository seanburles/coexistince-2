// A month at a place (or a season), with all that a body is made from it by: the days as they were read, what the water did on each, what is
// usual there in that month, how sour the water is, and how much each of the seven kinds weighs. It is for the server and for the scripts.

import usual from './usual.json' with { type: 'json' };
import water from '../data/water.json' with { type: 'json' };
import { long, readDays } from '../signals/month.ts';
import { madeFrom, weighed, type Gathered } from './deal.ts';
import type { Made } from './made.ts';
import type { Row } from './nature.ts';
import { marksOf, OWN, ownOf } from './own.ts';
import { placeOf, seedOf, SIX } from './places.ts';
import { MEASURED, type Usual } from './water.ts';

export { dealt, madeFrom, type Gathered } from './deal.ts';
/** out of days that were read before */
export function gathered(place: string, rows: Row[]): Gathered {
  const dates = rows.map((r) => r.date), own = OWN.includes(place) ? ownOf(place, dates) : null, days = own ? rows.map((r, i) => ({ ...r, own: own[i] })) : rows.map(({ own: _o, ...r }) => r), months = [...new Set(dates.map((d) => d.slice(5, 7)))], by = (usual.places as unknown as Record<string, Usual>)[place], ph = (water.places as Record<string, { ph: number }>)[place]?.ph, marks = own ? marksOf(place, dates) : undefined;
  return { place, days, ...(by ? { usual: Object.fromEntries(months.map((m) => [m, by[m]])) } : {}), ...(ph === undefined ? {} : { ph }), ...(marks ? { marks } : {}), ...weighed(place, days, ph) };
}
export const gather = async (place: string, from: string, to: string, sure = false): Promise<Gathered> => gathered(place, await readDays(placeOf(place)!, from, to, sure));
/** all the days of a month ("2025-12"), and the months that a body can be grown from at a place, the latest first: whole ones that are over, a year of them; and where somebody measures what the water does, those in which that was done on enough of the days */
export const datesOf = (month: string): string[] => Array.from({ length: long(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
export function monthsAt(place: string, now = new Date()): string[] {
  const all = Array.from({ length: 24 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1 - i, 15)).toISOString().slice(0, 7)); return all.filter((m) => !OWN.includes(place) || ownOf(place, datesOf(m)) !== null).slice(0, 12);
}
export const gatherMonth = (place: string, month: string): Promise<Gathered> => { const all = datesOf(month); return gather(place, all[0], all.at(-1)!, true); };

/** Whom a body that is grown alone meets in the Exhibition: one of the six that is of another kind than itself, by its own number, so that nobody has picked (or the next of them, where what the water did there was not measured in these days) */
export function metBy(b: Pick<Made, 'place' | 'other' | 'kind' | 'days'>): string {
  const some = SIX.filter((id) => id !== b.place && MEASURED[id].kind !== b.kind), at = seedOf(b.place, b.other) % some.length, dates = b.days.map((r) => r.date); return [...some.slice(at), ...some.slice(0, at)].find((id) => !OWN.includes(id) || ownOf(id, dates))!;
}
/** and that one, with its own readings of the same days */
export async function neighbour(b: Parameters<typeof metBy>[0]): Promise<Omit<Made, 'other' | 'hands' | 'tint'>> { const { other: _o, ...it } = madeFrom(await gather(metBy(b), b.days[0].date, b.days.at(-1)!.date, true)); return it; }
