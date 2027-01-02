// The bodies that are met in the Exhibition, two by two.
//
// Six places stand in a ring, and each meets the two beside it: those twelve were grown for each other from one season, three days of it at
// a time, and are kept (scripts/pairs.ts). A body that was published from the Creator meets one of the six. It was grown alone, from a month
// of its own, and stays as it is; the other is grown beside it, from its own readings of the same days, and it is that one that feels the
// first. That is done while one looks on, if it is not on file.

import kept from './pairs/pairs.json';
import { bornOf, coloursBorn, coloursBoth, half, heldBorn } from './born';
import { besideOf, fedOf, meetingOf, openness, type Deed, type Tie } from './course';
import { heldOf, lyingOf, type Stance } from './frame';
import { coloursMade, daysMade, fromMade, threaded, type Made } from './made';
import type { Row } from './nature';
import type { Colours } from './palette';
import { nameOf, placeOf, seedOf, type Place } from './places';
import type { Staged } from './room';

const urls = import.meta.glob<string>('./pairs/*.body', { eager: true, query: '?url', import: 'default' });
type Six = Omit<Made, 'place' | 'days' | 'each'> & { name: string };
/** what each of the six is made by besides its days: as the twelve were grown */
const six = kept.made as unknown as Record<string, Six>, days = kept.days as unknown as Record<string, Row[]>, here = (url: string) => new URL(url, location.href).href;
const madeOf = (id: string): Made => { const { name: _n, ...made } = six[id]; return { ...made, place: id, days: days[id], each: kept.each }; };
/** From which side one is seen that stands on a point. A month that lies on its side is held beside another one as its kind is; alone it lies as it does on its own page */
export const SIDE = 290; const POINT: Stance = { turn: SIDE, rise: 0, lean: 0 }, holds = (m: Made, left: boolean): Stance => (m.kind ? heldOf(m.kind, left) : POINT);

/** `key` is what it is asked for by, and remembered; `pages` are the specimens' addresses; `each` is how many days go by together; `staged` is what the room needs of it, and `levels` how high the water stood at both places on every day, from nought to one (those are made when they are wanted) */
export interface Pair { key: string; names: [string, string]; pages: [string, string]; places: [Place, Place]; made: [Made, Made]; rows: [Row[], Row[]]; each: number; colours: [Colours, Colours]; staged(): Staged; levels(): [number[], number[]] }
/** (one from before, that stands on a point, has no water that shaped it: of that it is told how open its days make it) */
const levelsOf = (m: Made): number[] => { const days = daysMade({ ...m, each: 1 }); return m.kind ? days.map((d) => d.own ?? 0.5) : openness(days).map((o) => (Math.tanh(2.2 * o.open) + 1) / 2); };
/** one that was published, as src/pages/bodies/[slug].json.ts hands it out. (`from` in the one that it meets: what that one's body is known by, if it is on file beside it) */
export interface Published extends Made { slug: string; name: string; beside: Omit<Made, 'other' | 'hands' | 'tint'> & { from?: string } }

/** From which of their days on the two grow together by a net of bone (knit.ts), if they do: for that their waters have to be in balance (course.ts), and one of them at the least has to reach for others with tendrils */
export const joinedOn = (made: [Made, Made], deeds: Deed[]): number | undefined => (made.some(threaded) ? deeds.find((d) => d.even)?.from : undefined);

interface Two { name: string; page: string; made: Made; /** where it is kept; what it is known by there, if it was grown for the other one (that is in it too); and whether it was grown without the other */ url?: string; from?: string; alone?: boolean }
function pairOf(key: string, two: [Two, Two], /** where the new one is kept that they make, if they do and it is */ child?: { url: string; from: string }): Pair {
  // (they are met on the days that both of them have)
  const n = Math.min(...two.map((t) => t.made.days.length)), made = two.map((t) => ({ ...t.made, days: t.made.days.slice(0, n) })) as [Made, Made], places = made.map((m) => placeOf(m.place)!) as [Place, Place], colours = made.map(coloursMade) as [Colours, Colours];
  return {
    key, places, made, colours, rows: made.map((m) => m.days) as [Row[], Row[]], each: made[0].each ?? 1, names: [two[0].name, two[1].name], pages: [two[0].page, two[1].page], levels: () => made.map(levelsOf) as [number[], number[]],
    staged() {
      const { course, deeds } = meetingOf(daysMade(made[0]), daysMade(made[1]), [made[0].ph, made[1].ph]), born = bornOf(made, deeds);
      const all = made.map(daysMade), on = joinedOn(made, deeds), knit = on !== undefined ? { day: on, days: all[0].slice(on, course.length).map((d, i) => half(d, all[1][on + i])), lot: seedOf(`${made[0].place} with ${made[1].place} ${made[0].days[0].date.slice(0, 7)}`), colours: coloursBoth(...colours) } : undefined;
      return { course, deeds, ...(knit ? { knit } : {}), ...(born ? { born: { day: born.day, guest: { id: `${key}.new`, held: heldBorn(born), colours: coloursBorn(made, born.who), own: born.grow.days.map((d) => d.own), from: { ...(child ? { kept: { url: here(child.url), from: child.from } } : {}), grow: born.grow } } } } : {}), guests: two.map((t, i) => { const held = holds(t.made, i === 0), { kept: at, grow, outs } = fromMade(t.made, t.url && here(t.url), t.alone ? undefined : held); return { id: t.page, held, colours: colours[i], own: daysMade(made[i]).map((d) => d.own), from: { ...(at ? { kept: { ...at, from: t.from ?? at.from } } : {}), outs, grow: { ...grow, ...(t.alone ? {} : { beside: besideOf(course, held, i === 0, fedOf(deeds, i as 0 | 1, course.length)) }) } } }; }) as Staged['guests'] };
    },
  };
}
interface Kept { a: string; b: string; bodies: { file: string; from: string }[]; child?: { file: string; from: string } }
export const PAIRS: Pair[] = (kept.pairs as Kept[]).map((p) => pairOf(`${p.a},${p.b}`, [p.a, p.b].map((id, i) => ({ name: six[id].name, page: id, made: madeOf(id), url: urls[`./pairs/${p.bodies[i].file}.body`], from: p.bodies[i].from })) as [Two, Two], p.child && { url: urls[`./pairs/${p.child.file}.body`], from: p.child.from }));
export const besideSix = ({ slug, name, beside: { from, ...beside }, ...made }: Published): Pair => pairOf(slug, [{ name, page: slug, made, url: `/bodies/${slug}.body`, alone: true }, { name: nameOf(beside.place), page: beside.place, made: { ...beside, other: 0, hands: {}, tint: {} }, ...(from ? { url: `/bodies/${slug}.beside.body`, from } : {}) }]);

/** one body by itself, as it stands on its own page */
export interface Lone extends Made { id: string; name: string }
export interface Alone { id: string; name: string; place: Place; made: Made; rows: Row[]; colours: Colours; staged(): Staged }
const QUIET: Tie = { open: [0, 0], pull: 0, be: 'hesitate', why: [null, null], shaken: 0 };
export function alone({ id, name, ...made }: Lone): Alone {
  const colours = coloursMade(made); return { id, name, place: placeOf(made.place)!, made, rows: made.days, colours, staged: () => { const own = daysMade(made); return { course: own.map(() => QUIET), guests: [{ id, held: made.kind ? { ...lyingOf(made.kind) } : POINT, colours, own: own.map((d) => d.own), from: fromMade(made, here(`/bodies/${id}.body`)) }, null] }; } };
}
