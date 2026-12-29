// What is said of a body's days: every word of it true to how a body grows (sim.ts, net.ts) and to what draws two of them together (course.ts).

import type { Tie, Why } from './course.ts';
import { climate, driveOf, type Row } from './nature.ts';
import { drives, warms, type Place } from './places.ts';

export const number = (v: number, digits = 1): string => (Math.abs(v) < 0.5 * 10 ** -digits ? '0' : v.toFixed(digits).replace('-', '−'));
export const dated = (date: string, how: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }): string => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { ...how, timeZone: 'UTC' });

/** a reading of a day, and what of the body it changes */
export interface Said { name: string; value: string; unit: string; does: string }
/** whether what fell that day fell as snow */
const snowy = (r: Row) => r.snow > 0.05 && r.snow >= r.rain * 0.5;
export function readingsOf(p: Place, r: Row): Said[] {
  const d = drives(p), f = d.of(r), all: Said[] = [
    { name: 'Wind', value: number(r.wind, 0), unit: 'km/h', does: 'points' },
    { name: d.name, value: f === null || f === undefined ? '—' : number(f, d.unit === 'MJ/m²' ? 0 : f < 1 ? 2 : 1), unit: d.unit, does: 'speed of growth' },
    snowy(r) ? { name: 'Snow', value: number(r.snow), unit: 'cm', does: 'pores' } : { name: 'Rain', value: number(r.wet), unit: 'mm', does: 'pores' },
    { name: warms(p).name, value: r.ground === null || r.ground === undefined ? '—' : number(r.ground), unit: '°C', does: 'reach of its tissue' },
    { name: 'Air', value: number(r.air), unit: '°C', does: 'thickness of its bone' },
  ];
  // (only one that is felt there, as `daysOf` has it)
  if (shaken(r)) all.push({ name: 'Earthquake', value: number(r.magnitude), unit: '', does: 'a seam that stays' });
  return all;
}
export const shaken = (r: Row) => r.quakes > 0 && r.magnitude - 1.6 * Math.log10(Math.max(1, (r.off ?? 150) / 30)) > 1;
/** all that has fallen there so far */
export function fallen(rows: Row[], day: number): string {
  let snow = 0, wet = 0; for (const r of rows.slice(0, day)) { snow += r.snow; wet += r.wet; } const all = rows.reduce((s, r) => s + (snowy(r) ? 1 : r.wet > 0.05 ? -1 : 0), 0);
  return all > 0 ? `snow ${number(snow)} cm` : `rain ${number(wet)} mm`;
}

/** what it is about its days that opens a body, or closes it: and whether that is one thing or several */
function cause(p: Place, w: NonNullable<Why>, r: Row): [string, boolean] {
  const d = drives(p), t = warms(p);
  switch (w.of) {
    case 'wet': return w.more ? [snowy(r) ? 'snow' : 'rain', false] : ['dry weather', false];
    case 'flow': return [w.more ? d.more : d.less, (w.more ? d.more : d.less).endsWith('waves')];
    case 'warm': return [w.more ? t.more : t.less, false];
    case 'wind': return [w.more ? 'wind' : 'still air', false];
    case 'cold': return [w.more ? 'cold' : 'milder air', false];
    default: return ['an earthquake', false];
  }
}
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
/** why a body is open that day, or closed */
function said(p: Place, who: string, r: Row, open: number, why: Why): { what: string; does: string; who: string } | null { if (!why) return null; const [what, many] = cause(p, why, r); return { what: capital(what), does: `${open >= 0 ? 'open' : 'close'}${many ? '' : 's'}`, who }; }
export const BEING = { attract: 'Attracting', hesitate: 'Hesitating', repel: 'Repelling' } as const;
/** Why two of them are to each other what they are. Where they are drawn together that is what opens them; where they keep apart, what closes them; and where they hesitate, it is both */
export function between(tie: Tie, places: [Place, Place], rows: [Row, Row], names: [string, string]): string {
  const all = [0, 1].filter((i) => (tie.be === 'attract' ? tie.open[i] > 0 : tie.be === 'repel' ? tie.open[i] < 0 : true)).map((i) => said(places[i], names[i], rows[i], tie.open[i], tie.why[i])).filter((s) => s !== null);
  if (all.length === 2 && all[0].what === all[1].what && all[0].does === all[1].does) return `${all[0].what} ${all[0].does} both.`;
  return all.map((s) => `${s.what} ${s.does} ${s.who}.`).join(' ');
}

// --- a body by itself: what kind its year made of it, and what each reading of its month did ---

/** What its place's year makes of any body that is born there (`habitOf` in nature.ts): how it holds itself, and then what is furthest from the middle there, two things at the most */
export function kindOf(p: Place): string {
  const c = climate(p.year), all: [number, string][] = [
    [c.rain - 0.6, 'Rain lets its pores grow wide, and its points curl.'], [c.dry - 0.6, 'The air is so dry that its points are long, bare needles.'],
    [(1 - c.wind) * c.rain - 0.55, 'The air is still and wet, and its skin is blown full like a bubble.'], [c.wind - 0.6, 'Strong wind stretches its skin between them like a tent.'],
    [c.tree - 0.55, 'Among trees it grows tall.'], [0.32 - c.warm, 'The cold makes it stout.'], [c.warm * c.rain - 0.55, 'It is warm and wet, and there is much life in it.'],
    [c.light - 0.65, 'The light of its year comes all at once, and so do its points.'],
  ];
  return [c.sea > 0.8 ? 'It is born at sea: its points hang, as those of what floats do.' : c.sea > 0.3 ? 'It is born where land and sea meet: its points stand out to all sides.' : 'It is born on land: it stands on one long point, and the others turn up toward the light.', ...all.filter(([much]) => much > 0).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, s]) => s)].join(' ');
}

