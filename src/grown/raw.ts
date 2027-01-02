// What a body of bone and sheets is said to be, and how its days are read: alike for all of the seven kinds. How each of them is put together
// stands in a file of its own (coiled.ts, folded.ts, branched.ts, netted.ts, foamed.ts, cracked.ts, twisted.ts), and what is made of that in rawbody.ts.
//
// They are raw organisms, and none of them is a figure. None has a head, arms or legs; and nothing on one may look like an eye, a face, a beak or a
// skull, at any age, from any side that it is shown from, by day, in black light or in X-ray. What that asks for stands in the README, under *No faces*.

import type { Build, By } from './plans.ts';
import { clamp, mix, smooth, type Day } from './sim.ts';
import type { Sheet, V3 } from './sheets.ts';
import type { Hollow, Strands } from './bars.ts';
import type { Salt } from './salts.ts';
import type { Walled } from './walled.ts';

export interface Panel extends Sheet { /** on which side of the body, and of which piece of it, from its middle outward */ side: 1 | -1; ring: number; /** the columns that a rib holds */ held: number[]; /** its first day */ from: number; /** it is stretched between two bars, and has no edge at its sides */ taut?: boolean; /** how far its edge is drawn in between what holds it, for good */ drawn?: number }
export interface Raw {
  strands: Strands[]; hollows: Hollow[]; panels: Panel[]; /** what lives between its bars: x, y, z, how thick, and the day */ soft: Strands[];
  /** where its days lie: x, y, z of the middle, how far it reaches to the side and to the front there, and the day; and from where to where the day can be measured */ line: number[]; across: number[];
  /** its thorns: from which day on each is there, where it sets out, and whether that was for the wind of that day */ thorns: { day: number; at: V3; wind: boolean; /** which of the thorns of its wall that is, if it has one (walled.ts) */ of?: number; /** it stands there for no day of its own: it is counted, and nothing is told at it */ plain?: boolean }[];
  /** its bone, if that is a wall and not bars (walled.ts): as it lies on the last day; or as far as it had come by a day, and no thinner than twice that */ built?: (upTo?: number, least?: number) => Walled; /** and where such a wall is: x, y, z, how far round that, and the day. How far what lives in it can swell */ hull?: number[]; room?: number; /** its first threads stand well apart, and have not met: the ball that it begins as is as broad as they reach, and holds them until they have */ held?: boolean; /** it goes through so many of its own days in each of the calendar, if it is a net between two others (knit.ts) */ pace?: number; /** its wall is a tube, that is laid at its mouth: the ball goes into that, and along with it. Where the middle of it lies, how far that is from its inner side, and the day, for the first days */ tube?: number[]; /** how fine the grid is in which what lives in it is worked out, if not as usual: large lobes need no fine one */ flesh?: number; /** and over how far two parts of it melt together */ melts?: number; /** in how many days a place of it has come to two thirds of its thickness, if not as usual (FILLS in rawbody.ts) */ fills?: number; /** and whether it comes as fine as a hair, and gets wide only after some days */ hair?: boolean; /** and where it ends while it grows it is round, as a dome is, and not drawn out */ domed?: boolean; /** and some parts of it do not come with that end, but go out from the rest on a day of their own: into a horn, once that stands */ goes?: boolean; /** and as long as the wall about it is a soft film there is more room than there will be: how far from its middle line it may come for so long, at each place of its first strand, and for what part of the usual way its end is a dome there (two numbers a place) */ young?: Float32Array; /** as long as its wall is soft what lives in it goes only so far out, against what it will: else it would lie in the wall */ slim?: number;
  /** its meshes, if it is a net: as the larger openings of a wall are (walled.ts). What lives in it swells out of those that have a rim. And how fine the grid is in which its bars are worked out, and over how far they melt together, if not as usual */ gaps?: Walled['outlets']; fine?: [cube: number, flow: number]; /** where two of its bars lie in one another they count as one, and are no thicker for it (bars.ts) */ asOne?: boolean; /** where its thorns end: x, y, z. All of them are to be in its picture */ tips?: number[];
  /** salt that has set on it, crystal by crystal (salts.ts) */ salts?: Salt[]; /** and what else can be told of a day at some place on it, besides its thorns (for how many measured pools it is, if it is for such) */ marks?: { day: number; at: V3; wind: boolean; pools?: number; /** the ground shook on that day */ shook?: boolean }[];
  /** what is laid after this day has no skin over it (skin.ts), and nothing that lives shines on it from within */ bare?: number;
  /** its long openings stay open, and nothing swells out of them; what lives in it can be seen through them */ open?: boolean;
  /** what lives in it comes out of its pores in beads: how likely at a place, that looks some way; and how many of them */ beads?: { likes(at: V3, n: V3): number; many: number };
}

/** what a maker has moved on it: by how many times something is more for that, or less (hands.ts); and how fast it grows, by how much there is of what it is made by, and by how many days it has for it */
export const handOf = (build?: Build) => { const by: By = build?.by ?? {}; return { by, times: (k: keyof By, much: number) => 2 ** ((by[k] ?? 0) * much), much: (k: keyof By) => by[k] ?? 0 }; };
export const paceOf = (days: Day[], build?: Build): number => mix(0.94, 1.06, build?.size ?? 0.5) * (build?.part ? build.part * 31 / Math.max(4, days.length) : 1);

/** a sheet is laid so many days after the bone that holds it: that has to be there first */
export const AFTER = 1.3;

