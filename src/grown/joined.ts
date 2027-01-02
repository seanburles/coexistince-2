// Two that have grown together (knit.ts), as one thing for a printer.
//
// It is the very one that stands in the Exhibition on its last day. The net between them is worked out here as it is there (room.ts): from the
// places on the bone of both, how each of them is held, their sheets, and the threads of those that reach for others.

import { bodyOf } from './body.ts';
import type { Stance } from './frame.ts';
import { knitOf, rawKnit, type End, type Knits } from './knit.ts';
import type { Print } from './print.ts';
import { rawBoth } from './rawbody.ts';
import type { Grown } from './sim.ts';

/** what it is made from, besides the two: how each of them is held; whether it reaches for others with threads; and what their net is knit from */
export interface Joins { held: [Stance, Stance]; reaches: [boolean, boolean]; knit: Omit<Knits, 'ends'> }
export function bothOf(two: [Grown, Grown], { held, reaches, knit }: Joins, mm: number, least: number): Print {
  const ends = two.map((g, i): End => { const b = bodyOf(g), { webs, threads } = b.out(); return { holds: b.holds!(), hull: b.hull, held: held[i], sheets: webs?.many ? webs.lay : undefined, threads: reaches[i] && threads.many ? threads : null }; }) as [End, End], k = knitOf({ ...knit, ends });
  return rawBoth(two, k.lies, rawKnit(k), knit.days.length * k.pace, mm, least);
}
