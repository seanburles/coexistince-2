// What was measured of the water at the places where somebody measures it, out of the file in which that is kept (own.json: written by
// scripts/water.ts). It is for the server and for the scripts: a body has its own readings with it, in its days.

import kept from './own.json' with { type: 'json' };
import { clamp } from './sim.ts';

type Days = Record<string, Record<string, (number | null)[]>>;
interface Area { area: number; images: number; pools?: number[][] }
const days = kept.days as unknown as Days, months = kept.months as unknown as Record<string, Record<string, Area>>;
/** where somebody measures it, apart from the river by Grand Prismatic, whose warmth is read as the warmth of its ground (see month.ts) */
export const OWN = ['axial', 'manaus', 'great-salt-lake', 'dallol', 'blood-falls'];
/** this much of its days have to have been measured, and twenty of them at least, or it is as if none had */
const ENOUGH = 0.64, enough = (v: (number | null)[]): boolean => v.filter((q) => q !== null).length >= Math.max(20, ENOUGH * v.length);

const on = (key: string, date: string): number | null => days[key]?.[date.slice(0, 7)]?.[Number(date.slice(8)) - 1] ?? null;
/** It is one sensor for all of a body's days. Where one day stands apart from both the day before and the day after by more than eight centimetres, and those agree, it was the sensor that failed */
function floor(dates: string[]): (number | null)[] | null {
  for (const key of ['axial.ashes', 'axial.caldera']) {
    const v = dates.map((d) => on(key, d)); if (!enough(v)) continue;
    for (let i = 1; i < v.length - 1; i++) { const [a, b, c] = [v[i - 1], v[i], v[i + 1]]; if (a !== null && b !== null && c !== null && Math.abs(b - a) > 0.08 && Math.abs(b - c) > 0.08 && Math.abs(a - c) < 0.04) v[i] = (a + c) / 2; }
    return v;
  }
  return null;
}
/** An area is known once a month. All days of one month have what was measured in it; and over several it goes from the middle of one to the middle of the next */
function area(place: string, dates: string[]): (number | null)[] | null {
  const by = months[place] ?? {}, all = [...new Set(dates.map((d) => d.slice(0, 7)))]; if (all.length === 1) return by[all[0]]?.images ? dates.map(() => by[all[0]].area) : null;
  const at = all.filter((m) => by[m]?.images).map((m) => ({ t: Date.parse(`${m}-15T12:00:00Z`), v: by[m].area })); if (at.length < all.length * ENOUGH) return null;
  return dates.map((d) => { const t = Date.parse(`${d}T12:00:00Z`), k = at.findIndex((q) => q.t >= t); if (k === 0) return at[0].v; if (k < 0) return at.at(-1)!.v; const a = at[k - 1], b = at[k]; return Math.round(a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t)); });
}
/** Whether there is no picture at all of these days, though they are among those that were looked for. At Blood Falls that is so for half of the year, when the sun stands low there or does not rise. It is not as if nothing had been there, and it is said so (`isUnseen` in water.ts) */
const unseen = (place: string, dates: string[]): boolean => { if (place !== 'blood-falls') return false; const by = months[place], has = Object.keys(by).sort(); return dates.every((d) => { const m = d.slice(0, 7); return m >= has[0] && m <= has.at(-1)! && !by[m]?.images; }); };
/** what was measured on each of these days, or nothing at all */
export function ownOf(place: string, dates: string[]): (number | null)[] | null {
  if (place === 'axial') return floor(dates); if (place === 'dallol' || place === 'blood-falls') return area(place, dates) ?? (unseen(place, dates) ? dates.map(() => null) : null);
  const v = dates.map((d) => on(place, d)); return enough(v) ? v : null;
}
/** in how many pictures an area was measured in those months */
export const imagesOf = (place: string, dates: string[]): number => [...new Set(dates.map((d) => d.slice(0, 7)))].reduce((s, m) => s + (months[place]?.[m]?.images ?? 0), 0);
/** The pools that lay at Dallol in those months, one by one: where, from the south of the field to its north (a month after another), how far to the west or the east of its middle, from -1 to 1, and how large, from nothing to one */
export function marksOf(place: string, dates: string[]): number[][] | undefined {
  const all = [...new Set(dates.map((d) => d.slice(0, 7)))], by = all.map((m) => months[place]?.[m]?.pools ?? []); if (place !== 'dallol') return undefined; if (!by.some((p) => p.length)) return [];
  // (between the furthest north and the furthest south that any was ever seen there: so each lies on the body where it lay in the field)
  const rows = Object.values(months[place]).flatMap((m) => m.pools ?? []).map((p) => p[0]), lo = Math.min(...rows), hi = Math.max(...rows), round = (v: number) => Math.round(v * 1000) / 1000;
  return by.flatMap((pools, k) => { const sum = pools.reduce((a, p) => a + p[2], 0), mid = pools.reduce((a, p) => a + p[1] * p[2], 0) / sum; return pools.map((p) => [round((k + 1 - (p[0] - lo) / Math.max(1, hi - lo)) / all.length), round(clamp((p[1] - mid) / 120, -1, 1)), round(clamp(Math.sqrt(p[2] / 25000)))]); }).sort((a, b) => a[0] - b[0]);
}
