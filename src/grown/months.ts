// The months that a body has been grown from, so far all of them at Grand Prismatic in Yellowstone. The rules are the same for
// each, and only the readings differ: so these are four bodies, and not one in four states. To add one: `npm run readings 2025-07`,
// a line here, `npm run grow`, and a picture of it to open with (see *Grown bodies* in the README).

import { GRAND_PRISMATIC, type Habit } from './sim.ts';

export interface Grew { month: string; /** how wide it is to its height from where it is first seen, so that its opening picture stands there as large as the body itself will */ wide: number }
export const MONTHS: Grew[] = [{ month: '2025-03', wide: 0.788 }, { month: '2025-06', wide: 0.629 }, { month: '2025-09', wide: 0.680 }, { month: '2025-12', wide: 1.052 }];
/** the one that is shown where none is asked for */
export const SHOWN = '2025-12';
/** its place's habit, and the month for a number of its own: that settles what the readings leave open, and nothing is picked */
export const habitOf = (month: string): Habit => ({ ...GRAND_PRISMATIC, seed: Number(month.replace('-', '')) });
