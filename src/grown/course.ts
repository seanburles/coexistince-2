// What two bodies are to each other, day by day.
//
// A body is open on some days and closed on others, and its own place decides which: rain opens it, and water that runs high, and
// warm ground; wind closes it, and cold. One of the seven kinds goes most of all by the water of its place, by which it grows: it
// opens while that comes, and closes while it goes. It goes by what has changed. What is always so at its place it is used to, and does not feel.
// Two that are open are drawn together; two that are closed keep apart; and where one is open and the other closed they come, and
// stop, and go back. An earthquake at either place makes both of them shrink from one another. No day knows of those after it.
//
// And whenever they come together something comes of it, and that goes by their two waters:
//
//   Water runs from where it stands high to where it stands low: so the one whose water stands the higher gives, and the other takes. It
//   swells, and lays its days broader; and the first draws in, and lays them slimmer. Of that something stays.
//   Where the one water is sour and the other is not, both of them lose their colour where they touch.
//   And if they stay together for a quarter of their time, two whose waters are alike become one. Two whose waters are far apart make a new one,
//   that is neither: the weaker water gives it its shape, and the stronger one its wall.

import type { Stance } from './frame.ts';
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

/** What stands beside each of them while it grows: the first stands to the left of the second. `held` is how it is held there: so the way to the other one, as that lies in itself, is what turning it back makes of straight across */
export function besideOf(course: Tie[], held: Stance, first: boolean, fed?: number[]): Beside {
  const [t, r, l] = [held.turn, held.rise, held.lean].map((v) => v * Math.PI / 180), k = first ? 1 : -1, x = Math.cos(l) * k, y = Math.sin(l) * Math.cos(r) * k, z = -Math.sin(l) * Math.sin(r) * k;
  return { way: [x * Math.cos(t) + z * Math.sin(t), y, -x * Math.sin(t) + z * Math.cos(t)], pull: course.map((t) => t.pull), ...(fed?.some((v) => v) ? { fed } : {}) };
}

/** What comes of it when they are together: the one gives to the other; both of them grow pale where they touch; they become one; or they make a new one */
export type Does = 'gives' | 'pales' | 'joins' | 'makes';
/** from the beginning of which day, and to the end of which; and which of the two gives (or, of a new one, whose wall that has): the one whose water stood the higher while they were together */
export interface Deed { does: Does; from: number; to: number; who: 0 | 1; /** of two that become one: their waters are in balance. Then they can grow together, if one of them has something to reach over with (knit.ts) */ even?: true }
/** How far apart in pH two waters are that are alike, and two that are not; and for what part of all their days two have to be together, one day after another, for the rest to come of it */
export const ALIKE = 1, UNLIKE = 3, STAY = 7 / 31;
/** And how near one another they have to be for nothing to even out between them: such two are in balance */
export const EVEN = 0.25;
/** how far apart two waters are, in hundredths of a pH, that is as fine as anyone reads it */
export const apart = (a: number, b: number): number => Math.round(Math.abs(a - b) * 100) / 100;
/** (where nobody knows how sour one of the waters is, they are taken for neither alike nor unlike) */
export function deedsOf(course: Tie[], a: Day[], b: Day[], ph: [number | undefined, number | undefined]): Deed[] {
  const n = course.length, stay = Math.round(STAY * n), far = ph[0] === undefined || ph[1] === undefined ? (ALIKE + UNLIKE) / 2 : apart(ph[0], ph[1]), all: Deed[] = [], stood = (d: Day[], i: number, j: number) => { let s = 0; for (let k = i; k <= j; k++) s += d[k].own ?? 0.5; return s / (j - i + 1); }, more = (i: number, j: number): 0 | 1 => (stood(a, i, j) >= stood(b, i, j) ? 0 : 1);
  for (let i = 0; i < n; i++) {
    if (course[i].be !== 'attract') continue; let j = i; while (j + 1 < n && course[j + 1].be === 'attract') j++;
    all.push({ does: far >= UNLIKE ? 'pales' : 'gives', from: i, to: j + 1, who: more(i, i) }); const day = i + stay;
    if (day <= j && a[0].own !== undefined && b[0].own !== undefined && !all.some((d) => d.does === 'joins' || d.does === 'makes')) { if (far <= ALIKE) { all.push({ does: 'joins', from: day, to: n, who: more(i, day), ...(far <= EVEN ? { even: true as const } : {}) }); all[all.length - 2].to = day; break; } if (far >= UNLIKE) all.push({ does: 'makes', from: day, to: n, who: more(i, day) }); }
    i = j;
  }
  return all;
}
/** Two bodies through all of their days: what they are to each other on each, and what comes of it. (Two that have become one do not part again) */
export function meetingOf(a: Day[], b: Day[], ph: [number | undefined, number | undefined]): { course: Tie[]; deeds: Deed[] } {
  const course = courseOf(a, b), deeds = deedsOf(course, a, b, ph), one = deeds.find((d) => d.does === 'joins'); return { deeds, course: one ? course.map((t, i) => (i < one.from ? t : { ...t, be: 'attract', pull: Math.max(t.pull, 0.3) })) : course };
}
/** how much of what one has had, or has given, stays when that is over; in how many days it comes, and goes; and how much either gives to the new one that they make */
const STAYS = 0.36, COMES = 2.4, GOES = 4, TO_IT = 0.55;
/** How much the first of them (0) or the second (1) has had of the other by a time, up to one, or has given, down to less one */
export function fedAt(deeds: Deed[], who: 0 | 1, t: number): number {
  let now = 0, left = 0; for (const d of deeds) { if (t <= d.from) continue; const way = d.does === 'gives' ? (d.who === who ? -1 : 1) : d.does === 'makes' ? -TO_IT : 0; if (!way) continue; const came = smooth(0, COMES, Math.min(t, d.to) - d.from), over = smooth(0, GOES, t - d.to); now += way * came * (1 - over); left = mix(left, way * STAYS, came * over); }
  return clamp(now + left, -1, 1);
}
/** How pale the two have grown by a time from waters that do not agree, up to one: it comes over them while they are together, and most of it goes again */
export function paleAt(deeds: Deed[], t: number): number {
  let now = 0; for (const d of deeds) { if (d.does !== 'pales' || t <= d.from) continue; now = Math.max(now, smooth(0, COMES, Math.min(t, d.to) - d.from) * mix(1, STAYS, smooth(0, GOES, t - d.to))); } return now;
}
export const fedOf = (deeds: Deed[], who: 0 | 1, days: number): number[] => Array.from({ length: days }, (_, i) => Math.round(1000 * fedAt(deeds, who, i + 1)) / 1000);
