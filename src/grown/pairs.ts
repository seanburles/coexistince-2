// The bodies that are met in the Exhibition, two by two.
//
// Mot's five stand in a ring, and each meets the two beside it: those ten were grown for each other from one month, and are kept
// (scripts/pairs.ts). A body that was published from the Creator meets one of the five. It was grown alone, by itself, and stays as it
// is; the other is grown beside it while one looks on, from its own readings of the same days, and it is that one that feels the first.

import kept from './pairs/pairs.json';
import { besideOf, courseOf, type Tie } from './course';
import { fromMade, habitMade, type Made } from './made';
import { daysOf, type Row } from './nature';
import { coloursFor, type Colours } from './palette';
import { nameOf, placeOf, type Place } from './places';
import type { Staged } from './room';

const urls = import.meta.glob<string>('./pairs/*.body', { eager: true, query: '?url', import: 'default' });
/** what was moved by hand on each of the five, if anything was, and its name: as the ten were grown */
const five = kept.made as unknown as Record<string, Pick<Made, 'other' | 'hands' | 'tint'> & { name: string; from: string }>;
const days = kept.days as unknown as Record<string, Row[]>, madeOf = (id: string): Made => ({ place: id, other: five[id].other, days: days[id], hands: five[id].hands, tint: five[id].tint }), here = (url: string) => new URL(url, location.href).href;

/** `key` is what it is asked for by, and remembered; `pages` are the specimens' addresses; `staged` is what the room needs of it (that is made when it is wanted) */
export interface Pair { key: string; names: [string, string]; pages: [string, string]; places: [Place, Place]; rows: [Row[], Row[]]; colours: [Colours, Colours]; staged(): Staged }
/** one that was published, as src/pages/bodies/[slug].json.ts hands it out */
export interface Published extends Made { slug: string; name: string; beside: { place: string; days: Row[] } }

interface Two { name: string; page: string; made: Made; /** where it is kept; what it is known by there, if it was grown for the other one (that is in it too); and whether it was grown without the other */ url?: string; from?: string; alone?: boolean }
function pairOf(key: string, two: [Two, Two]): Pair {
  // (they are met on the days that both of them have)
  const [a, b] = two, places = two.map((t) => placeOf(t.made.place)!) as [Place, Place], n = Math.min(a.made.days.length, b.made.days.length), rows = two.map((t) => t.made.days.slice(0, n)) as [Row[], Row[]], colours = two.map((t, i) => coloursFor(places[i], t.made.tint)) as [Colours, Colours];
  return {
    key, places, rows, colours, names: [a.name, b.name], pages: [a.page, b.page],
    staged() {
      const course = courseOf(daysOf(rows[0], places[0].year), daysOf(rows[1], places[1].year));
      return { course, guests: two.map((t, i) => { const { kept: at, grow } = fromMade(t.made, t.url && here(t.url)); return { id: t.page, side: kept.side, colours: colours[i], from: { ...(at ? { kept: { ...at, from: t.from ?? at.from } } : {}), grow: { ...grow, ...(t.alone ? {} : { beside: besideOf(course, kept.side, i === 0) }) } } }; }) as Staged['guests'] };
    },
  };
}
export const PAIRS: Pair[] = kept.pairs.map((p) => pairOf(`${p.a},${p.b}`, [p.a, p.b].map((id, i) => ({ name: five[id].name, page: id, made: madeOf(id), url: urls[`./pairs/${p.bodies[i].file}.body`], from: p.bodies[i].from })) as [Two, Two]));
export const besideFive = ({ slug, name, beside, ...made }: Published): Pair => pairOf(slug, [{ name, page: slug, made, url: `/bodies/${slug}.body`, alone: true }, { name: nameOf(beside.place), page: beside.place, made: { place: beside.place, other: 0, days: beside.days, hands: {}, tint: {} } }]);

/** one of the five by itself, as it stands on its own page */
export interface Alone { id: string; name: string; place: Place; rows: Row[]; colours: Colours; staged(): Staged }
const QUIET: Tie = { open: [0, 0], pull: 0, be: 'hesitate', why: [null, null], shaken: 0 };
/** (`anew` is what its file says of it, where a maker has published it anew since the ten were grown) */
export function alone(id: string, anew?: Anew): Alone {
  const made = anew ?? madeOf(id), place = placeOf(id)!, rows = made.days, colours = coloursFor(place, made.tint);
  return { id, name: anew?.name ?? five[id].name, place, rows, colours, staged: () => ({ course: rows.map(() => QUIET), guests: [{ id, side: kept.side, colours, from: fromMade(made, here(`/bodies/${id}.body`)) }, null] }) };
}
export type Anew = Made & { name: string };
/** whether the body in its file is still the one that is known here */
export const asGrown = (id: string, from: string): boolean => five[id].from === from;
/** the last of the days that the five were grown from, at one of them */
export const lastDay = (id: string): Row => days[id].at(-1)!;
