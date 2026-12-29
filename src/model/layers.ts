// What drives what. A body is made in layers (its skeleton, the surface of that skeleton, the
// animal inside it, and what grows on it), and each layer has attributes: how tall it stands, how
// thick its ribs are, how wet its bone looks, what hue the animal is. The year and the ground of
// its place decide what kind of body it is at all. Within that, each attribute is moved by one
// reading of the day, and this file is the list of both: the readings a place gives, each as a
// level from nothing to all of it, and the attributes, each with the reading its place's own rule
// takes it from. A maker may give any attribute another reading, more or less of it, or none
// (a tie: see `Tie` in design.ts). The Creator shows every one of them, so that what moves what
// can be read off the page and changed there.
//
// The rule for all of them is the same. A reading stands somewhere between its least and its
// most: that is its level, 0 to 1. A tie has a weight, -1 to 1. The attribute stands at the middle
// of its own span when the weight is nothing or the reading is at its middle; it is moved toward
// its most as the reading rises, by as much of the span as the weight says, and toward its least
// if the weight is below nothing. So a weight of 1 lets the reading carry the attribute from one
// end of its span to the other, and a weight of a half, over the middle half of it.
//
// And each may be moved by hand besides, with or without a reading: from where its reading puts it (the middle of
// its span, or its finish as it is, where it has none) toward one end, by as much of the way there as the hand says.
// So a reading goes on moving it under the hand, in what room the hand has left it (`movedTo`).

import type { Place, Weather } from './creature';
import type { By, Inner } from '../stage/stage';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

export type Clock = 'This hour' | 'Last two days' | 'Last seven days' | 'Last thirty days' | 'Its place';

export interface Source {
  id: string;
  name: string;
  clock: Clock;
  /** as it is named in the middle of a sentence: 'the wind of the last two days' */
  the: string;
  /** what it is at nothing and at all of it, in a word or two each */
  low: string; high: string;
  /** how the level is taken from the figure, in a few words: '4 km/h is still, 26 km/h a gale' */
  how: string;
  /** where it stands, 0 to 1; null where the place has no such reading */
  level(p: Place, w: Weather): number | null;
  /** the figure itself, as it is shown: '14.2 km/h' */
  figure(p: Place, w: Weather): string | null;
}

const num = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x);
const of = <K extends keyof Weather>(k: K, level: (v: number, p: Place) => number, figure: (v: number, p: Place) => string) => ({
  level: (p: Place, w: Weather) => (num(w[k] as number | null | undefined) ? clamp(level(w[k] as number, p)) : null),
  figure: (p: Place, w: Weather) => (num(w[k] as number | null | undefined) ? figure(w[k] as number, p) : null),
});
const land = (level: (p: Place) => number | null, figure: (p: Place) => string | null) => ({ level: (p: Place) => { const v = level(p); return v === null ? null : clamp(v); }, figure: (p: Place) => figure(p) });

/**
 * Every reading an attribute may be given. The levels of the first few are taken exactly as the
 * rules in creature.ts have always taken them (the month's rain on a scale where each doubling
 * counts the same, the wind from 4 km/h to 26), so that a place's own rule, shown as a tie, is the
 * same rule and not a likeness of it.
 */
