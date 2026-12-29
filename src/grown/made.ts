// A grown body as its maker has it: a place, the days it was grown from, which of the bodies of those days it is, and what was moved by hand.
//
// Out of these it can be grown again at any time, the same to the last pore. They are all that a body is: what is kept beside them
// (the body itself, and its picture) is there so that nobody has to wait for it.

import { moved, type Hands } from './hands.ts';
import { stamp } from './keep.ts';
import { daysOf, habitOf, type Row } from './nature.ts';
import type { From } from './one.ts';
import { coloursFor, type Colours, type Tint } from './palette.ts';
import { placeOf, seedOf } from './places.ts';
import type { Habit } from './sim.ts';

export interface Made { place: string; /** which of the bodies of its place and its days: nought is the first */ other: number; days: Row[]; hands: Hands; tint: Tint }

export const habitMade = (m: Made): Habit => moved(habitOf(placeOf(m.place)!.year, seedOf(m.place, m.other)), m.hands);
/** says which body it is: one that was kept by another stamp is out of date */
export const stampOf = (m: Made): string => stamp(m.days, habitMade(m));
/** what it is grown from; and where it is kept, if it is */
export const fromMade = (m: Made, url?: string): From => ({ ...(url ? { kept: { url, from: stampOf(m) } } : {}), grow: { days: daysOf(m.days, placeOf(m.place)!.year), habit: habitMade(m) } });
export const coloursMade = (m: Made): Colours => coloursFor(placeOf(m.place)!, m.tint);
