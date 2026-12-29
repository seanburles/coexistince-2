// What two bodies are to each other, day by day.
//
// A body is open on some days and closed on others, and its own place decides which: rain opens it, and water that runs high, and
// warm ground; wind closes it, and cold. One that lies on its side goes most of all by the water of its place, that draws its outline: it
// opens while that comes, and closes while it goes. It goes by what has changed. What is always so at its place it is used to, and does not feel.
// Two that are open are drawn together; two that are closed keep apart; and where one is open and the other closed they come, and
// stop, and go back. An earthquake at either place makes both of them shrink from one another. No day knows of those after it.

import { clamp, mix, smooth, type Beside, type Day } from './sim.ts';

export type Be = 'attract' | 'hesitate' | 'repel';
/** one day of two bodies: how open each of them is, from less one to one; how far that draws them together, or keeps them apart; and what has the most part in it, for either */
export interface Tie { open: [number, number]; pull: number; be: Be; why: [Why, Why]; shaken: number }
/** what it is about its day that opens a body, or closes it; and whether there is more of that than it is used to, or less */
export type Why = { of: 'own' | 'wet' | 'flow' | 'warm' | 'wind' | 'cold' | 'quake'; more: boolean } | null;

/** How much each of them counts for; how many days it takes to be used to a thing, and to the water of its place; and how slowly it changes its mind */
const STANDS = { counts: { wet: 1.0, flow: 0.8, warm: 0.7, wind: -1.2, cold: -0.7 }, used: 9, water: 9, slow: 0.62 }, LIES = { counts: { own: 1.6, wet: 0.8, warm: 0.7, wind: -1.0 }, used: 6, water: 4, slow: 0.5 }, GAIN = 2.4;
type Felt = keyof typeof STANDS.counts | keyof typeof LIES.counts;

/** how open a body is on each of its days, and why */
export function openness(days: Day[]): { open: number; why: Why; quake: number }[] {
  const how = days[0]?.own === undefined ? STANDS : LIES, counts = how.counts as Record<Felt, number>, keys = Object.keys(counts) as Felt[], usual = {} as Record<Felt, number>; let open = 0;
  return days.map((d, i) => {
    let sum = 0; const by = keys.map((k) => { usual[k] = i ? usual[k] : d[k]!; const v = counts[k] * (d[k]! - usual[k]); sum += v; return v; });
    for (const k of keys) usual[k] = mix(usual[k], d[k]!, 1 / (k === 'own' ? how.water : how.used));
    if (d.quake > 2) sum -= 0.35 * smooth(2, 5, d.quake);
    // (it takes some days to change its mind)
    open = mix(Math.tanh(GAIN * (sum + 0.05)), open, how.slow); const way = open < 0 ? -1 : 1, k = by.reduce((m, v, j) => (v * way > by[m] * way ? j : m), 0);
    return { open, why: d.quake > 2.5 && open < 0 ? { of: 'quake', more: true } : by[k] * way > 0.02 ? { of: keys[k], more: by[k] * counts[keys[k]] > 0 } : null, quake: d.quake };
  });
}
/** and how open it is at a time: it goes over softly from one day to the next */
export const openAt = (opens: number[], t: number): number => { const i = clamp(Math.floor(t), 0, opens.length - 1), was = opens[Math.max(0, i - 1)]; return was + (opens[i] - was) * smooth(0, 1, t - i); };
/** and what that makes of two of them */
export function courseOf(a: Day[], b: Day[]): Tie[] {
  const A = openness(a), B = openness(b), n = Math.min(a.length, b.length);
  // (and what they are to each other they stay for a while: it takes more to begin than to go on)
  let be: Be = 'hesitate';
  return Array.from({ length: n }, (_, i) => { const shaken = Math.max(smooth(2.5, 5, A[i].quake), smooth(2.5, 5, B[i].quake)), pull = clamp(1.25 * (A[i].open + B[i].open) - 0.8 * shaken, -1, 1); be = pull > (be === 'attract' ? 0.02 : 0.24) ? 'attract' : pull < (be === 'repel' ? -0.06 : -0.30) ? 'repel' : 'hesitate'; return { open: [A[i].open, B[i].open], pull, be, why: [A[i].why, B[i].why], shaken }; });
}
/** between one day and the next it goes over softly */
export const pullAt = (course: Tie[], t: number): number => { const i = clamp(Math.floor(t), 0, course.length - 1); return mix(i ? course[i - 1].pull : 0, course[i].pull, smooth(0, 0.7, t - i)); };
export const tieAt = (course: Tie[], t: number): Tie => course[clamp(Math.floor(t), 0, course.length - 1)];

/** What stands beside each of them while it grows: the first stands to the left of the second. `side` is which side of it is seen, in degrees */
export const besideOf = (course: Tie[], side: number, first: boolean): Beside => { const a = side * Math.PI / 180, k = first ? 1 : -1; return { way: [Math.cos(a) * k, 0, -Math.sin(a) * k], pull: course.map((t) => t.pull) }; };