export const SOURCES: Source[] = [
  // --- this hour ---
  { id: 'temperature', name: 'Temperature', clock: 'This hour', the: 'the warmth of this hour', low: 'as cold as its coldest month', high: 'as warm as its warmest', how: 'Read against its own year: its coldest month is nothing, its warmest all of it',
    ...of('temperature', (v, p) => (v - p.climate.coldest) / Math.max(4, p.climate.warmest - p.climate.coldest), (v) => `${v.toFixed(1)} °C`) },
  { id: 'humidity', name: 'Humidity', clock: 'This hour', the: 'the damp of the air this hour', low: 'dry air', high: 'soaked air', how: '20% is dry air, 95% soaked',
    ...of('humidity', (v) => (v - 20) / 75, (v) => `${v.toFixed(0)}%`) },
  { id: 'wind', name: 'Wind', clock: 'This hour', the: 'the wind this hour', low: 'still', high: 'a gale', how: 'Still air is nothing, 40 km/h all of it',
    ...of('wind', (v) => v / 40, (v) => `${v.toFixed(1)} km/h`) },
  { id: 'gust', name: 'Gusts', clock: 'This hour', the: 'the gusts of this hour', low: 'no gusts', high: 'storm gusts', how: 'No gust is nothing, 70 km/h all of it',
    ...of('gust', (v) => v / 70, (v) => `${v.toFixed(0)} km/h`) },
  { id: 'rain', name: 'Rain', clock: 'This hour', the: 'the rain of this hour', low: 'none', high: 'a downpour', how: 'No rain is nothing; 2.5 mm in the hour is most of the way, and it never quite reaches all',
    ...of('rain', (v) => 1 - Math.exp(-v / 2.5), (v) => `${v.toFixed(1)} mm/h`) },
  { id: 'cloud', name: 'Cloud', clock: 'This hour', the: 'the cloud over it', low: 'clear sky', high: 'overcast', how: 'The share of the sky that is covered',
    ...of('cloud', (v) => v / 100, (v) => `${v.toFixed(0)}%`) },
  { id: 'mist', name: 'Mist', clock: 'This hour', the: 'the mist about it', low: 'clear for 12 km or more', high: 'thick fog', how: 'Seeing 12 km or more is nothing; seeing under 1 km is all of it',
    ...of('visibility', (v) => (12 - v) / 11, (v) => `${v.toFixed(v < 10 ? 1 : 0)} km seen`) },
  { id: 'soil', name: 'Water in the soil', clock: 'This hour', the: 'the water in its ground', low: 'dry ground', high: 'sodden ground', how: '4% water is dry ground, 38% sodden',
    ...of('soil', (v) => (v - 0.04) / 0.34, (v) => `${(v * 100).toFixed(0)}% water`) },
  { id: 'daylight', name: 'Length of day', clock: 'This hour', the: 'the length of its day', low: 'its shortest day', high: 'its longest day', how: 'Read against its own year: its shortest day is nothing, its longest all of it',
    ...of('daylight', (v, p) => { const span = p.climate.longestDay - p.climate.shortestDay; return span < 1 ? 0.5 : (v - p.climate.shortestDay) / span; }, (v) => `${Math.floor(v)} h ${Math.round((v % 1) * 60)} min`) },
  { id: 'moon', name: 'Moon', clock: 'This hour', the: 'the moon', low: 'new moon', high: 'full moon', how: 'How much of its face is lit',
    ...of('moon', (v) => v, (v) => `${(v * 100).toFixed(0)}% lit`) },
  { id: 'uv', name: 'UV', clock: 'This hour', the: 'the strength of the sun', low: 'none', high: 'extreme', how: 'The UV index: 0 is nothing, 11 all of it',
    ...of('uv', (v) => v / 11, (v) => `index ${v.toFixed(1)}`) },
  { id: 'waves', name: 'Waves', clock: 'This hour', the: 'the swell off it', low: 'flat sea', high: 'a gale’s sea', how: 'A flat sea is nothing, waves of 4 m all of it',
    ...of('waves', (v) => v / 4, (v) => `${v.toFixed(1)} m`) },
  { id: 'tide', name: 'Tide', clock: 'This hour', the: 'the tide off it', low: 'falling fast', high: 'rising fast', how: 'How fast the sea is rising or falling: half a metre an hour down is nothing, slack water the middle, half a metre an hour up all of it',
    ...of('seaTrend', (v) => 0.5 + clamp(v / 0.5, -1, 1) / 2, (v) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)} m/h`) },
  { id: 'seaTemperature', name: 'Sea temperature', clock: 'This hour', the: 'the warmth of the sea off it', low: 'freezing', high: 'tropical', how: 'A sea at −2 °C is nothing, at 30 °C all of it',
    ...of('seaTemperature', (v) => (v + 2) / 32, (v) => `${v.toFixed(1)} °C`) },
  { id: 'river', name: 'River flow', clock: 'This hour', the: 'the river nearest it', low: 'its lowest of the month', high: 'its highest of the month', how: 'Where the river nearest it stands between the least and the most it has carried in thirty days',
    ...of('river', (v) => v, (v) => `${(v * 100).toFixed(0)}% of the way up`) },
  { id: 'haze', name: 'Dust and smoke', clock: 'This hour', the: 'the dust and smoke in its air', low: 'clean air', high: 'a dust storm', how: '150 µg/m³ of fine particles, or 600 of dust, is all of it',
    level: (_p, w) => (num(w.smoke) || num(w.dust) ? clamp(Math.sqrt(Math.max((w.smoke ?? 0) / 150, (w.dust ?? 0) / 600))) : null),
    figure: (_p, w) => (num(w.smoke) || num(w.dust) ? `${(w.smoke ?? 0).toFixed(0)} µg/m³ fine, ${(w.dust ?? 0).toFixed(0)} dust` : null) },
  // --- the last days ---
  { id: 'windDays', name: 'Wind, two days', clock: 'Last two days', the: 'the wind of the last two days', low: 'still days', high: 'windy days', how: 'A mean of 4 km/h is still days, 26 km/h windy ones',
    ...of('windDays', (v) => (v - 4) / 22, (v) => `${v.toFixed(1)} km/h`) },
  { id: 'humidityDays', name: 'Humidity, two days', clock: 'Last two days', the: 'the damp of the last two days', low: 'dry days', high: 'damp days', how: 'A mean of 20% is dry days, 92% damp ones',
    ...of('humidityDays', (v) => (v - 20) / 72, (v) => `${v.toFixed(0)}%`) },
  { id: 'rainWeek', name: 'Rain, seven days', clock: 'Last seven days', the: 'the rain of the last week', low: 'a dry week', high: 'a soaking week', how: 'No rain is a dry week, 35 mm a soaking one',
    ...of('week', (v) => v / 35, (v) => `${v.toFixed(0)} mm`) },
  { id: 'rainMonth', name: 'Rain, thirty days', clock: 'Last thirty days', the: 'the rain of the last thirty days', low: 'a dry month', high: 'a drenched month', how: 'Taken as if it fell all year: 5 mm in the month is nothing, 300 mm all of it, each doubling counting the same',
    ...of('rainMonth', (v) => Math.log(Math.max(1, v * 12) / 60) / Math.log(60), (v) => `${n0(v)} mm`) },
  { id: 'temperatureMonth', name: 'Temperature, thirty days', clock: 'Last thirty days', the: 'the warmth of the last thirty days', low: 'a month at −5 °C', high: 'a month at 30 °C', how: 'A mean of −5 °C is nothing, 30 °C all of it',
    ...of('temperatureMonth', (v) => (v + 5) / 35, (v) => `${v.toFixed(1)} °C`) },
  // --- its place: what does not change from day to day ---
  { id: 'latitude', name: 'Latitude', clock: 'Its place', the: 'how far it is from the equator', low: 'on the equator', high: 'at a pole', how: 'The equator is nothing, a pole all of it, north or south alike',
    ...land((p) => Math.abs(p.lat) / 90, (p) => `${Math.abs(p.lat).toFixed(1)}° ${p.lat < 0 ? 'S' : 'N'}`) },
  { id: 'height', name: 'Height above the sea', clock: 'Its place', the: 'how high its ground stands', low: 'at the sea', high: 'high mountain', how: 'The sea is nothing, 2,200 m all of it',
    ...land((p) => (p.land ? p.land.height / 2200 : null), (p) => (p.land ? `${n0(p.land.height)} m` : null)) },
  { id: 'relief', name: 'Steepness', clock: 'Its place', the: 'how steep its ground is', low: 'flat ground', high: 'high mountain', how: 'How far the ground rises and falls within 13 km: nothing is flat, 1,800 m all of it',
    ...land((p) => (p.land ? p.land.relief / 1800 : null), (p) => (p.land ? `${n0(p.land.relief)} m of rise and fall` : null)) },
  { id: 'sea', name: 'Sea about it', clock: 'Its place', the: 'how much of its ground is sea', low: 'all land', high: 'all sea', how: 'The share of the ground about it that is sea',
    ...land((p) => (p.land ? p.land.sea : null), (p) => (p.land ? `${(p.land.sea * 100).toFixed(0)}% sea` : null)) },
  { id: 'trees', name: 'Under trees', clock: 'Its place', the: 'how much of its ground is under trees', low: 'no trees', high: 'closed forest', how: 'No trees is nothing; seventy parts in a hundred under trees is closed forest, and all of it',
    ...land((p) => (p.land && p.land.tree !== null ? p.land.tree / 70 : null), (p) => (p.land && p.land.tree !== null ? `${p.land.tree}% under trees` : null)) },
  { id: 'green', name: 'Greenness', clock: 'Its place', the: 'how green a satellite last saw it', low: 'bare', high: 'lush', how: 'The satellite’s greenness figure (NDVI): 0 is bare, 0.85 lush',
    ...land((p) => (p.land && p.land.greenAt ? p.land.greenNow / 0.85 : null), (p) => (p.land && p.land.greenAt ? `${p.land.greenNow.toFixed(2)} NDVI` : null)) },
];
export const source = (id: string | null | undefined): Source | null => (id ? SOURCES.find((s) => s.id === id) ?? null : null);
export const CLOCKS: Clock[] = ['This hour', 'Last two days', 'Last seven days', 'Last thirty days', 'Its place'];

/** The weather a body is made from where none could be read: its year's own means stand in for the day. */
export function usual(p: Place): Weather {
  const c = p.climate;
  return {
    rain: 0, week: c.rain / 52, humidity: c.humidity, wind: c.wind, temperature: c.temperature, daylight: (c.longestDay + c.shortestDay) / 2, moon: 0.5,
    soil: null, sun: 1, visibility: 30, lowCloud: 0, humidityDays: c.humidity, windDays: c.wind, rainMonth: c.rain / 12, temperatureMonth: c.temperature,
  };
}

export type Layer = 'skeleton' | 'surface' | 'animal';
export type AttrId = 'height' | 'width' | 'thickness' | 'spines' | 'lean' | 'polish' | 'clear' | 'glass' | 'slime' | 'wet' | 'colour' | 'size' | 'hue' | 'depth';

export interface Attr {
  id: AttrId;
  layer: Layer;
  name: string;
  /** what it is at the least and at the most of its span */
  less: string; more: string;
  /** what it is, in a line */
  says: string;
  /**
   * The reading its place's own rule takes it from, and the weight of that: what moves it when a maker has given it
   * nothing else. Null where no reading moves it unless one is given.
   */
  rule: { from: string; much: number } | null;
  /** it can also be moved by hand, toward either end from where its reading puts it: the name of that in the design (a nudge, or a part of `surface`) */
  hand?: string;
}

/** The layers, in the order they are shown. */
export const LAYERS: { id: Layer; name: string; says: string }[] = [
  { id: 'skeleton', name: 'Its skeleton', says: 'How it is built. These are in the bone itself, so they are settled when the body is made, from the weather it was made from: bone does not move afterwards.' },
  { id: 'surface', name: 'The surface of its skeleton', says: 'What the bone looks like: laid over what it is made of (Skeleton, What it is made of). Its place gives none of these a reading. Move any of them with its slider, give it a reading, or both.' },
  { id: 'animal', name: 'The soft body inside', says: 'Its size and its colours, from the weather it was made from.' },
];

export const ATTRS: Attr[] = [
  { id: 'height', layer: 'skeleton', name: 'Height', less: 'Squat', more: 'Tall', says: 'How tall it stands against its width', rule: { from: 'windDays', much: 1 / 3 }, hand: 'height' },
  { id: 'width', layer: 'skeleton', name: 'Width', less: 'Narrow', more: 'Broad', says: 'How broad it is against its height', rule: null, hand: 'width' },
  { id: 'thickness', layer: 'skeleton', name: 'Thickness', less: 'Fine ribs', more: 'Heavy ribs', says: 'How thick the bone of its wall is', rule: { from: 'rainMonth', much: -0.5 }, hand: 'thick' },
  { id: 'spines', layer: 'skeleton', name: 'Spines', less: 'Few, short', more: 'Many, long', says: 'How many of its junctions are drawn out into spines, and how far', rule: { from: 'rainMonth', much: -1 }, hand: 'spines' },
  { id: 'lean', layer: 'skeleton', name: 'Turn and lean', less: 'Straight', more: 'Turned, leaning', says: 'How far it is turned along its length and leans, as a tree does on a headland', rule: { from: 'windDays', much: 1 }, hand: 'lean' },
  { id: 'polish', layer: 'surface', name: 'Polish', less: 'Matte', more: 'Polished', says: 'How smooth and glossy the bone is, evenly all over', rule: null, hand: 'polish' },
  { id: 'clear', layer: 'surface', name: 'Translucency', less: 'Solid', more: 'Clear', says: 'How far the bone can be seen through, with its colour still in it', rule: null, hand: 'clear' },
  { id: 'glass', layer: 'surface', name: 'Transparency', less: 'Dense with pigment', more: 'Clear as glass', says: 'How much pigment is in the bone. With less of it the bone is colourless and clear, as glass is: seen by what it reflects and by its rim', rule: null, hand: 'glass' },
  { id: 'slime', layer: 'surface', name: 'Sliminess', less: 'Clean', more: 'Slimed', says: 'Slime standing on the bone in beads', rule: null, hand: 'slime' },
  { id: 'wet', layer: 'surface', name: 'Wetness', less: 'Dry', more: 'Wet', says: 'Wet in patches and at its edges, and a little darker where it is wet', rule: null, hand: 'wet' },
  { id: 'colour', layer: 'surface', name: 'Colour', less: 'Ivory', more: 'Coloured', says: 'How much colour the bone takes. It is never let down into a dark colour', rule: null, hand: 'colour' },
  { id: 'size', layer: 'animal', name: 'Size', less: 'Small', more: 'Large', says: 'How large the whole body stands', rule: { from: 'rainMonth', much: 1 }, hand: 'size' },
  { id: 'hue', layer: 'animal', name: 'Hue', less: 'Blue', more: 'Amber', says: 'Its colour, round the wheel from blue in the cold through violet and rose to amber in the heat', rule: { from: 'temperatureMonth', much: 1 } },
  { id: 'depth', layer: 'animal', name: 'Depth of colour', less: 'Dusty', more: 'Saturated', says: 'How strong its colours are', rule: { from: 'humidityDays', much: 1 }, hand: 'depth' },
];
export const attr = (id: string): Attr | null => ATTRS.find((a) => a.id === id) ?? null;

/** The rule a place's body of this kind has for an attribute: most are the same for every kind. */
export function ruleOf(a: Attr, inner: Inner): { from: string; much: number } | null {
  // (a mantle and a ferrofluid stand as tall as they stand whatever the wind; strands are moved a little more by it)
  if (a.id === 'height') return inner === 'mantle' || inner === 'ferro' || inner === 'none' ? null : inner === 'strands' ? { from: 'windDays', much: 0.4 } : a.rule;
  return a.rule;
}

/** How one attribute stands, and by what: one row of what the Creator shows. */
export interface Drive {
  attr: AttrId;
  /** the reading that moves it, or '' where none does; and the weight of it */
  from: string; much: number;
  /** true where that is its place's own rule; false where a maker gave it */
  rule: boolean;
  /** its place's own rule for a body built as this one is, whatever a maker gave it since; null where no reading moves it by rule */
  own: { from: string; much: number } | null;
  /** the reading's figure and where it stands, 0 to 1. Null: the place has no such reading */
  figure: string | null; level: number | null;
  /** where the attribute stands in its span by its reading, 0 to 1; and where it stands once it is moved by hand from there (see `movedTo`) */
  at: number; with: number;
  /** by hand, -1 to 1: 0 where nothing was moved */
  hand: number;
  /** what that comes to, in words: 'Ribs of 0.027: heavy' */
  gives: string;
  /** where it has no part in this body, why: 'Its hue was set by hand' */
  deaf?: string;
}

/** Where an attribute stands in its span, 0 to 1, by a reading at this level under this weight. */
export const stands = (level: number | null, much: number) => (level === null ? 0.5 : clamp(0.5 + 0.5 * much * (2 * level - 1)));
/**
 * Where it stands once it is moved by hand, 0 to 1: from where its reading puts it, toward the end the hand names, by as
 * much of the way there as the hand says (-1, all the way to its least; 1, all the way to its most; 0, left where it was).
 */
export const movedTo = (at: number, by: number) => clamp(by < 0 ? at * (1 + by) : at + (1 - at) * by);
/** The hand that takes it from where its reading puts it to a place in its span: what `movedTo` is undone by. */
export const handFor = (at: number, to: number) => clamp(to < at ? (at > 0 ? to / at - 1 : 0) : at < 1 ? (to - at) / (1 - at) : 0, -1, 1);

// --- what grows on it ---

export type GrowthKey = 'hairs' | 'polyps' | 'vines' | 'threads' | 'fungi' | 'cups' | 'ice' | 'stores';
export interface GrowthKind {
  key: GrowthKey;
  name: string; one: string; many: string;
  /** what its length or height is called, and the ends of that; left out where it has none to move */
  long?: { name: string; less: string; more: string };
  /** it can be given to a body whose place gave it none */
  add?: boolean;
  says: string;
}
/** Everything a place may grow on a body, each of which a maker may take away, thin out or thicken, and shorten or lengthen. */
export const GROWTHS: GrowthKind[] = [
  { key: 'hairs', name: 'Hairs', one: 'hair', many: 'hairs', long: { name: 'How long', less: 'Short', more: 'Long' }, says: 'Fine hairs on its soft body' },
  { key: 'polyps', name: 'Polyps', one: 'polyp', many: 'polyps', long: { name: 'How long', less: 'Short', more: 'Long' }, says: 'Polyps on its ribs, where the sea is about it' },
  { key: 'vines', name: 'Vines', one: 'vine', many: 'vines', long: { name: 'How far out', less: 'Kept short', more: 'Held out' }, add: true, says: 'Vines that leave through its pores and weave over its ribs' },
  { key: 'threads', name: 'Moss', one: 'thread of moss', many: 'threads of moss', long: { name: 'How long', less: 'Short', more: 'Long' }, add: true, says: 'Moss and threads that hang from its ribs' },
  { key: 'fungi', name: 'Mushrooms', one: 'mushroom', many: 'mushrooms', long: { name: 'How tall', less: 'Small', more: 'Tall' }, add: true, says: 'Fungi that fruit on its bone' },
  { key: 'cups', name: 'Cups', one: 'cup', many: 'cups', long: { name: 'How large', less: 'Small', more: 'Large' }, says: 'Cups on its ribs, to hold on by' },
  { key: 'ice', name: 'Icicles', one: 'icicle', many: 'icicles', long: { name: 'How long', less: 'Short', more: 'Long' }, says: 'Icicles under its ribs, in a month below freezing' },
  { key: 'stores', name: 'Nuclei', one: 'nucleus', many: 'nuclei', long: { name: 'How large', less: 'Small', more: 'Large' }, says: 'Its stores: beads in its soft body' },
];
/** which of them a thing on a body is, or null for what is not offered here (mist, dust, arms) */
export function growthOf(e: { kind: string; on: string; thick?: number; by?: string }): GrowthKey | null {
  return e.kind === 'cilia' ? (e.on === 'shell' ? 'polyps' : 'hairs') : e.kind === 'vines' ? 'vines' : e.kind === 'drape' ? (e.thick ? 'ice' : 'threads')
    : e.kind === 'fungus' ? 'fungi' : e.kind === 'suckers' ? 'cups' : e.kind === 'nuclei' ? 'stores' : null;
}

/** What a thing may grow by while it is shown: the levels a place stands at this hour (see `levelsAt` in signals/weather.ts). */
export const GROWS_BY: { id: By; name: string; the: string }[] = [
  { id: 'wet', name: 'Water in the soil', the: 'the water in its ground' },
  { id: 'damp', name: 'Humidity', the: 'the damp of the air' },
  { id: 'warm', name: 'Temperature', the: 'the warmth of the hour' },
  { id: 'light', name: 'Length of day', the: 'the length of the day' },
  { id: 'wind', name: 'Wind', the: 'the wind' },
  { id: 'moon', name: 'Moon', the: 'the moon' },
  { id: 'mist', name: 'Mist', the: 'the mist' },
  { id: 'tide', name: 'Tide', the: 'the tide' },
  { id: 'swell', name: 'Waves', the: 'the swell' },
  { id: 'flow', name: 'River flow', the: 'the river' },
  { id: 'haze', name: 'Dust and smoke', the: 'the dust and smoke in the air' },
];
