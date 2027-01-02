// The new body that two others make between them, where their waters are far apart and they stay together (course.ts says when).
//
// It is grown from the days that both of them still have, and each of its days is halfway between what that day was at the one place and at
// the other. The weaker of the two waters gives it its way of growing. From the stronger it has the colour of its bone, what it lets into the
// water, and where the two can share it something of its build: between a mantle and a stem the middle, and between foam and a twisted shell
// the crystals. (That is what `wall` says.) What lives in it has the first colour of the one and the second of the other. The fewer days are
// left, the smaller it stays; but it is fed by two, and so it grows by more in a day than either of them.

import { heldOf, steepOf } from './frame.ts';
import type { Deed } from './course.ts';
import type { Laid } from './laid.ts';
import { habitLaid, monthOf } from './kinds.ts';
import { coloursMade, daysMade, type Made } from './made.ts';
import type { Colours, RGB } from './palette.ts';
import { placeOf, seedOf } from './places.ts';
import { mix, type Day, type Habit } from './sim.ts';

export interface Born { /** from the beginning of which of their days on it is there */ day: number; /** whose way of growing it has; and which of the two (0 or 1) has given it its wall */ kind: Laid; wall: Laid; who: 0 | 1; grow: { days: Day[]; habit: Habit } }

/** how much faster it grows than one that feeds itself */
const FED2 = 1.7;

/** a day as it is halfway between the two */
export const half = (a: Day, b: Day): Day => Object.fromEntries(Object.entries(a).map(([k, v]) => { const w = b[k as keyof Day]; return [k, typeof v === 'number' && typeof w === 'number' ? (v + w) / 2 : v]; })) as unknown as Day;
export function bornOf(made: [Made, Made], deeds: Deed[]): Born | null {
  const deed = deeds.find((d) => d.does === 'makes'); if (!deed || !made[0].kind || !made[1].kind) return null;
  const all = made.map(daysMade), n = Math.min(all[0].length, all[1].length), day = deed.from, days = Array.from({ length: n - day }, (_, i) => half(all[0][day + i], all[1][day + i])), who = deed.who, shape = made[1 - who], wall = made[who], each = shape.each ?? 1;
  const y = placeOf(shape.place)!.year, sour = [shape.ph, wall.ph].every((v) => v !== undefined) ? (shape.ph! + wall.ph!) / 2 : undefined, habit = habitLaid(shape.kind!, y, seedOf(`${shape.place} and ${wall.place} ${shape.days[0].date.slice(0, 7)}`, 0), days, monthOf(shape.days.slice(day * each), y, sour));
  return { day, kind: shape.kind!, wall: wall.kind!, who, grow: { days, habit: { ...habit, build: { ...habit.build!, ...(shape.kind === 'shield' ? { turns: steepOf(heldOf(shape.kind, true)) } : {}), wall: wall.kind!, part: Math.round(1000 * Math.min(1, FED2 * days.length / n)) / 1000 } } } };
}
/** its colours: of what lives in it the first is that of its shape, and the second that of its wall */
export function coloursBorn(made: [Made, Made], who: 0 | 1): Colours {
  const [a, b] = [made[1 - who], made[who]].map(coloursMade), both = (k: keyof Colours) => a[k].map((v, i) => mix(v, b[k][i], 0.5)) as RGB;
  return { ...a, uAmber: b.uHigh, uPale: both('uPale'), uYoung: b.uYoung, uOld: b.uOld, uRim: b.uRim, uPlate: b.uPlate, uDye: b.uDye, uThick: both('uThick'), uStain: both('uStain'), uInk: both('uInk'), uFlush: both('uFlush'), uEmber: b.uEmber };
}
/** and those of what two have become that have grown together: halfway between both of them */
export const coloursBoth = (a: Colours, b: Colours): Colours => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, (v as RGB).map((x, i) => mix(x, (b[k as keyof Colours] as RGB)[i], 0.5))])) as unknown as Colours;
/** it is held as its kind is: as one on the left */
export const heldBorn = (b: Born) => heldOf(b.kind, true);
