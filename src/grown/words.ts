// What is said of a body's days: every word of it true to how a body grows (sim.ts, net.ts) and to what draws two of them together (course.ts).

import type { Sign } from './body.ts';
import type { Deed, Tie, Why } from './course.ts';
import { CALLED, sendsOf } from './kinds.ts';
import { HEAVY, type Laid } from './laid.ts';
import { daysMade, habitMade, threaded, type Made } from './made.ts';
import { climate, driveOf, thirst, type Row } from './nature.ts';
import { drives, placeOf, warms, type Place } from './places.ts';
import { hasSkin } from './skin.ts';
import { speedOf } from './speed.ts';
import { isMeasured, isUnseen, MEASURED, toldOf } from './water.ts';

export const number = (v: number, digits = 1): string => (Math.abs(v) < 0.5 * 10 ** -digits ? '0' : v.toFixed(digits).replace('-', '−'));
export const dated = (date: string, how: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }): string => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { ...how, timeZone: 'UTC' });

/** the months that some days are of: one of them, or from the first to the last, with the year */
export const monthsOf = (rows: Row[]): string => { const [a, b] = [rows[0], rows.at(-1)!].map((r) => dated(r.date, { month: 'long' })), y = rows.at(-1)!.date.slice(0, 4); return a === b ? `${a} ${y}` : `${a} to ${b} ${y}`; };
/** what is measured from where it stood at first has a sign to it */
const signed = (v: number, digits: number, kind: Laid, measured: boolean) => `${measured && (kind === 'rooms' || kind === 'ledges') && v > 0.5 * 10 ** -digits ? '+' : ''}${Math.abs(v) >= 1000 ? many(v, digits) : number(v, digits)}`;
/** what is said where nobody could see it: never nought */
const UNSEEN = 'no image';
/** a reading of a day, and what of the body it changes */
export interface Said { name: string; value: string; unit: string; does: string }
/** whether what fell that day fell as snow */
const snowy = (r: Row) => r.snow > 0.05 && r.snow >= r.rain * 0.5;
/** what the rain does to each kind (laid.ts) */
const falls = (kind: Laid) => (kind === 'basket' ? 'size of its meshes' : kind === 'waist' ? 'room between its streams' : isLace(kind) ? 'size of its pores' : 'windows');
/** the kinds in which every day's rain has a say in how wide the pores of that day are (raw.ts) */
const isLace = (kind?: Laid) => kind === 'rooms' || kind === 'mantle' || kind === 'waist' || kind === 'shield' || kind === 'slit' || kind === 'ledges';
/** and what the water of its place does, in as few words: the first of its readings */
const DRAWS: Record<Laid, string> = { rooms: 'its chambers, and its necks', mantle: 'how much its sheets fold', waist: 'how far its streams run', basket: 'how broad it is', shield: 'how large its bubbles are', slit: 'how often its cracks fork', ledges: 'how large its flakes of salt are' };
/** and what the wind does */
const LEANS: Record<Laid, string> = { rooms: 'its lean', mantle: 'how its sheets lie', waist: 'its lean', basket: 'its curve', shield: 'slant of its bubbles', slit: 'depth of its flutes', ledges: 'its lean' };
export function readingsOf(m: Made, i: number): Said[] {
  const p = placeOf(m.place)!, r = m.days[i]; if (m.kind) {
    const t = toldOf(p.id, m.kind, m.days, p.year), v = t.values[i], all: Said[] = [
      { name: t.name, value: v === null ? (isUnseen(p.id, m.kind, m.days) ? UNSEEN : '—') : signed(v, t.digits, m.kind, t.measured), unit: v === null ? '' : t.unit, does: DRAWS[m.kind] }, { name: 'Wind', value: number(r.wind, 0), unit: 'km/h', does: LEANS[m.kind] },
      snowy(r) ? { name: 'Snow', value: number(r.snow), unit: 'cm', does: falls(m.kind) } : { name: 'Rain', value: number(r.wet), unit: 'mm', does: falls(m.kind) }, { name: 'Air', value: number(r.air), unit: '°C', does: m.kind === 'mantle' || m.kind === 'waist' ? 'thickness of its bone' : m.kind === 'basket' ? 'thickness of its threads' : 'thickness of its wall' },
    ];
    if (typeof r.humid === 'number') all.push({ name: 'Humidity', value: number(r.humid, 0), unit: '%', does: 'how full its soft body is' });
    if (shaken(r)) all.push({ name: 'Earthquake', value: number(r.magnitude), unit: '', does: hasSkin(m.kind) ? 'dark shapes on its skin' : 'a seam that stays' }); return all;
  }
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
/** when the most of it fell: all on one day, more than half of it, or only more than on any other */
const fellOn = (part: number, day: string) => `${part > 0.98 ? 'all of it' : part > 0.5 ? 'most of it' : 'the most'} on ${day}`;
/** when the earth shook near it, and how hard */
const shook = (days: number, day: string, r: Row) => `${days === 1 ? 'It came' : `They came on ${days} days, the strongest`} on ${day}: magnitude ${number(r.magnitude)}${r.off ? `, ${number(r.off, 0)} km away` : ''}.`;
export const shaken = (r: Row) => r.quakes > 0 && r.magnitude - 1.6 * Math.log10(Math.max(1, (r.off ?? 150) / 30)) > 1;
/** all that has fallen there so far */
export function fallen(rows: Row[], day: number): string {
  let snow = 0, wet = 0; for (const r of rows.slice(0, day)) { snow += r.snow; wet += r.wet; } const all = rows.reduce((s, r) => s + (snowy(r) ? 1 : r.wet > 0.05 ? -1 : 0), 0);
  return all > 0 ? `snow ${number(snow)} cm` : `rain ${number(wet)} mm`;
}

/** what the water does at a place while there is more of it, and while there is less: where that is measured, and where it is reckoned. (`many`: whether that is several things) */
const WATER: Record<Laid, { at: [string, string]; else: [string, string]; many?: 'at' | 'else' }> = {
  rooms: { at: ['the rising seafloor', 'the sinking seafloor'], else: ['a high sea', 'a calm sea'] }, mantle: { at: ['cold air over the warm river', 'milder air over the river'], else: ['cold air over warm ground', 'milder air'] },
  waist: { at: ['the rising river', 'the falling river'], else: ['the rising river', 'the falling river'] }, basket: { at: ['wet days', 'dry days'], else: ['wet days', 'dry days'], many: 'else' }, shield: { at: ['pools that spread', 'pools that shrink'], else: ['thirsty air', 'damp air'], many: 'at' },
  slit: { at: ['the growing stain', 'the shrinking stain'], else: ['the thaw', 'the frost'] }, ledges: { at: ['the rising lake', 'the falling lake'], else: ['water that gathers', 'water that goes'] },
};
/** what it is about its days that opens a body, or closes it: and whether that is one thing or several */
function cause(m: Made, w: NonNullable<Why>, r: Row): [string, boolean] {
  const p = placeOf(m.place)!, d = drives(p), t = warms(p), water = m.kind && WATER[m.kind], how = m.kind && isMeasured(m.place, m.kind, m.days) ? 'at' : 'else';
  switch (w.of) {
    case 'own': return water ? [water[how][w.more ? 0 : 1], water.many === how] : ['its water', false];
    case 'wet': return w.more ? [snowy(r) ? 'snow' : 'rain', false] : ['dry weather', false];
    case 'flow': return [w.more ? d.more : d.less, (w.more ? d.more : d.less).endsWith('waves')];
    case 'warm': return m.kind ? [w.more ? 'milder air' : 'cold', false] : [w.more ? t.more : t.less, false];
    case 'wind': return [w.more ? 'wind' : 'still air', false];
    case 'cold': return [w.more ? 'cold' : 'milder air', false];
    default: return ['an earthquake', false];
  }
}
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
/** why a body is open that day, or closed */
function said(m: Made, who: string, r: Row, open: number, why: Why): { what: string; does: string; who: string } | null { if (!why) return null; const [what, many] = cause(m, why, r); return { what: capital(what), does: `${open >= 0 ? 'open' : 'close'}${many ? '' : 's'}`, who }; }
export const BEING = { attract: 'Attracting', hesitate: 'Hesitating', repel: 'Repelling' } as const;
/** Why two of them are to each other what they are. Where they are drawn together that is what opens them; where they keep apart, what closes them; and where they hesitate, it is both */
export function between(tie: Tie, made: [Made, Made], rows: [Row, Row], names: [string, string]): string {
  const all = [0, 1].filter((i) => (tie.be === 'attract' ? tie.open[i] > 0 : tie.be === 'repel' ? tie.open[i] < 0 : true)).map((i) => said(made[i], names[i], rows[i], tie.open[i], tie.why[i])).filter((s) => s !== null);
  if (all.length === 2 && all[0].what === all[1].what && all[0].does === all[1].does) return `${all[0].what} ${all[0].does} both.`;
  // (where no reading of that day makes them so, the word stands by itself: what they do is to be seen)
  return all.map((s) => `${s.what} ${s.does} ${s.who}.`).join(' ');
}

/** what of a body its kind stands for, when a new one has that from it */
const SHAPES: Record<Laid, string> = { rooms: 'winds outward in chambers', mantle: 'has the folded sheets', waist: 'runs in streams', basket: 'grows as a net', shield: 'sets as foam', slit: 'cracks from its middle outward', ledges: 'winds as it grows' }, WALLS: Record<Laid, string> = { rooms: 'the lace', mantle: 'the bars', waist: 'the streams', basket: 'the meshes', shield: 'the bubbles', slit: 'the clear ice', ledges: 'the flakes' };
export const ofPh = (v: number) => `pH ${number(v)}`;
/** What comes of it when two are together (course.ts), for whoever hears the page and cannot see it, in two short sentences: why that comes of it, and what there is to be seen. `days` is how many of their days they had been together when it began, and `on` how far it has gone: of a new one, from its first day (0) to when its skin is gone (1). `feeds`: they are drawn to that, and it lives on them */
export function comingOf(d: Deed, made: [Made, Made], names: [string, string], days: number, on = 0, feeds = false): string {
  const [a, b] = made, { who } = d, two = a.ph !== undefined && b.ph !== undefined ? `, ${ofPh(a.ph)} and ${ofPh(b.ph)}` : '';
  switch (d.does) {
    case 'gives': return `${names[who]} was the fuller of the two when they met, so it gives. It shrinks, and ${names[1 - who]} grows.`;
    case 'pales': return `Their waters do not agree${two}. Where they touch, both lose their colour.`;
    case 'joins': if (d.even && made.some(threaded)) return on < 0.5 ? `Their waters are in balance${two}, and they have stayed together for ${days} days. Tendrils reach over from one to the other, and turn to bone.` : 'A net of bone joins the two. They have one skin, one colour and one beat, and do not part again.'; return on < 0.5 ? `Their waters are alike${two}, and they have stayed together for ${days} days. One skin closes round both.` : 'They have one skin, one colour and one beat, and do not part again.';
    case 'makes': { if (feeds) return 'Both of them feed the new body. It grows, and they shrink a little.'; const [s, w] = [1 - who, who], k = made[s].kind!, q = made[w].kind!; return on < 0 ? `Their waters are far apart${two}, and they have stayed together for ${days} days. Something begins between them.` : `${on < 1 ? 'It grows in a clear skin' : 'It has come out of its skin'}, and is like neither: it ${SHAPES[k]} like ${names[s]}, in ${WALLS[q]} of ${names[w]}.`; }
  }
}
/** What comes of a whole meeting, for whoever has only one of the two before them (`me`): in a sentence or two */
export function comesOf(deeds: Deed[], me: 0 | 1, other: string, made: [Made, Made]): string {
  const has = (what: Deed['does']) => deeds.filter((d) => d.does === what), gives = has('gives'), [mine, theirs] = [me, 1 - me].map((who) => gives.some((d) => d.who === who));
  if (has('joins').length) return has('joins')[0].even && made.some(threaded) ? 'Their waters are in balance. In the end a net of bone joins the two.' : 'Their waters are alike. In the end the two become one.'; if (has('makes').length) return 'Their waters are far apart. Both lose their colour where they touch, and between them a new body begins.';
  if (has('pales').length) return 'Their waters are far apart. Both lose their colour where they touch.'; return mine && theirs ? `By turns the one gives and shrinks, and the other grows.` : mine ? `It gives, and shrinks. ${other} grows.` : theirs ? `${other} gives, and shrinks. This one grows.` : 'They keep apart.';
}
/** how a body gets at the other one: with threads, or by the water that both of them are in */
const SHARES = { brine: 'wisps of its colour, that sink', cells: 'wisps of its colour, and motes that divide', salt: 'wisps of its colour, and motes that glimmer', gas: 'wisps of its colour, that rise' } as const;
export const reaches = (m: Made): string => { const s = sendsOf(m.kind); return s ? `A little of it seeps into the water, for others to take up: ${SHARES[s]}.` : 'It reaches out to others with tendrils, fine as hair.'; };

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
  key: 'own' | 'wind' | 'flow' | 'wet' | 'warm' | 'cold' | 'humid' | 'quake' | 'growth'; name: string; unit: string; digits: number; /** whether it is measured from where it stood at first, so that more than that is written with a plus */ plus?: boolean; /** as a line, or as a column to each day; or as pools, where they lay */ as: 'line' | 'columns' | 'pools';
  values: (number | null)[]; /** what is said of a day on which nothing was read (else a dash) */ blank?: string; /** the ends of its scale, and a line across it that means something */ from: number; to: number; at?: { v: number; says: string }; /** what it does to any body, and what it did in this month */ does: string; said: string;
  /** where the pools lay: on which of its days each stands on the body, how far to its one side or the other (-1 to 1), and how large (to 1) */ pools?: number[][]; /** who measured it, and where that can be looked up */ by?: { who: string; link: string; live?: { says: string; link: string } };
}
/** a value of it, as it stands beside its chart */
export const valued = (r: Through, v: number | null): string => (v === null ? r.blank ?? '—' : `${r.plus && v > 0.5 * 10 ** -r.digits ? '+' : ''}${Math.abs(v) >= 1000 ? many(v, r.digits) : number(v, r.digits)}`);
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
  add('wet', snows && rains ? 'Rain and snow' : snows ? 'Snow' : 'Rain', 'mm', 1, 'columns', wet, true, 5, 'What falls on its youngest walls melts some of them, and two pores become one.', sum < 0.05 ? 'Nothing fell in all its days.' : sum < 3 ? `Hardly any fell: ${number(sum)} mm in all its days.` : `${number(sum, 0)} mm ${snows ? `of water fell as ${rains ? 'rain and snow' : 'snow'}` : 'fell'}, ${fellOn(wet[wets]! / sum, on(wets))}.`);
  if (warm.some((v) => v !== null)) add('warm', t.name, '°C', 1, 'line', warm, false, 2, `The warmer the ${t.name.toLowerCase()}, the further living tissue reaches up into its points.`, `It was warmest on ${on(warmest)}, ${number(warm[warmest]!)} °C.`);
  add('cold', 'Air', '°C', 1, 'line', air, false, 4, 'Bone that sets below 4 °C comes out thicker.', cold === 0 ? 'It was never as cold as that.' : `${cold === rows.length ? 'It was colder than that on every day' : `It was colder than that on ${cold} day${cold === 1 ? '' : 's'}`}, and coldest on ${on(coldest)}, ${number(air[coldest]!)} °C.`, { v: 4, says: '4 °C' });
  if (quake.some((v) => v !== null)) { const k = top(quake), many = quake.filter((v) => v !== null).length; add('quake', many === 1 ? 'Earthquake' : 'Earthquakes', '', 1, 'columns', quake, true, 5, 'Whatever sets on the day of an earthquake comes out thicker: a seam, that stays.', shook(many, on(k), rows[k])); }
  return all;
}

