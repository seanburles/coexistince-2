// What the water does at a place, day by day: the reading that draws the outline of a body (laid.ts).
//
// Water does seven things at the places of this project. It rises and falls, it is warmer than the air, it stands high as a river, it falls as rain, it
// dries away, it is frozen, or its shore moves. Each of them can be read, and each is the outline of one kind of body. At six of the places it is
// measured by somebody: a sensor on the sea floor, three gauges, two satellites. Everywhere else it is reckoned from the weather there.
//
// Whatever is read is brought between nothing and one here, and never by what comes after the day itself: so a body can be grown while
// its month goes by.

import { clamp, smooth, type Day } from './sim.ts';
import { HEAVY, type Laid } from './laid.ts';
import { damp, daysOf, reachOf, thirst, type Ends, type Row, type Year } from './nature.ts';

/** what is usual at a place in each month of the year, out of ten years: from the lowest day to the highest, in ten steps each. Of the rain only the days on which some fell */
export type Usual = Record<string, { wind: number[]; air: number[]; wet: number[] }>;
/** where a day stands among all the days of its month in those years: at nothing the lowest of them, at one the highest */
export function rank(steps: number[], v: number): number {
  const n = steps.length - 1; if (v <= steps[0]) return 0; if (v >= steps[n]) return 1; let i = 0; while (i < n - 1 && steps[i + 1] <= v) i++; return (i + clamp((v - steps[i]) / (steps[i + 1] - steps[i] || 1))) / n;
}

/** The six places where it is measured: what it is, what a body there is by it, and by whom it is read */
export interface Measured { kind: Laid; name: string; unit: string; digits: number; /** who measures it, and where that can be looked up */ by: string; link: string; /** and where one can look at the place itself just now */ live?: { says: string; link: string } }
export const MEASURED: Record<string, Measured> = {
  axial: { kind: 'rooms', name: 'Seafloor', unit: 'cm', digits: 1, by: 'a pressure sensor on the seafloor, Ocean Observatories Initiative', link: 'https://www.pmel.noaa.gov/eoi/rsn/index2.html', live: { says: 'Live video from the seafloor', link: 'https://oceanobservatories.org/streaming-underwater-video/' } },
  'grand-prismatic': { kind: 'mantle', name: 'River above the air', unit: '°C', digits: 1, by: 'a gauge in the Firehole River, USGS', link: 'https://waterdata.usgs.gov/monitoring-location/USGS-06036905/' },
  manaus: { kind: 'waist', name: 'Rio Negro', unit: 'm', digits: 2, by: 'a gauge at Manaus, Agência Nacional de Águas', link: 'https://www.snirh.gov.br/hidrotelemetria/' },
  dallol: { kind: 'shield', name: 'Acid pools', unit: 'm²', digits: 0, by: 'their colour in the pictures of Sentinel-2', link: 'https://earth-search.aws.element84.com/v1' },
  'blood-falls': { kind: 'slit', name: 'Red stain', unit: 'm²', digits: 0, by: 'its colour in the pictures of Sentinel-2', link: 'https://earth-search.aws.element84.com/v1' },
  'great-salt-lake': { kind: 'ledges', name: 'Lake level', unit: 'cm', digits: 1, by: 'a gauge at Saltair, USGS', link: 'https://waterdata.usgs.gov/monitoring-location/USGS-10010000/' },
};
/** and what it is called where it is reckoned */
export const RECKONED: Record<Laid, { name: string; unit: string; digits: number }> = {
  rooms: { name: 'Reach of the sea', unit: 'm', digits: 1 }, mantle: { name: 'Ground above the air', unit: '°C', digits: 1 }, waist: { name: 'River', unit: 'm³/s', digits: 1 },
  basket: { name: 'Rain in four days', unit: 'mm', digits: 0 }, shield: { name: 'What the air took', unit: 'mm', digits: 1 }, slit: { name: 'Frost', unit: '°C', digits: 1 }, ledges: { name: 'Water that stays', unit: 'mm', digits: 0 },
};