/** one reading through all of a body's days, for whoever draws it */
export interface Through {
  key: 'wind' | 'flow' | 'wet' | 'warm' | 'cold' | 'quake'; name: string; unit: string; digits: number; /** as a line, or as a column to each day */ as: 'line' | 'columns';
  values: (number | null)[]; /** the ends of its scale, and a line across it that means something */ from: number; to: number; at?: { v: number; says: string }; /** what it does to any body, and what it did in this month */ does: string; said: string;
}
/** the ends of a scale: round numbers, a little wider than what lies between them */
function ends(values: (number | null)[], nought: boolean, least: number): [number, number] {
  const all = values.filter((v): v is number => v !== null), lo = nought ? 0 : Math.min(...all), hi = Math.max(...all, lo + (nought ? least : 0)), mid = (lo + hi) / 2, wide = Math.max(least, hi - lo), a = nought ? 0 : mid - wide / 2, b = nought ? hi : mid + wide / 2, rough = (b - a) / 5, size = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 5, 10].map((k) => k * size).find((s) => s >= rough - 1e-9)!, neat = (v: number) => Math.round(v * step * 1e6) / 1e6;
  return [neat(Math.floor(a / step + 1e-9)), neat(Math.ceil(b / step - 1e-9))];
}
export function monthOf(p: Place, rows: Row[]): Through[] {
  const d = drives(p), kind = driveOf(p.year), t = warms(p), on = (i: number) => dated(rows[i].date), top = (v: (number | null)[]) => v.reduce<number>((m, x, i) => (x !== null && (v[m] === null || x > v[m]!) ? i : m), 0), low = (v: (number | null)[]) => v.reduce<number>((m, x, i) => (x !== null && (v[m] === null || x < v[m]!) ? i : m), 0);
  const of = (f: (r: Row) => number | null | undefined) => rows.map((r) => f(r) ?? null), wind = of((r) => r.wind), flow = of(d.of), wet = of((r) => r.wet), warm = of((r) => r.ground), air = of((r) => r.air), quake = of((r) => (shaken(r) ? r.magnitude : null)), all: Through[] = [];
  const f = Math.max(...flow.map((v) => v ?? 0)) < 1 ? 2 : 1, sum = wet.reduce<number>((s, v) => s + (v ?? 0), 0), snows = rows.some((r) => r.snow > 0.05), rains = rows.some((r) => r.rain > 0.05), cold = air.filter((v) => v! < 4).length, [windy, flows, wets, warmest, coldest] = [top(wind), top(flow), top(wet), top(warm), low(air)];
  const add = (key: Through['key'], name: string, unit: string, digits: number, as: Through['as'], values: (number | null)[], nought: boolean, least: number, does: string, said: string, at?: Through['at']) => { const [from, to] = ends(values, nought, least); all.push({ key, name, unit, digits, as, values, from, to, ...(at && at.v > from && at.v < to ? { at } : {}), does, said }); };
  add('wind', 'Wind', 'km/h', 0, 'line', wind, true, 5, 'Points begin each time the wind has run far enough, and the harder it blows the more come at once.', `It blew hardest on ${on(windy)}, ${number(wind[windy]!, 0)} km/h.`);
  if (flow.some((v) => v !== null)) add('flow', d.name, d.unit, f, 'line', flow, true, 0.1, kind === 'sun' ? 'The light sets how fast it grows.' : kind === 'waves' ? 'The waves set how fast it grows.' : `The ${d.name.toLowerCase()} sets how fast it grows.`, `${kind === 'waves' ? 'They were highest' : kind === 'river' ? 'It ran highest' : 'It was strongest'} on ${on(flows)}, ${number(flow[flows]!, f)} ${d.unit}.`);
  add('wet', snows && rains ? 'Rain and snow' : snows ? 'Snow' : 'Rain', 'mm', 1, 'columns', wet, true, 5, 'What falls on its youngest walls melts some of them, and two pores become one.', sum < 0.05 ? 'Nothing fell in all its days.' : sum < 3 ? `Hardly any fell: ${number(sum)} mm in all its days.` : `${number(sum, 0)} mm ${snows ? `of water fell as ${rains ? 'rain and snow' : 'snow'}` : 'fell'}, most of it on ${on(wets)}.`);
  if (warm.some((v) => v !== null)) add('warm', t.name, '°C', 1, 'line', warm, false, 2, `The warmer the ${t.name.toLowerCase()}, the further living tissue reaches up into its points.`, `It was warmest on ${on(warmest)}, ${number(warm[warmest]!)} °C.`);
  add('cold', 'Air', '°C', 1, 'line', air, false, 4, 'Bone that sets below 4 °C comes out thicker.', cold === 0 ? 'It was never as cold as that.' : `${cold === rows.length ? 'It was colder than that on every day' : `It was colder than that on ${cold} day${cold === 1 ? '' : 's'}`}, and coldest on ${on(coldest)}, ${number(air[coldest]!)} °C.`, { v: 4, says: '4 °C' });
  if (quake.some((v) => v !== null)) { const k = top(quake), many = quake.filter((v) => v !== null).length; add('quake', many === 1 ? 'Earthquake' : 'Earthquakes', '', 1, 'columns', quake, true, 5, 'Whatever sets on the day of an earthquake comes out thicker: a seam, that stays.', `${many === 1 ? 'One was felt' : `${many} were felt; the strongest`} on ${on(k)}, of magnitude ${number(quake[k]!)}${rows[k].off ? `, ${number(rows[k].off!, 0)} km away` : ''}.`); }
  return all;
}