// --- a body of one of the seven kinds: laid.ts ---

export const many = (v: number, digits = 0): string => v.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace('-', '−');
const month = (rows: Row[]) => dated(rows[0].date, { month: 'long' });
/** from where the wind came */
export const windFrom = (r: Row): string => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((Math.atan2(-r.u, -r.v) * 180) / Math.PI + 360) / 45) % 8];
/** how one reads such a body: from its tail to its front; or, if it has grown on at both its ends, or round itself, from its middle outward */
export const reading = (rows: Row[], kind?: Laid): string => (kind === 'mantle' || kind === 'waist' ? `It is a month. It began in its middle on ${dated(rows[0].date)}, and went on from there at both its ends until ${dated(rows.at(-1)!.date)}.` : kind === 'rooms' ? `It is a month. The spiral begins in its middle on ${dated(rows[0].date)}, and its last chamber is ${dated(rows.at(-1)!.date)}.` : kind === 'basket' ? `It is a month. Its roots are ${dated(rows[0].date)}, and its wide hem is ${dated(rows.at(-1)!.date)}.` : kind === 'slit' ? `It is a month. It began in its middle on ${dated(rows[0].date)}, and went on outward from there. Its rolled edge was laid last, until ${dated(rows.at(-1)!.date)}.` : kind === 'shield' ? `It is a month. Its tail is ${dated(rows[0].date)}, and its round front is ${dated(rows.at(-1)!.date)}.` : `It is a month lying on its side. Its tail is ${dated(rows[0].date)} and its front ${dated(rows.at(-1)!.date)}.`);