const mean = (a: (number | null | undefined)[]): number | null => { const b = a.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)); return b.length ? b.reduce((s, v) => s + v, 0) / b.length : null; };
/** a day that nothing was read on has the reading of the day before; and those before the first, that of the first */
const carried = (a: (number | null)[], or: number): number[] => { const first = a.find((v) => v !== null) ?? or; let last = first; return a.map((v) => (last = v ?? last)); };
const between = (v: number, [a, , b]: Ends, least: number) => (v - Math.min(a, (a + b - least) / 2)) / Math.max(least, b - a);
/** whether it is measured there, for a body of this kind */
export const isMeasured = (place: string, kind: Laid, rows: Row[]): boolean => MEASURED[place]?.kind === kind && (kind === 'mantle' ? rows.some((r) => typeof r.ground === 'number') : rows.some((r) => typeof r.own === 'number'));
/** Whether nobody could see it: it is seen from space there, and there is no picture of any of these days (own.ts). The body stays closed then, and it is said that there is no image, and never that there was nothing */
export const isUnseen = (place: string, kind: Laid, rows: Row[]): boolean => place === 'blood-falls' && kind === 'slit' && rows.every((r) => r.own === null);

/** (where no river is known, it goes by how wet the ground is) */
const dryLand = (rows: Row[]) => rows.every((r) => r.river === null || r.river === undefined);
/** what was read, day by day, in its own measure */
export function readOf(place: string, kind: Laid, rows: Row[], y: Year): (number | null)[] {
  if ((isMeasured(place, kind, rows) && kind !== 'mantle') || isUnseen(place, kind, rows)) return rows.map((r) => r.own ?? null);
  if (kind === 'mantle') return rows.map((r) => { const w = y.sea >= 0.5 ? r.sea ?? r.ground : r.ground ?? r.sea; return typeof w === 'number' ? w - r.air : null; });
  if (kind === 'rooms') return rows.map(reachOf);
  if (kind === 'waist') return dryLand(rows) ? damp(rows, y).map((v) => 100 * v) : rows.map((r) => r.river ?? null);
  if (kind === 'slit') return rows.map((r) => r.air);
  if (kind === 'shield') return rows.map(thirst);
  // (that day and the three before it: it swells as they come, and goes down when they are over)
  if (kind === 'basket') return rows.map((_, i) => rows.slice(Math.max(0, i - 3), i + 1).reduce((s, r) => s + r.wet, 0));
  // (what fell, less what the air took of it: so much more or less than on its first day is held in the ground there)
  let kept = 0; return rows.map((r) => (kept += r.wet - 0.7 * thirst(r)));
}
/** The same as it is said to people: how high the sea floor stands is said from where it stood in the first three days, and how high a lake from where it stood on the first, in centimetres */
export function toldOf(place: string, kind: Laid, rows: Row[], y: Year): { name: string; unit: string; digits: number; values: (number | null)[]; measured: boolean } {
  const read = readOf(place, kind, rows, y), measured = isMeasured(place, kind, rows), m = measured || isUnseen(place, kind, rows) ? MEASURED[place] : { ...RECKONED[kind], ...(kind === 'mantle' && y.sea >= 0.5 ? { name: 'Sea above the air' } : kind === 'waist' && dryLand(rows) ? { name: 'Wet ground', unit: '%', digits: 0 } : {}) }, first = mean(read.slice(0, 3)) ?? 0;
  const from = measured && kind === 'rooms' ? first : measured && kind === 'ledges' ? read.find((v) => v !== null) ?? 0 : null;
  return { name: m.name, unit: m.unit, digits: m.digits, measured, values: from === null ? read : read.map((v) => (v === null ? null : (v - from) * 100)) };
}
/** And how much that is, from nothing to one. `each` is how many days are taken together as one: what is reckoned over some days goes by those */
export function levelsOf(place: string, kind: Laid, rows: Row[], y: Year, each = 1): number[] {
  const read = readOf(place, kind, rows, y), some: (number | null)[] = []; for (let i = 0; i < read.length; i += each) some.push(mean(read.slice(i, i + each)));
  if (isUnseen(place, kind, rows)) return some.map(() => 0); const measured = isMeasured(place, kind, rows), over = (a: number[], n: number) => a.map((_, i) => mean(a.slice(Math.max(0, i - n + 1), i + 1))!), e = y.ends;
  if (measured) {
    const v = carried(some, 0);
    // (how far the sea floor has risen or fallen since the first three days, as the mean of the last three. Nine centimetres are the whole of it, in every month)
    if (kind === 'rooms') { const first = mean(v.slice(0, 3))!; return over(v, 3).map((q) => clamp(0.55 + (q - first) * 100 / 9, 0.16, 1)); }
    if (kind === 'mantle') return v.map((q) => clamp(q / 30));
    // (between the lowest that the river has ever stood at Manaus and the highest)
    if (kind === 'waist') return v.map((q) => clamp((q - 12.11) / (30.02 - 12.11)));
    if (kind === 'shield') return v.map((q) => clamp(Math.sqrt(q / 30000)));
    if (kind === 'slit') return v.map((q) => clamp(Math.sqrt(q / 25000)));
    return v.map((q) => clamp(0.5 + (q - v[0]) / 0.366));
  }
  // (half by how high it stands against the year, and half by how far that is from what it was in the days before: so a calm month has its rooms too)
  if (kind === 'rooms') { const w = e.reach ?? [0.5, 1, 1.5], v = over(carried(some, w[1]), 2); let slow = v[0]; return v.map((q) => { slow += (q - slow) * 0.16 * each; return clamp(0.10 + 0.52 * between(slow, w, 0.4) + 0.90 * (q - slow) / Math.max(0.4, w[2] - w[0]), 0.05, 1); }); }
  if (kind === 'mantle') return carried(some, 0).map((q) => clamp(0.10 + q / 26, 0.06, 0.60));
  if (kind === 'waist') { const r = e.river; if (dryLand(rows) || !r) return over(damp(rows, y).filter((_, i) => i % each === 0), 3).map((q) => clamp(0.1 + 0.75 * q)); const l = (q: number) => Math.log(Math.max(1e-3, q)); return carried(some, r[1]).map((q) => clamp(0.12 + 0.66 * between(l(q), r.map(l) as Ends, 0.7), 0.05, 1)); }
  // (twelve millimetres in a day is as much as the air takes anywhere. Half of it goes by that, and half by how far a day is from those before it: so no two deserts have one outline)
  if (kind === 'shield') { const v = carried(some, 4); let slow = v[0]; return v.map((q) => { slow += (q - slow) * 0.16 * each; return clamp(0.10 + 0.62 * q / 12 + 0.17 * (q - slow), 0.04, 1); }); }
  if (kind === 'basket') return carried(some, 0).map((q) => clamp(Math.log1p(q / 6) / Math.log1p(25)));
  if (kind === 'slit') return over(carried(some, -10), 3).map((q) => smooth(-34, 8, q));
  return carried(some, 0).map((q) => 0.5 + 0.5 * Math.tanh(q / 75));
}