/** a line of values that is gone through evenly: said at some times, and read off smoothly between them */
export function curve(f: (t: number) => number, from: number, to: number, n: number): (t: number) => number { const v = Float64Array.from({ length: n + 3 }, (_, i) => f(mix(from, to, (i - 1) / n))); return (t) => { const q = clamp((t - from) / (to - from)) * n, i = Math.min(n - 1, Math.floor(q)), u = q - i, a = v[i], b = v[i + 1], c = v[i + 2], d = v[i + 3]; return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); }; }
/** a number as a kept file has it (keep.ts). A body is grown from numbers like that from the first, so that one that is read back is the same to the last pore */
export const near = (v: number): number => Math.round(v * 1e6) / 1e6;
/** the furthest that what lives in a body can be moved by all that makes it swell (rawbody.ts says how much of that there is room for at each place of it, live.ts moves it) */
export const AMPLE = 0.090;
/** How old something looks is the second number of its kind (rawbody.ts). On a wall that is drawn only as far as it has come by then (`stood`, in bars.ts) that says too how long ago it was laid: for so many days each of them counts by so much, and it
 *  is less than nothing until they are over. So where it is laid just now it is less than nothing by all of them */
export const SINCE = { days: 4, by: 0.1 } as const;
/** and that said so to the card: how many days ago it was laid (less than nothing: it is still to come) */
export const since = (old: string) => `(${old} * ${(1 / SINCE.by).toFixed(1)} + ${SINCE.days.toFixed(1)})`;
export const unit = (a: ArrayLike<number>): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export type Said = 'wet' | 'cold' | 'wind' | 'wx' | 'wz' | 'own' | 'warm' | 'moist';
/** a reading at any time between two days: it goes over softly from the one to the next */
export const said = (days: Day[], name: Said, t: number): number => { const i = clamp(Math.floor(t), 0, days.length - 1), j = Math.min(days.length - 1, i + 1), f = clamp(t - i); return mix(days[i][name] ?? 0.5, days[j][name] ?? 0.5, f * f * (3 - 2 * f)); };

// --- What the weather does to all of them alike, whatever their own water makes of them. (The cold lays their bone thicker too: each of them takes that where it lays its bone.) ---
/** Rain keeps a wall open. The wetter a day was, the more of its cells have a pore, and the wider these are; and where nothing fell for some days it closes to a shell */
export const openBy = (wet: number): { share: number; wide: number } => ({ share: mix(0.55, 1, smooth(0, 0.55, wet)), wide: mix(0.74, 1.20, wet) });
/** how thick what lives in a body is, so far from where it begins: it begins round, and is not cut off there */
export const begun = (r: number, on: number): number => Math.max(0.004, r * Math.sqrt(Math.max(0, 1 - (1 - clamp(on / Math.max(1e-6, 0.9 * r))) ** 2)));
/** The damper the air was, the fuller is what lives in it */
export const fullBy = (moist: number): number => mix(0.74, 1, moist);
/** Sour water takes from its bone, and water full of lime adds to it: how many times as stout it is for that */
export const boneBy = (days: Day[]): number => 2 ** (-0.30 * days.reduce((s, d) => s + (d.acid ?? 0), 0) / Math.max(1, days.length));
/** The end that grows goes along with the wind of its day: how far the middle of a body lies to the side for that at any height, and how far to the front. `ends` are its places, as each of its two ends laid them from the first day outward; they set out straight */
export function leansBy(days: Day[], ends: { t: number; y: number }[][], much: number): (y: number) => [x: number, z: number] {
  const all = ends.map((places) => { const Y = new Float64Array(places.length), X = new Float64Array(places.length), Z = new Float64Array(places.length); for (let i = 1; i < places.length; i++) { const { t, y } = places[i], on = Math.abs(y - places[i - 1].y) * much * smooth(0, 0.16, Math.abs(y)); Y[i] = Math.abs(y); X[i] = X[i - 1] + said(days, 'wx', t) * on; Z[i] = Z[i - 1] + said(days, 'wz', t) * on; } return { Y, X, Z }; });
  return (y) => { const { Y, X, Z } = all[y < 0 ? 1 : 0], q = Math.abs(y); let a = 0, b = Y.length - 1; if (q >= Y[b]) return [X[b], Z[b]]; while (b - a > 1) { const m = (a + b) >> 1; if (Y[m] <= q) a = m; else b = m; } const f = clamp((q - Y[a]) / (Y[b] - Y[a] || 1)); return [mix(X[a], X[b], f), mix(Z[a], Z[b], f)]; };
}

/** what sets on the day of an earthquake comes out thicker, and stays so: by how much, at any time */
export const seams = (days: Day[]) => { const all = days.flatMap((d, i) => (d.quake > 0 ? [[i + 0.5, 0.42 * clamp(d.quake / 3)]] : [])); return (t: number): number => all.reduce((s, [at, much]) => s + much * Math.exp(-(((t - at) / 0.42) ** 2)), 0); };

/** the days on which a reading had begun to rise again: it is known on the day itself, and not only afterwards */
export function rises(days: Day[], by = 0.08): number[] { const out: number[] = []; let low = 1, high = 0, up = false; days.forEach((d, i) => { const v = d.own ?? 0.5; if (up) { high = Math.max(high, v); if (v < high - by) { up = false; low = v; } } else { low = Math.min(low, v); if (v > low + by) { up = true; high = v; if (i && (!out.length || i - out[out.length - 1] > 2)) out.push(i); } } }); return out; }