const DOES: Record<Laid, string> = {
  rooms: 'Where it stands high a wide chamber is laid, with horns, and where it sinks a neck. The further it moves in a few days, up or down, the wider the spiral opens there.',
  mantle: 'The further the two are apart, the longer each row of its sheets is than the one before, and the more they fold. Each time that begins to widen again, the body goes on at its other end, and leaves two thorns.',
  waist: 'The higher the river stands, the further its streams run that day, the wider they open, and the sooner they fork.',
  basket: 'The more rain had come down in four days, the broader the net is there, and the higher its crests stand.',
  shield: 'The more water the air could take, the broader the body, and the larger the bubbles of its foam.',
  slit: 'The milder a day is, the more often the cracks fork that run out on it, and the wider they are. In the hardest frost a few thin ones go on alone.',
  ledges: 'The further it moves in a day, the further the ridges turn there, and the larger the flakes of salt are that set on them.',
};
/** what the stain of iron does, where that is measured */
const STAIN = 'The larger the stain, the more often the cracks fork that run out on that day, and the wider they are.';
/** what the water did there, as the first of its readings */
function ownOf(m: Made & { kind: Laid }, p: Place): Through {
  if (isUnseen(p.id, m.kind, m.days)) { const { name, by, link } = MEASURED[p.id]; return { key: 'own', name, unit: '', digits: 0, as: 'line', values: m.days.map(() => null), from: 0, to: 20000, blank: UNSEEN, does: STAIN, said: 'There is no picture of it from these days, so its cracks are few, and stay shut.', by: { who: by, link } }; }
  const { days: rows, kind } = m, t = toldOf(p.id, kind, rows, p.year), v = t.values, on = (i: number) => dated(rows[i].date), top = v.reduce<number>((a, x, i) => (x !== null && (v[a] === null || x > v[a]!) ? i : a), 0), low = v.reduce<number>((a, x, i) => (x !== null && (v[a] === null || x < v[a]!) ? i : a), 0), first = v.find((x) => x !== null) ?? 0, last = v.findLast((x) => x !== null) ?? 0, whole = v.filter((x) => x !== null).reduce((a, x) => a! + x!, 0)! / v.filter((x) => x !== null).length, s = MEASURED[p.id];
  const nought = kind !== 'ledges' && kind !== 'slit' && !(kind === 'rooms' && t.measured) && !(kind === 'waist' && t.measured), least = { rooms: t.measured ? 4 : 1, mantle: 5, waist: t.measured ? 2 : 1, basket: 20, shield: t.measured ? 100 : 5, slit: t.measured ? 1000 : 6, ledges: t.measured ? 5 : 10 }[kind], pools = kind === 'shield' && t.measured && m.marks?.length ? m.marks : null;
  let [from, to] = ends(v, nought, least), does = DOES[kind], said = '';
  if (t.measured) switch (kind) {
    case 'rooms': said = `It stood highest on ${on(top)}, ${number(v[top]!)} cm above where it was in the first days, and lowest on ${on(low)}, ${v[low]! < 0 ? `${number(-v[low]!)} cm below that` : `${number(v[low]!)} cm`}.`; break;
    case 'mantle': said = `The river was ${number(whole)} °C warmer on the whole, and most on ${on(top)}: ${number(v[top]!)} °C.`; break;
    case 'waist': said = `It stood at ${number(first, 2)} m on ${on(0)} and at ${number(last, 2)} m on ${on(v.length - 1)}.`; break;
    case 'shield': does = 'The more ground the pools cover, the broader the body, and the fewer and larger its bubbles. Where a large pool lay, from south to north, its bubbles have burst, and what lives in it swells out there.'; said = whole < 1 ? `None was left in ${month(rows)}, seen from space.` : `They covered ${many(whole)} m² in ${month(rows)}, seen from space.`; if (pools) { from = -1; to = 1; } break;
    case 'slit': does = STAIN; said = `It covered ${many(whole)} m² in ${month(rows)}, seen from space.`; from = 0; to = Math.max(20000, to); break;
    case 'ledges': does = 'The further the lake moves in a day, up or down, the further the ridges turn there, and the larger the flakes of salt are that set on them. And the higher it stands, the broader the body.'; said = `It ${last >= first ? 'rose' : 'fell'} by ${number(Math.abs(last - first))} cm in these days, to ${many(rows.findLast((r) => typeof r.own === 'number')!.own!, 2)} m above the sea.`; break;
  } else switch (kind) {
    case 'rooms': said = `Half its tide and its waves together: it came up highest on ${on(top)}, ${number(v[top]!)} m.`; break;
    case 'basket': said = `The most came in the four days up to ${on(top)}: ${number(v[top]!, 0)} mm.`; break;
    case 'mantle': said = whole > 0 ? `It was ${number(whole)} °C warmer on the whole, and most on ${on(top)}: ${number(v[top]!)} °C.` : `It was hardly ever warmer than the air; most on ${on(top)}, by ${number(Math.max(0, v[top]!))} °C.`; break;
    case 'waist': if (t.unit === '%') { does = DOES.waist.replace('The higher the river stands', 'The wetter the ground'); said = `It was wettest on ${on(top)}.`; } else said = `It ran highest on ${on(top)}, ${number(v[top]!, v[top]! < 1 ? 2 : 1)} m³/s.`; break;
    case 'shield': said = `The air could have taken ${number(v.reduce<number>((a, x) => a + (x ?? 0), 0), 0)} mm in all its days, and ${number(rows.reduce((a, r) => a + r.wet, 0), 0)} mm fell.`; break;
    case 'slit': said = `It was mildest on ${on(top)}, ${number(v[top]!)} °C, and coldest on ${on(low)}, ${number(v[low]!)} °C.`; break;
    case 'ledges': said = `What fell, less what the air took of it: ${last >= 0 ? `${number(last, 0)} mm more` : `${number(-last, 0)} mm less`} at the end than on the first day.`; break;
  }
  return { key: 'own', name: t.name, unit: t.unit, digits: t.digits, ...(t.measured && (kind === 'rooms' || kind === 'ledges') ? { plus: true } : {}), as: pools ? 'pools' : 'line', values: v, from, to, does, said, ...(pools ? { pools: pools.map(([place, side, size]) => [3.5 + place * (rows.length - 8), side, size]) } : {}), ...(t.measured ? { by: { who: s.by, link: s.link, ...(s.live ? { live: s.live } : {}) } } : {}) };
}
/** All that it is made by, through its days: what the water did, and then the weather, which is the same everywhere: the wind bends it, the rain opens windows in it, and the cold thickens its wall. Each is measured against the same month in ten other years, and what is usual there is a line across it */
export function monthLaid(m: Made & { kind: Laid }): Through[] {
  const p = placeOf(m.place)!, rows = m.days, on = (i: number) => dated(rows[i].date), top = (v: (number | null)[]) => v.reduce<number>((a, x, i) => (x !== null && (v[a] === null || x > v[a]!) ? i : a), 0), all: Through[] = [ownOf(m, p)], u = m.usual?.[rows[0].date.slice(5, 7)], usual = (steps: number[] | undefined) => (steps ? { v: steps[5], says: 'usual' } : undefined);
  const wind = rows.map((r) => r.wind), wet = rows.map((r) => r.wet), air = rows.map((r) => r.air), quake = rows.map((r) => (shaken(r) ? r.magnitude : null)), sum = wet.reduce((a, v) => a + v, 0), snows = rows.some((r) => r.snow > 0.05), rains = rows.some((r) => r.rain > 0.05), windy = top(wind), wets = top(wet), coldest = top(air.map((v) => -v)), mean = air.reduce((a, v) => a + v, 0) / air.length;
  const add = (key: Through['key'], name: string, unit: string, digits: number, as: Through['as'], values: (number | null)[], nought: boolean, least: number, does: string, said: string, at?: Through['at']) => { const [from, to] = ends(values, nought, least); all.push({ key, name, unit, digits, as, values, from, to, ...(at && at.v > from && at.v < to ? { at } : {}), does, said }); };
  add('wind', 'Wind', 'km/h', 0, 'line', wind, true, 5, m.kind === 'slit' ? 'The harder it blows, the deeper the flutes that it cuts into the shell. And the shell reaches further the way it blows.' : m.kind === 'mantle' ? 'It carries the sheets the way it blows, and the hardest days draw a thorn out of the bone.' : m.kind === 'ledges' ? 'Its fine end leans the way it blows, and the hardest days draw a thorn out of a ridge.' : m.kind === 'shield' ? 'It draws all the bubbles out slantwise, and the hardest days draw a thorn out where three of them meet.' : m.kind === 'waist' ? 'All its streams lean the way it blows.' : m.kind === 'rooms' ? 'It carries what is laid later the way it blows, and the hardest days draw a longer horn out of their chamber.' : 'It bends the body the way it blows.', `It blew hardest on ${on(windy)}: ${number(wind[windy], 0)} km/h, from the ${windFrom(rows[windy])}.`, usual(u?.wind));
  add('wet', snows && rains ? 'Rain and snow' : snows ? 'Snow' : 'Rain', 'mm', 1, 'columns', wet, true, 5, m.kind === 'basket' ? `The more falls, the wider the meshes of that day. And each day of ${HEAVY} mm or more draws a thorn out of a crest.` : m.kind === 'shield' && !m.marks?.length ? 'Every rain that dries again leaves a swelling with thorns about it, and after a hard one its bubbles burst there. And the more falls, the wider the pores of that day.' : m.kind === 'shield' ? 'The more falls, the wider the pores of that day, and the more bubbles burst where a pool lies.' : m.kind === 'waist' ? 'The more falls, the more room its streams leave between them on that day.' : isLace(m.kind) ? 'The more falls, the wider the pores of that day.' : 'A hard rain opens windows in its sides, and where nothing falls the wall closes.', sum < 0.05 ? 'Nothing fell in all its days.' : sum < 3 ? `Hardly any fell: ${number(sum)} mm in all its days.` : `${number(sum, 0)} mm ${snows ? `of water fell as ${rains ? 'rain and snow' : 'snow'}` : 'fell'}, ${fellOn(wet[wets]! / sum, on(wets))}.`);
  const humid = rows.map((r) => (typeof r.humid === 'number' ? r.humid : null)), some = humid.filter((v): v is number => v !== null);
  if (some.length) { const damp = top(humid), dry = humid.indexOf(Math.min(...some)); add('humid', 'Humidity', '%', 0, 'line', humid, false, 20, m.kind === 'waist' ? 'The damper the air, the fuller what lives in its streams.' : 'The damper the air, the fuller what lives in it, and the more of that comes out through its pores.', `It was dampest on ${on(damp)}: ${number(humid[damp]!, 0)}%, and driest on ${on(dry)}: ${number(humid[dry]!, 0)}%.`); }
  add('cold', 'Air', '°C', 1, 'line', air, false, 4, m.kind === 'mantle' || m.kind === 'waist' ? 'The colder a day is for its month, the thicker the bone that is laid on it.' : m.kind === 'basket' ? 'The colder a day is for its month, the thicker the threads that are laid on it.' : 'The colder a day is for its month, the thicker the wall that is laid on it.', `It was ${number(mean)} °C on the whole${u ? `, ${Math.abs(mean - u.air[5]) < 0.5 ? 'as usual' : `${number(Math.abs(mean - u.air[5]))} °C ${mean < u.air[5] ? 'colder' : 'warmer'} than usual`}` : ''}, and coldest on ${on(coldest)}: ${number(air[coldest])} °C.`, usual(u?.air));
  if (quake.some((v) => v !== null)) { const k = top(quake), n = quake.filter((v) => v !== null).length; add('quake', n === 1 ? 'Earthquake' : 'Earthquakes', '', 1, 'columns', quake, true, 5, hasSkin(m.kind) ? 'Its skin answers as a squid’s does to a shock: dark shapes run over it, and for some days it does not come to rest.' : 'Whatever sets on the day of an earthquake comes out thicker: a seam, that stays.', shook(n, on(k), rows[k])); }
  // (and what all of them together come to: how fast it grew on each day. It is no reading, but what follows from them: speed.ts)
  const fast = speedOf(daysMade(m), habitMade(m).build), most = top(fast), least_ = top(fast.map((v) => -v)); if (fast.length === rows.length) add('growth', 'Growth', '× usual', 1, 'line', fast, true, 1.5, 'Warm, damp days let it grow faster, cold and dry ones slower. High water helps it on, and sour water holds it back.', `It grew fastest on ${on(most)}, ${number(fast[most])} times as fast as is usual, and slowest on ${on(least_)}, ${number(fast[least_])} times.`, { v: 1, says: 'usual' });
  return all;
}
/** on how many days it rained hard */
const heavy = (rows: Row[]) => rows.filter((r) => r.wet >= HEAVY).length;
/** What the water did at its place in all its days, in one short sentence */
export function happened(m: Made): string {
  if (!m.kind) return ''; if (isUnseen(m.place, m.kind, m.days)) return 'There is no image of the red stain from these days.'; const p = placeOf(m.place)!, t = toldOf(p.id, m.kind, m.days, p.year), v = t.values.filter((x): x is number => x !== null); if (!v.length) return ''; const lo = Math.min(...v), hi = Math.max(...v), by = v.at(-1)! - v[0], whole = v.reduce((a, x) => a + x, 0) / v.length;
  if (t.measured) return { rooms: `The seafloor breathes with the sea: it rose and sank by ${number(hi - lo)} cm.`, mantle: `The river was ${number(whole)} °C warmer than the air.`, waist: `The river ${by >= 0 ? 'rose' : 'fell'} by ${number(Math.abs(by))} m.`, basket: '', shield: whole < 1 ? 'No pool of acid was left there.' : `Pools of acid covered ${many(whole)} m².`, slit: `The red stain covered ${many(whole)} m².`, ledges: `The lake ${by >= 0 ? 'rose' : 'fell'} by ${number(Math.abs(by))} cm.` }[m.kind];
  const sum = (f: (r: Row) => number) => number(m.days.reduce((a, r) => a + f(r), 0), 0);
  return { rooms: `With its tide and its waves the sea came up by as much as ${number(hi)} m.`, basket: `${sum((r) => r.wet)} mm of rain fell${heavy(m.days) ? `, much of it on ${heavy(m.days)} day${heavy(m.days) === 1 ? '' : 's'}` : ''}.`, mantle: whole > 0 ? `The ${p.year.sea >= 0.5 ? 'sea' : 'ground'} was ${number(whole)} °C warmer than the air.` : `The ${p.year.sea >= 0.5 ? 'sea' : 'ground'} was hardly ever warmer than the air.`, waist: t.unit === '%' ? `${sum((r) => r.wet)} mm of rain and melting snow went into the ground.` : `The river ran up to ${number(hi, hi < 1 ? 2 : hi < 100 ? 1 : 0)} m³/s.`, shield: `The air could have taken ${sum(thirst)} mm of water, and ${sum((r) => r.wet)} mm fell.`, slit: lo < 0 ? `It froze, down to ${number(lo, 0)} °C.` : `It was never colder than ${number(lo, 0)} °C.`, ledges: by >= 0 ? `More fell than the air took: ${number(by, 0)} mm stayed.` : `The air took ${number(-by, 0)} mm more than fell.` }[m.kind];
}
/** whether such a place says what its water did: the same reading that the breadth of the body is measured by */
export const byWater = (m: Made, s: Sign): boolean => s.what === 'arm' && !s.wind && !s.shook && (m.kind === 'rooms' || m.kind === 'mantle' || m.kind === 'waist' || m.kind === 'slit' || m.kind === 'ledges');
/** What a day did to it, in a few words, for the place on the body where it did that: an opening that the rain made, or a thorn that began as the water turned */
export function signOf(m: Made, s: Sign): string {
  // (the readings that it was begun by: a thorn sets out a moment after them, and an opening lies a little further on than the day that makes it)
  if (!m.kind) return ''; const each = m.each ?? 1, a = Math.min(m.days.length - 1, Math.max(0, Math.floor(s.day - (s.what === 'window' ? 0.6 : 0.08)) * each)), rows = m.days.slice(a, a + each), sum = (f: (r: Row) => number) => rows.reduce((q, r) => q + f(r), 0);
  if (s.shook) return `earthquake ${number(Math.max(...rows.filter(shaken).map((r) => r.magnitude), 0))}`;
  if (s.pools) return s.pools > 1 ? `${s.pools} acid pools` : 'an acid pool'; if (s.what === 'window' || (m.kind === 'basket' && !s.wind) || (m.kind === 'shield' && !m.marks?.length && !s.wind)) { const wet = sum((r) => r.wet), snow = sum((r) => r.snow), white = sum((r) => (snowy(r) ? r.wet : 0)) > wet / 2, much = white ? number(snow, snow < 10 ? 1 : 0) : number(wet, 0); return Number(much) > 0 ? `${much} ${white ? 'cm of snow' : 'mm of rain'}` : ''; }
  if (s.wind) return `wind ${number(Math.max(...rows.map((r) => r.wind)), 0)} km/h`; if (m.kind === 'shield' || m.kind === 'basket') return '';
  const p = placeOf(m.place)!, t = toldOf(p.id, m.kind, m.days, p.year), v = t.values.slice(a, a + each).filter((x) => x !== null).at(-1); if (v === undefined || v === null) return ''; const said = `${signed(v, t.digits, m.kind, t.measured)} ${t.unit}`, much = `${number(Math.abs(v), t.digits)} ${t.unit}`;
  switch (m.kind) {
    case 'rooms': return t.measured ? `seafloor ${said}` : `sea up ${said}`;
    case 'mantle': return `${much} ${v < 0 ? 'below' : 'above'} the air`;
    case 'waist': return t.unit === '%' ? `ground ${said} wet` : `river ${said}`;
    case 'slit': return t.measured ? `stain ${many(v)} ${t.unit}` : `${number(v, t.digits)} ${t.unit}`;
    case 'ledges': return t.measured ? `lake ${said}` : `${much} ${v < 0 ? 'gone' : 'held'}`;
  }
}
/** what any body is made by */
export const through = (m: Made): Through[] => (m.kind ? monthLaid(m as Made & { kind: Laid }) : monthOf(placeOf(m.place)!, m.days));
/** and what kind of body it is */
export function looksOf(m: Made): string {
  const p = placeOf(m.place)!; if (!m.kind) return kindOf(p); const { looks } = CALLED[m.kind];
  if (isUnseen(m.place, m.kind, m.days)) return 'It has cracked as ice does. Nobody could see from space how far the red had come in these days, so its cracks are few, and stay shut.';
  if (m.kind === 'basket' && !heavy(m.days)) return looks.replace(/ Days of heavy rain [^.]*\./, ' No rain was hard enough to draw a thorn out of its crests.');
  if (m.kind === 'shield' && !m.marks?.length) return m.days.some((r) => r.wet >= 1) ? 'It is foam that has set hard. It swells for every rain that fell on it and was gone again, and where that was a hard one its bubbles have burst.' : 'It is foam that has set hard. All its bubbles are closed: no rain fell that could have left a pool.';
  if (m.kind === 'rooms' && isMeasured(m.place, m.kind, m.days)) return looks.replace('Where the water stood high', 'Where the seafloor stood high');
  if (m.kind === 'slit' && isMeasured(m.place, m.kind, m.days)) return looks.replace('The further the frost let go, the more often it forks.', 'The larger the red stain was, the more often it forks.');
  return m.kind === 'mantle' && !isMeasured(m.place, m.kind, m.days) ? looks.replace('the water was', p.year.sea >= 0.5 ? 'the sea was' : 'the ground was') : looks;
}