/** The days of a body as its growing takes them: each reading of the weather where it stands among the same month of ten years, and with it what the water did. Some days can be taken together as one (`each`): a season is grown three days at a time */
export function laidDays(place: string, kind: Laid, rows: Row[], y: Year, usual?: Usual | null, ph?: number | null, each = 1): Day[] {
  const all = daysOf(rows, y, ph).map((d, i) => {
    const r = rows[i], u = usual?.[r.date.slice(5, 7)], hard = r.wet >= HEAVY ? 1 : 0, heat = r.sea ?? (kind === 'mantle' ? r.ground : null) ?? r.air; if (!u) return { ...d, wz: 0.6 * d.wz, mm: r.wet, heat, hard };
    const wind = rank(u.wind, r.wind), warm = rank(u.air, r.air), k = wind / Math.max(1, r.wind); return { ...d, warm, cold: 1 - warm, wet: r.wet < 0.2 ? 0 : 0.2 + 0.8 * rank(u.wet, r.wet), wind, wx: r.u * k, wz: -0.6 * r.v * k, mm: r.wet, heat, hard };
  }), own = levelsOf(place, kind, rows, y, each);
  if (each === 1) return all.map((d, i) => ({ ...d, own: own[i] }));
  // (a storm of one day is a storm still, and so is a downpour, and an earthquake: of these the strongest day counts, and of the others the mean)
  return own.map((q, b) => { const d = all.slice(b * each, b * each + each), m = (k: keyof Day) => mean(d.map((x) => x[k])) ?? 0, most = (k: keyof Day) => Math.max(...d.map((x) => x[k] ?? 0)); return { warm: m('warm'), flow: m('flow'), cold: m('cold'), wet: most('wet'), wind: most('wind'), wx: m('wx'), wz: m('wz'), quake: most('quake'), blow: m('blow'), moist: m('moist'), mm: d.reduce((s, x) => s + (x.mm ?? 0), 0), heat: m('heat'), hard: d.reduce((s, x) => s + (x.hard ?? 0), 0), own: q, ...(d[0].acid === undefined ? {} : { acid: m('acid') }) }; });
}
