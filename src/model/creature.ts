// From a place to a body. The weather of a place goes in, read as freshly as it can be had;
// a recipe for a shell, a kind of inner body, its colours and the smaller things that live
// on it come out, each with the figure that decided it.
//
// A body is made on four clocks, and the slow ones are used only where nothing quicker would
// be true:
//   this hour        how far everything on it is grown, how hard it presses, how it moves
//   last two days    how far it is turned and leans (wind), how much colour it has (humidity)
//   last thirty days how large it stands and how spined it is (rain), and its hue (temperature)
//   its year         what kind of body it is at all, how many cells and folds it has, and the
//                    span against which this hour's warmth and light are read
//
// And on the ground it stands on, which no weather tells: how much of it is under trees,
// how far it rises and falls, how much of it is sea, how much is bare, and how green a
// satellite last saw it. The ground is not painted onto the body. It decides how the body is
// built: a forest's stands tall on roots with threads hanging from it, a mountain's is thrown
// up into peaks, an island's is opened and fine as coral, a desert's is planed flat.
//
// And on chance. A place does not make one body: it makes a kind, and no two of a kind are
// alike. What the readings decide, they decide for every body of the place: what it lives by,
// what it is made of, its colour, how large it stands, what grows on it. What they leave open
// is settled afresh for each body by chance: which of several builds it has (a ball, a
// spindle, a star, a gourd, a string of beads, a disc, a cup, a crescent, a screw, a horn, a
// spire, lopsided, an urchin of needles, hooped, slatted, plated, scaled as a cone is, banded
// as a woodlouse is, a chambered coil as a nautilus is, winged, bladed, pleated as a fan is,
// a pillbox as a diatom is, or a low dome in five parts as a sand dollar is), how long
// or squat it is, how many cells its wall has and how they are laid out, how spined it is,
// and a few degrees of its hue. The dice are loaded by the place: steep ground makes a star
// likelier, wind a spindle, sea a cup. And where a reading stands close to a line (cold
// enough for a core, or not quite), chance says which side this one fell. Every body says
// what chance gave it, beside what its readings gave it. Body number 0 of a place is the
// plain one, with nothing left to chance.
//
// What reads what: the method. A body numbered from `PLACED` up to `RETURNED` is made by all of it. The lines marked *
// were always so, for every body, and are what a body numbered from `RETURNED` on is made by: for that one, see
// `RETURNED` below for what it has beside (a palette by its place, and the two kinds).
//
// Two rules say which reading may move which part of a body.
//   1. The slower a reading changes, the harder the part it moves. The ground and the year build bone: what kind of
//      body it is, its build, what its skeleton is made of, what stands on it. The month sets what a body lays down
//      slowly: its size, its ribs and spines, its hue. The last days set what it can shift in days: how it leans, how
//      deep its colour is, what is growing on it. This hour moves only what is soft.
//   2. A reading moves the part that the same force moves in a living thing.
//        water          fills. How large it stands*, how many cells it has*, how hard its chambers press*, how much
//                       colour it holds*
//        dryness        armours. Thick ribs, and spines*
//        warmth         colours. Cold is blue. A body in the soft colours warms from there through teal and green
//                       to gold in a place of damp air, through violet to magenta in a place of dry air, and no
//                       further; one in the deep colours on round through rose and coral to amber, the colours of
//                       flesh. Which it wears is by its kind and its place, and chance: a mantle, or a body from
//                       where the sea is all about, is likelier to be soft
//        the year's swing   divides. The folds round the body*, and bands in its tissue*
//        life about it  how many colours it wears. By the greenness of its ground, or the sea where it is mostly
//                       sea: bare ground wears one colour and its neighbours; a rainforest or a reef wears colours
//                       from across the wheel, as the things that live there do
//        wind           leans it and turns it*. On a windswept shore in the tropics it holds sails out (a year's
//                       mean wind of 20 km/h or more, sea about it, and a coldest month of 18 °C or warmer, as
//                       the animals that sail live in warm water); this hour's wind moves
//                       them. Away from such a shore a few bodies are made winged all the same, as a few of an
//                       aphid's young are: one in ten of those with chambers, a mantle or a core, and three in
//                       ten in a spell of wind a sail could use (20 km/h over the last two days)
//        the sea        opens and lightens it, as coral*, and stands polyps on its ribs*. It trails arms in it:
//                       the swell says how far out they are and how wide they sway (or the tide, where no
//                       wave height is read off its shore; or the wind over its water, where neither is)
//        a river        where the river nearest it is a river and not a brook (5 m³/s over the last thirty
//                       days) and there is no sea about it, it may trail a few arms in that: one body in ten in
//                       a dry week, seven in ten in a soaking one. How the river stands in its month says how
//                       far out they are
//        trees          roots, vines and moss*; tissue of packed cells*; a net of two weights, as a leaf has
//        high and steep ground   horns on high ground; peaks and cups on steep ground*, and muscle to hold on by
//        snow and frost veils over its cells; porcelain or pearl for bone*; icicles*
//        rain most days drops that never dry: pearls on its ribs; glazed bone*
//        light          where its cells crowd, by the swing of its days*; ringed spots between the tropics
//        the moon       light that is not its own, and pull. Its light rouses the sheen under every body's skin,
//                       which is not its own light either. Its pull is in the tide, which a body by the sea keeps
//                       its stores by*; a ferrofluid's spines stand to it*, a core draws in by it*, and a meeting
//                       under a moon more than half lit leaves a bud*
// No sign is laid over every body. Each is the mark of one kind of place, so that two places give plainly different
// animals: every body of a windswept shore in the tropics holds sails out, and no other place's bodies do as a kind. Chance is kept.
// It throws the build, the proportions and the counts, turns the hue a few degrees, and says which side a place close
// to a line falls on. It gives a body one thing its place has no reading for, and that to few: wings (see wind,
// above), and the reading of its last two days says how few. And the colours of a body's life are kept light, as the
// colours of things that live in water are, so that they sit on white bone.

import { closed, type Form, type Recipe } from '../body/shell';
import { rng } from '../body/rng';
import { scheme, pastel, css, lch, toLch, GOLD, ORCHID, PALETTES, PALETTE_IDS, type Palette, type PaletteId } from '../body/colour';
import { FINISHES, type Finish, type FinishName } from '../body/bone';
import type { By, Element, Inner, Look } from '../stage/stage';
import { ARM_OF, ARMS, MOVES, PUSHES, type Grow, type Hand, type Push, type Surface } from './design';
import { ATTRS, GROWS_BY, GROWTHS, growthOf, movedTo, ruleOf, source, stands, usual as usualOf, type AttrId, type Drive, type GrowthKey } from './layers';
import type { ArmKind } from '../body/arms';
import type { Moves } from '../body/membranes';

export interface Climate {
  /** rain and melted snow in the year, mm; days with 1 mm or more; snowfall in the year, cm */
  rain: number; wetDays: number; snow: number;
  /** mean temperature of the year, of its warmest month and of its coldest, °C */
  temperature: number; warmest: number; coldest: number;
  /** mean humidity, %, and mean wind, km/h */
  humidity: number; wind: number;
  /** the longest and shortest days of the year, hours */
  longestDay: number; shortestDay: number;
}

/** The ground about a place, for two kilometres (cover, greenness) or thirteen (height). */
export interface Land {
  /** metres above the sea, and the most the ground rises and falls about it */
  height: number; relief: number;
  /** the share of the ground about it that is sea, 0 to 1 */
  sea: number;
  /** the share under trees, under other growth, and bare, each in percent; null where the satellite product has a gap */
  tree: number | null; growth: number | null; bare: number | null;
  /** greenness (NDVI, 0 to 1): the year's mean, its most and least, and the last the satellite saw, with its date */
  green: number; greenest: number; leanest: number; greenNow: number; greenAt: string | null;
  trace: [string, number][];
}

export interface Place {
  id: string; name: string; region: string; kind: string;
  lat: number; lon: number;
  climate: Climate;
  land?: Land;
  /**
   * The one animal the place is known for, where it is known for one: its bodies are built after it (see "the two
   * kinds", in `creature`). 'medusa': the jellyfish of a lake of sea water. 'butterfly': the butterflies that winter in
   * one forest. No other place has wings of either sort.
   */
  after?: 'medusa' | 'butterfly';
}

/** The weather as it has just been: this hour, the last two days, the last thirty. */
export interface Weather {
  rain: number; week: number; humidity: number; wind: number; temperature: number; daylight: number; moon: number;
  /** water in the soil, m³ to a m³; null where the model gives none */
  soil: number | null;
  /** 1 while the sun is up at the place */
  sun: number;
  /** how far can be seen, km, and the low cloud, % */
  visibility: number; lowCloud: number;
  /** means of the last two days, and the rain and mean temperature of the last thirty */
  humidityDays: number; windDays: number; rainMonth: number; temperatureMonth: number;
  /** the sea off it, where there is one: the height of its waves, m, and how fast its level is changing, m/h */
  waves?: number | null; seaTrend?: number | null;
  /** fine particles and dust in its air, µg/m³ */
  smoke?: number | null; dust?: number | null;
  /** where the river nearest it stands between its least and most of the last thirty days, 0 to 1 */
  river?: number | null;
  /** and the mean of what that river carried over those thirty days, m³/s. A body made before this was read has none */
  riverFlow?: number | null;
  /** the day of the year it was read on, 1 to 366 */
  day?: number | null;
  /** gusts, km/h; the cloud over it, %; the UV index; the sea's own temperature, °C. A body made before these were read has none */
  gust?: number | null; cloud?: number | null; uv?: number | null; seaTemperature?: number | null;
}

export type Span = 'This hour' | 'Last two days' | 'Last thirty days' | 'Its ground' | 'Its year' | 'By chance' | 'By hand';

export interface Reason {
  /** which clock it was read on, what was measured, the figure, and what it did to the body */
  span: Span;
  measure: string;
  figure: string;
  gives: string;
  /** what it says besides, of what grows on the body; or true, where it speaks of nothing else. Neither is shown while growths are hidden (see src/shown.ts) */
  growth?: string | true;
}

export interface Creature {
  recipe: Recipe;
  inner: Inner;
  look: Look;
  /** its size beside the others: a body in a dry month is small, one in a wet month large */
  scale: number;
  /** the name of its kind of inner body, in a word or two */
  life: string;
  /** true where the weather could be had; false where the body had to be made from its year alone */
  live: boolean;
  reasons: Reason[];
  /** what each thing on it grows by, in words, for the levels shown beside it */
  grows: { by: By; what: string }[];
  /** which of the named builds it has ('plated', 'bladed' and so on), or nothing for any other */
  build: string;
  /** where its shape is one build's and its wall another's: the two, by name */
  cross?: [string, string];
  /** its build in words: 'a spindle, drawn out to a point at each end'. Nothing, for the plain build of its kind */
  says: string;
  /** the build its place threw for it, by name ('plain' for the plain one), whatever a maker then named */
  thrown: string;
  /** the shapes and the walls its kind of body can be given by name */
  shapes: string[];
  walls: string[];
  /** a push that has nothing on this body to act on, and why */
  deaf: Partial<Record<keyof Push, string>>;
  /** where a shape and a wall were named that cannot be one piece together: what was done instead */
  unfit?: string;
  /** how many of each thing reaches out from it: as its place gave, and as it has now, with whatever a maker asked */
  reach: Record<'hairs' | 'vines' | 'threads' | 'arms', { given: number; now: number }>;
  /** the kind its arms are, or would be were it given any */
  arm: ArmKind;
  /** what its place gave it arms to trail in, where it gave it any: its sea, or the river by it */
  armsIn?: 'sea' | 'river';
  /** what moves each attribute of it, by how much, and what that comes to: one for every attribute in layers.ts */
  drives: Drive[];
  /** each kind of thing that grows on it, or could */
  growths: Grown[];
  /** the palette it wears, whether a maker named it, and how likely its place makes each (a body numbered from `RETURNED` on) */
  palette?: { id: PaletteId; name: string; says: string; hand: boolean; own: PaletteId; odds: PaletteOdds[] };
  /** its wings, where it has any: what they are, how many of them, how many spikes (or veins) each has of itself and has now, and, of soft ones, what their ripples go by of themselves */
  wings?: { kind: 'sheets' | 'fans' | 'sails'; soft: boolean; hung: boolean; count: number; given: number; now: number; ripplesBy?: By };
  /** the animal it is built after, where its place is known for one and it is of that kind */
  after?: 'medusa' | 'butterfly';
}

/** One kind of thing that grows on a body: how many its place gave and it has now, and what it grows by. */
export interface Grown {
  key: GrowthKey;
  given: number; now: number;
  /** the reading it grows by, as its place gave it and as it is now ('always': it is always full grown). Null: it has none of this */
  gave: By | 'always' | null; by: By | 'always' | null;
  /** taken away by hand */
  off: boolean;
  /** why its place gave it this, or gave it none */
  why: string;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/**
 * Bodies numbered from here on may be thrown as one of the builds that came after bodies were being kept (see `builds`).
 * One numbered below it is thrown for among the builds there were, as it always was: so it is the body it was.
 */
export const NEWER = 100000;
/**
 * Bodies numbered from here on lean, all of them, toward what those later builds are made of (see "its lean", below):
 * the later builds are thrown twice as often, and a body of any other build carries something of theirs as well. One
 * numbered below it is the body it was.
 */
export const LEANT = 1000000;
/**
 * Bodies numbered from here on are made by the method (see "What reads what", at the head of this file): what a body
 * holds out into the wind and trails in the water, the colours of its life and what its tissue is made of are each
 * given by a reading of its place, for a stated reason, and chance settles only what the readings leave open. One
 * numbered below it is the body it was.
 */
export const PLACED = 10000000;
/**
 * Bodies numbered from here on are made as bodies were made before any of the three above: thrown for among the first
 * builds only, with no lean and none of the method's marks. Three things are theirs beside. Their colours are one of
 * several palettes, thrown for by weights their place gives (see `paletteOdds`). A place known for one animal builds
 * its bodies after that animal, and those two kinds are the only ones with wings (see `Place.after`). And an arm
 * rooted in a core is counted from the first bone it passes. The Creator numbers a new body from here. One numbered
 * below it is the body it was.
 */
export const RETURNED = 100000000;
const LATER = ['veined', 'beaded', 'veiled', 'crested', 'sheeted'];
/** How far out a medusa's sheets are in a flat sea, 0 to 1: the swell opens them the rest of the way. A medusa is known by its sheets, so a calm day does not draw them back to stubs. */
const SHEETS_OUT = 0.75;
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 9973; };
/** the year's mean wind a shore must have to hold sails out, km/h: a moderate breeze. And the year's mean below which its sea is under ice, °C */
const SAIL = 20, FROZEN = -2;
/** the coldest month a place may have and be in the tropics, °C: where Köppen draws them */
const TROPIC = 18;
/** what the river nearest a place must have carried over the last thirty days to be a river and not a brook, m³/s */
const RIVER = 5;
/** the kinds of body that may be made winged away from a windswept shore (see `sign.morph`): the three the first winged studies were of */
const MORPHS: Inner[] = ['chambers', 'mantle', 'core'];
const HUES: [number, string][] = [[20, 'rose'], [50, 'coral'], [GOLD, 'amber'], [100, 'gold'], [130, 'gold-green'], [165, 'green'], [200, 'teal'], [255, 'blue'], [290, 'blue-violet'], [325, 'violet'], [350, 'magenta'], [361, 'rose']];
export const hueName = (h: number) => HUES.find(([to]) => (((h % 360) + 360) % 360) < to)![1];
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');
const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const LIVES: Record<Inner, string> = { core: 'a core with vines', ferro: 'a ferrofluid', strands: 'capillary strands', mantle: 'a mantle', chambers: 'pressure chambers', none: '' };

export interface PaletteOdds { id: PaletteId; name: string; weight: number; share: number; why: string }
/**
 * How likely each palette is for a body of this kind from this place. Every palette a place has any reason for is
 * thrown for, and the first colours are thrown for everywhere: so a place does not paint every body alike, but most
 * of its bodies are in the colours such a place is known by. Each weight is one reading of the place, or two.
 *   earth and flesh   by how much of its ground is under trees, and how green it is the year round
 *   cold              by how hard its coldest month is, and its snow
 *   reef              by the sea about it, where its coldest month is warm
 *   pastel            a little everywhere; more by the sea, and for a mantle, which is a jelly
 *   mineral           by how much of its ground is bare, and how little rain it has
 * (Every figure here is a first guess, and each is in this one place.)
 */
export function paletteOdds(place: Place, inner: Inner): PaletteOdds[] {
  const c = place.climate, L = place.land;
  const land = 1 - (L ? clamp(L.sea) : 0), sea = L ? clamp(L.sea) : 0;
  const canopy = L ? clamp((L.tree ?? 0) / 70) : 0, lush = L ? clamp((L.green - 0.4) / 0.4) : 0, bare = L ? clamp(((L.bare ?? 0) - 30) / 60) : 0;
  const frost = clamp((2 - c.coldest) / 14), snowy = clamp(c.snow / 230), warmSea = sea * clamp((c.coldest - 16) / 6), parched = clamp((600 - c.rain) / 500);
  const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
  const all: Omit<PaletteOdds, 'share' | 'name'>[] = [
    { id: 'first', weight: 1, why: 'Thrown for everywhere.' },
    { id: 'earth', weight: (1.7 * canopy + 0.5 * lush) * land, why: `Under trees: ${L?.tree ?? 0}% of its ground, green at ${(L?.green ?? 0).toFixed(2)} over the year.` },
    { id: 'cold', weight: 2 * frost + 0.6 * snowy, why: `Its coldest month: ${c.coldest.toFixed(1)} °C, with ${n0(c.snow)} cm of snow in the year.` },
    { id: 'reef', weight: 2.4 * warmSea, why: `Warm sea about it: ${pct(sea)} of its ground, and a coldest month of ${c.coldest.toFixed(1)} °C.` },
    { id: 'pastel', weight: 0.15 + 0.8 * sea + (inner === 'mantle' ? 0.5 : 0), why: `A little everywhere; more by the sea (${pct(sea)} here)${inner === 'mantle' ? ', and for a mantle, which is a jelly' : ''}.` },
    { id: 'mineral', weight: (1.8 * bare + 0.7 * parched) * land, why: `Bare ground: ${L?.bare ?? 0}% of it, with ${n0(c.rain)} mm of rain in the year.` },
  ];
  // (a palette with next to no reason for it at a place is not thrown for there at all)
  const kept = all.filter((p) => p.weight >= 0.12), sum = kept.reduce((n, p) => n + p.weight, 0);
  return kept.map((p) => ({ ...p, name: PALETTES[p.id].name, share: p.weight / sum })).sort((a, b) => b.weight - a.weight);
}

/**
 * A body for a place. `turn` is which of the bodies the place could make this one is: 0 is
 * the plain one, and any other number is a body of its own, the same whenever it is asked
 * for again. `w` is the weather as it has just been; left out (it could not be had), the
 * year's own means stand in for it, and the body says so. `hand` is what a maker asked of it in
 * the Creator (see design.ts): left out, the place and chance make it alone, as they always did.
 */
export function creature(place: Place, turn = 0, w: Weather | null = null, hand: Hand | null = null): Creature {
  const c = place.climate, live = w !== null;
  const reasons: Reason[] = [], grows: Creature['grows'] = [];
  const usual = c.rain / 12;
  // what the last thirty days and the last two have been; the year's means where they are not known
  const rainMonth = w ? w.rainMonth : usual, tempMonth = w ? w.temperatureMonth : c.temperature;
  const humid = w ? w.humidityDays : c.humidity, wind = w ? w.windDays : c.wind;
  const recent: Span = live ? 'Last thirty days' : 'Its year', days: Span = live ? 'Last two days' : 'Its year';

  // --- chance: what the readings leave open is settled by it, the same way each time for the same number ---
  const free = turn !== 0, rand = rng(hash(place.id) * 7919 + turn * 104729);
  /** a figure, more or less: up to `by` of itself either way */
  const about = (x: number, by: number) => (free ? x * (1 + by * (rand() * 2 - 1)) : x);
  /** up to `by` either way, to add to a figure */
  const shift = (by: number) => (free ? by * (rand() * 2 - 1) : 0);
  /** somewhere between two figures */
  const within = (lo: number, hi: number) => lo + (hi - lo) * rand();
  const odds = (p: number) => free && rand() < p;
  /** of several that could be, the first is the likeliest; the plain body always has the first */
  const oneOf = <T,>(all: T[]): T | null => (all.length === 0 ? null : !free || all.length === 1 || rand() < 0.55 ? all[0] : all[1 + Math.floor(rand() * (all.length - 1))]);
  // --- the method's own chances, for a body numbered from `PLACED` on. They are a run of their own, and every one of
  // them is drawn whether or not it is used: so nothing else about a body turns on them, and what one reading gives
  // never moves what another gave ---
  const back = turn >= RETURNED, ruled = turn >= PLACED && !back;
  // (and the chances of a body numbered from `RETURNED` on: a run of their own too, all drawn)
  const rdraw = rng(hash(place.id) * 5237 + turn * 9811 + 61);
  const rd = { palette: rdraw(), flip: rdraw(), side: rdraw(), two: rdraw(), clear: rdraw() };
  const pdraw = rng(hash(place.id) * 3571 + turn * 8263 + 97);
  const pd = {
    side: pdraw(), two: pdraw(), sail: pdraw(), sails: pdraw(), sailLong: pdraw(), sailSlack: pdraw(), stand: pdraw(), arm: pdraw(), arms: pdraw(), armLong: pdraw(),
    skin: pdraw(), skinOther: pdraw(), veined: pdraw(), pearls: pdraw(), veil: pdraw(), horns: pdraw(), strings: pdraw(),
    // (drawn after the rest, so that those fall as they fell)
    morph: pdraw(), river: pdraw(), riverLine: pdraw(), rivers: pdraw(),
    palette: pdraw(),
  };

  const windy = clamp((wind - 4) / 22), damp = clamp((humid - 20) / 72);
  // --- what a maker gave a reading to (see layers.ts). An attribute that was given one stands where that reading puts
  // it in its span; one that was given none is moved by its place's own rule, by the same lines as it always was ---
  const W: Weather = w ?? usualOf(place), ties = hand?.ties ?? [];
  /** where an attribute stands in its span, 0 to 1, by the reading a maker gave it; null where it was given none */
  const at = (id: AttrId): number | null => {
    const t = ties.find((x) => x.attr === id);
    if (!t) return null;
    const from = source(t.from);
    return stands(from ? from.level(place, W) : null, from ? clamp(t.much, -1, 1) : 0);
  };
  const L = place.land;
  // (seventy parts in a hundred under trees is closed forest; 1,800 m of rise and fall in 13 km is high mountain)
  const canopy = L ? clamp((L.tree ?? 0) / 70) : 0, rugged = L ? clamp(L.relief / 1800) : 0, sea = L ? clamp(L.sea) : 0, bare = L ? clamp(((L.bare ?? 0) - 30) / 60) : 0;
  const green = L ? clamp(L.greenNow / 0.85) : 0.5;

  // --- its year: what kind of body it is ---
  const wetYear = clamp(Math.log(c.rain / 60) / Math.log(60));
  const season = clamp((c.warmest - c.coldest) / 40), swing = clamp((c.longestDay - c.shortestDay) / 24), snowy = clamp(c.snow / 230);
  // (how much of its ground is bare: rock, sand or salt)
  const dust = bare;
  // (a place close to one of these lines makes bodies of both kinds: each reading is taken a little more or less than it is)
  const kind = (cold: number, rain: number, blow: number): Inner => (cold < -5 ? 'core' : rain < 250 && dust > 0.6 ? 'ferro' : rain < 700 ? 'strands' : blow >= 17 ? 'mantle' : 'chambers');
  const given = kind(c.coldest + shift(3), about(c.rain, 0.2), c.wind + shift(2.5));
  // (a maker may set it outright; its place still says what it would have been)
  const set = hand?.inner && hand.inner !== 'none' ? hand.inner : null;
  const inner = set ?? given;
  const crossed = !set && inner !== kind(c.coldest, c.rain, c.wind);
  const life = LIVES[inner];
  reasons.push(
    set && set !== given ? { span: 'By hand', measure: 'Its kind of body', figure: life, gives: `Its place would have made ${LIVES[given]}. It was given ${life} instead.` }
    : inner === 'ferro' ? { span: 'Its ground', measure: 'Rain in the year, on bare ground', figure: `${n0(c.rain)} mm, ${place.land?.bare ?? 0}% bare`, gives: 'Almost no water, and bare mineral ground. The life is a black fluid with iron in it, which stands up in spines toward whatever pulls at it.' }
    : inner === 'core' ? { span: 'Its year', measure: 'Coldest month', figure: `${c.coldest.toFixed(1)} °C`, gives: 'Too cold to live against the wall. A second wall stands inside the first, and the life is drawn into a core between them.' }
    : inner === 'strands' ? { span: 'Its year', measure: 'Rain in the year', figure: `${n0(c.rain)} mm`, gives: 'Too little water to fill chambers. The life is thin strands that carry what there is from arm to arm.' }
    : inner === 'mantle' ? { span: 'Its year', measure: 'Mean wind of the year', figure: `${c.wind.toFixed(1)} km/h`, gives: 'Wind enough to move a body. The life is one thin mantle, open along a seam, that a gust can send a wave through.' }
    : { span: 'Its year', measure: 'Rain in the year', figure: `${n0(c.rain)} mm`, gives: 'Water enough to hold under pressure. The life is bladders pressed together, which fill and come out at the ports.' },
  );
  if (crossed) reasons.push({ span: 'By chance', measure: 'Which kind of body', figure: `no. ${turn}`, gives: `Its place stands close to the line between two kinds of body, and makes both. This one fell on the side of ${life}.` });

  // --- chance again: its build. The place loads the dice; the throw is this body's own ---
  const windYear = clamp((c.wind - 6) / 16);
  // (`thorns`: the furthest its spines may stand, where its build leaves little room for them)
  // (`wall`: what its build asks of its wall, where that is not a net of cells with spines drawn up from it)
  // (`is`: how far it has each of the characters a maker may push toward. `part`: 'wall' where it is a way of building
  // a wall, which any shape may be given; 'whole' where its shape and its wall are one design and are not parted)
  type Build = { /** where it is the shape of one and the wall of another: the two */ cross?: [string, string]; /** a name for it, where a page may ask for one of this build */ id?: string; is?: Partial<Push>; part?: 'wall' | 'whole'; weight: number; says: string; loaded: string; form: Partial<Form>; stretch?: [number, number, number]; thorns?: number; /** how much of its kind's folding it keeps: armour does not crease deep */ crease?: number; wall?: Partial<Recipe>; /** the sheets it holds out past its skeleton (see membranes.ts): how long, how open their film, how many rows of beads, how much more edge than span, and whether the beads are dark */ sheets?: { size: number; pores: number; rows: number; slack: number; dark: boolean } };
  const high = L ? clamp(L.height / 2200) : 0;
  // --- the signs of its place (a body numbered from `PLACED` on). Each of these is the mark of one kind of place: it
  // is given by one reading, to the places where that reading holds and to no others, so that two places give plainly
  // different animals and nothing is laid over all of them. Chance says only which side a place close to a line falls,
  // and how much of the thing there is. (A body made before the method has these by its lean, below: by chance,
  // whatever its place.)
  const near = (x: number, line: number, by: number, draw: number) => x + by * (2 * draw - 1) >= line, atLine = (x: number, line: number, by: number) => Math.abs(x - line) < by;
  // (Sails are for few: the line is a year whose mean wind is a moderate breeze, 20 km/h, which is where small craft
  // sail well. The water must be open: a sea whose year is colder than sea water freezes at is under ice. And it must
  // be warm: the animals that hold a sail to the wind, the by-the-wind sailor and the man-of-war, are animals of warm
  // seas, so the shore must be in the tropics, where the coldest month is 18 °C or warmer.)
  const openSea = sea > 0.15 && c.temperature > FROZEN, warmSea = openSea && c.coldest >= TROPIC;
  // how wet the last week has been: 35 mm in it soaks anything; damp air holds a little of that; rain this hour, a little more
  const soak = w ? clamp(0.75 * clamp(w.week / 35) + 0.3 * clamp((w.humidityDays - 60) / 30) + (w.rain > 0.3 ? 0.15 : 0)) : clamp(c.wetDays / 200);
  // (Winged, away from a windswept shore. An aphid colony bears mostly wingless young, and some with wings, and more of
  // those when it is time to move on. So here: of the bodies a place makes with chambers, a mantle or a core, one in ten
  // is made winged, and three in ten in a spell of wind a sail could use: the same 20 km/h, over the last two days.
  // Between 16 and 20 km/h it is somewhere between. It is the one thing chance gives a body that no reading of its
  // place asks for, and it gives it to few.)
  const wingOdds = 0.1 + 0.2 * clamp((wind - (SAIL - 4)) / 4);
  // (Arms in a river. Where the river nearest a place is a river and not a brook, and there is no sea about it, a body
  // may trail a few arms in that; and the wetter its week, the likelier: one in ten in a dry week, seven in ten in a
  // soaking one. The river is read only with the weather: a body made from its year alone has none.)
  const flow = w && typeof w.riverFlow === 'number' ? w.riverFlow : null, riverOdds = 0.1 + 0.6 * soak;
  const sign = !ruled ? null : {
    /** a windswept shore in the tropics: wind enough to fill a sail, and warm open water to sail on */
    sails: warmSea && near(c.wind, SAIL, 1.5, pd.sail),
    /** winged, away from such a shore: a few of any place's bodies are, and more of those made in a windy spell */
    morph: !(warmSea && near(c.wind, SAIL, 1.5, pd.sail)) && MORPHS.includes(inner) && pd.morph < wingOdds,
    /** a shore: it trails arms in the swell */
    arms: inner !== 'none' && near(sea, 0.15, 0.04, pd.arm),
    /** a river, and no sea: in a wet week it may trail a few arms in the river */
    river: inner !== 'none' && !near(sea, 0.15, 0.04, pd.arm) && flow !== null && near(flow, RIVER, 1.5, pd.riverLine) && pd.river < riverOdds,
    /** closed forest: its net is of two weights, as a leaf is */
    veined: near(canopy, 0.6, 0.08, pd.veined),
    /** rain most days: drops stand on its ribs */
    pearls: near(c.wetDays, 250, 15, pd.pearls),
    /** deep snow: its cells are closed over */
    veil: near(c.snow, 60, 10, pd.veil),
    /** high ground: horns */
    horns: !!L && near(L.height, 1200, 150, pd.horns),
  };
  /** 1, or nothing for a build that is the mark of a kind of place this is not */
  const only = (k: 'sails' | 'veined' | 'pearls' | 'veil') => (sign && !sign[k] ? 0 : 1);
  /**
   * What a later build has in its wall beside its own mark: a beaded one's trunks and veils, a veiled one's trunks. A
   * body made by the method has it only where its place gives that too (trunks under trees, veils under snow), so that
   * nothing is on it that its place has no reading for. One made before has it always, as it did. The figure is drawn
   * either way, so nothing else about a body turns on this.
   */
  const also = (mark: 'veined' | 'veil', key: 'veined' | 'veil' | 'pore', v: number): Partial<Recipe> => (!sign || sign[mark] ? { [key]: v } : {});
  // (the builds that came later draw their chances from a run of their own, so the ones before them are built as they were)
  const more = rng(hash(place.id) * 6151 + turn * 7727), span = (lo: number, hi: number) => lo + (hi - lo) * more();
  // (and the ones that came after bodies were being kept, from another: see the end of the list)
  const late = rng(hash(place.id) * 2713 + turn * 5381 + 29), lspan = (lo: number, hi: number) => lo + (hi - lo) * late(), newer = back ? 0 : ruled ? 1 : turn >= LEANT ? 2 : turn >= NEWER ? 1 : 0;
  const every: Build[] = inner === 'strands' ? [
    { weight: 1.3, says: '', loaded: '', form: {} },
    { weight: 0.5 + sea, id: 'dome', is: { flat: 0.4 }, says: 'a dome, its arms hanging from it as scallops', loaded: 'Sea about a place makes that likelier.', form: { taper: -within(0.3, 0.45) }, stretch: [1, within(1.6, 2), 1] },
    { weight: 0.7, id: 'clover', says: 'a clover of fat lobes', loaded: '', form: { lobes: 2 + Math.floor(rand() * 2), fold: within(0.58, 0.66) }, stretch: [1, within(1.15, 1.45), 1] },
    { weight: 0.5 + rugged, id: 'wheel', is: { spiky: 0.5, flat: 0.3 }, says: 'a wheel of many short arms', loaded: 'Steep ground makes that likelier.', form: { lobes: 6 + Math.floor(rand() * 2), fold: within(0.4, 0.48) } },
    { weight: 0.5 + windy, id: 'boat', is: { long: 0.7 }, says: 'a boat, longer one way than the other and bent along its keel', loaded: 'Wind makes that likelier.', form: { bend: within(0.25, 0.4) }, stretch: [1, 1, within(0.55, 0.7)] },
  ] : inner === 'mantle' ? [
    { weight: 1.3, says: '', loaded: '', form: {} },
    { weight: 0.6 + windy, id: 'sleeve', is: { long: 0.5, lacy: 0.3 }, says: 'a sleeve, open at both ends', loaded: 'Wind makes that likelier.', form: { base: within(0.14, 0.2), taper: -0.1 } },
    { weight: 0.7, id: 'sickle', is: { long: 0.5 }, says: 'a sickle, bent along its length', loaded: '', form: { bend: within(0.4, 0.6) } },
    { weight: 0.7, id: 'bulb', is: { flat: 0.3 }, says: 'a bulb, broad below and drawn to a neck', loaded: '', form: { waist: -within(0.15, 0.25), waistAt: -0.3, taper: -within(0.38, 0.5) }, stretch: [1.2, 0.85, 1.25] },
    { weight: 0.5 + windy, id: 'wrung', says: 'wrung along its length, as a cloth is', loaded: 'Wind makes that likelier.', form: { twist: within(1.7, 2.5) } },
  ] : [
    { weight: 1.2, says: '', loaded: '', form: {} },
    { weight: 0.35 + 1.5 * windYear, id: 'spindle', is: { long: 1 }, says: 'a spindle, drawn out to a point at each end', loaded: 'A windy year makes that likelier.', form: { dimple: -within(0.45, 0.75) }, stretch: [0.8, within(1.35, 1.6), 0.8] },
    { weight: 0.35 + 1.6 * rugged, id: 'star', is: { spiky: 0.8 }, says: 'a star, with limbs standing out from it every way', loaded: 'Steep ground makes that likelier.', form: { arms: 3 + Math.floor(rand() * 5), armReach: within(0.5, 0.9), armSharp: within(3.5, 9) } },
    { weight: 0.3 + 1.4 * bare, id: 'disc', is: { flat: 1 }, says: 'a disc, pressed flat, with a belt round it', loaded: 'Bare ground makes that likelier.', form: { dimple: within(0.25, 0.5), waist: -within(0.1, 0.2) }, stretch: [1.15, within(0.5, 0.62), 1.15] },
    ...(inner === 'core' ? [] : [{ weight: 0.25 + 1.8 * sea, id: 'cup', says: 'a cup, wide and open at one end', loaded: 'Sea about a place makes that likelier.', form: { taper: within(0.3, 0.45), open: within(0.2, 0.3), dimple: 0.15 } }]),
    { weight: 0.35 + 1.3 * season, id: 'gourd', is: { long: 0.7 }, says: 'a gourd, drawn in at a waist', loaded: 'A year in two unlike halves makes that likelier.', form: { waist: within(0.38, 0.58), waistAt: within(-0.35, 0.35) }, stretch: [0.95, within(1.3, 1.5), 0.95] },
    { weight: 0.3 + 1.3 * clamp(c.wetDays / 220), id: 'beads', is: { long: 0.8 }, says: 'a string of beads', loaded: 'Rain that comes in many spells makes that likelier.', form: { beads: 2 + Math.floor(rand() * 3), bead: within(0.22, 0.36) }, stretch: [0.85, within(1.35, 1.7), 0.85] },
    { weight: 0.3 + 1.2 * windy, id: 'crescent', is: { long: 0.6 }, says: 'a crescent, bent along its length', loaded: 'Wind makes that likelier.', form: { bend: within(0.38, 0.6), taper: within(-0.15, 0.15) }, stretch: [0.9, 1.35, 0.9] },
    { weight: 0.4 + 0.9 * swing, id: 'screw', says: 'a screw: its folds wind round it as they run', loaded: 'Days that swing through the year make that likelier.', form: { lobes: 2 + Math.floor(rand() * 3), fold: within(0.3, 0.42), spiral: within(2.5, 4.5), twist: within(0.6, 1.2) } },
    { weight: 0.45, id: 'lump', says: 'a lump, no two sides of it alike', loaded: '', form: { bump: within(0.28, 0.4), arms: 2 + Math.floor(rand() * 2), armReach: within(0.25, 0.4), armSharp: within(2, 3) } },
    { weight: 0.55, id: 'lopsided', says: 'lopsided: swollen on one side and drawn in on the other', loaded: '', form: { lop: within(0.4, 0.7), bend: within(0.1, 0.25) } },
    { weight: 0.4 + 1.4 * high, id: 'horn', is: { shell: 0.8, long: 0.3 }, says: 'a horn: a tube wound part of the way round on itself, narrow at one end and wide at the other', loaded: 'High ground makes that likelier.', form: { coil: within(1.3, 2.5), coilGrow: within(0.12, 0.26), coilRise: rand() < 0.4 ? within(0.4, 1) : 0, lobes: 0, twist: within(0.2, 0.9), open: within(0.1, 0.18) }, stretch: [0.4, 1.4, 0.4], thorns: 0.1 },
    { weight: 0.3 + 1.5 * sea, id: 'spire', is: { shell: 1 }, says: 'a spire: a tube wound more than once round, each turn standing clear of the last', loaded: 'Sea about a place makes that likelier.', form: { coil: within(3.3, 5), coilGrow: within(0.04, 0.12), coilRise: within(1.22, 1.6), lobes: 0, twist: within(0, 0.5), open: within(0.08, 0.14) }, stretch: [0.36, 1.4, 0.36], thorns: 0.08 },
    { weight: 0.3 + 1.3 * bare, id: 'urchin', is: { spiky: 1 }, part: 'wall', says: 'an urchin: a small net with one straight needle standing from nearly every junction of it, a few of them very long', loaded: 'Bare ground makes that likelier.', form: { lobes: 0, fold: 0, open: 0, taper: 0, twist: 0, bend: 0 }, stretch: [0.52, 0.52, 0.52], wall: { needles: within(0.6, 0.9), spikes: 0, reach: within(1.2, 1.7), cells: 56 + Math.floor(rand() * 30), inner: 0, order: 0 } },
    { weight: 0.3 + 1.2 * windYear, id: 'hooped', is: { lacy: 0.6 }, part: 'wall', says: 'hooped: not a net but rings round its length, no two standing alike, held by a rail that winds along it and runs out into a tail', loaded: 'A windy year makes that likelier.', form: { lobes: 0, fold: 0, open: 0, sway: within(0.2, 0.45), taper: -within(0.15, 0.4) }, stretch: [0.6, within(1.4, 1.6), 0.6], wall: { plan: 'hoops', rows: 8 + Math.floor(rand() * 6), rails: 1 + Math.floor(rand() * 2), rib: within(0.022, 0.03), flat: within(1.6, 2.6), spikes: 0, reach: within(0.35, 0.6), ports: 0, inner: 0 } },
    { weight: 0.3 + 1.1 * sea, id: 'slatted', is: { lacy: 0.8 }, part: 'wall', says: 'slatted: close ribs round it between a few rails that run its length, a row of slots between each two rails', loaded: 'Sea about a place makes that likelier.', form: { open: within(0.12, 0.2) }, wall: { plan: 'slats', rows: 26 + Math.floor(rand() * 8), rails: 5 + Math.floor(rand() * 4), rib: 0.016, flat: 2.4, web: 0.3, spikes: 0, ports: 0, inner: 0 } },
    // armour, and shells: each built by a rule that something living builds by
    { weight: 0.3 + 1.2 * (1 - wetYear), id: 'plated', is: { armour: 1 }, part: 'wall', says: 'plated: not a net but plates, one to a cell, each raised to a boss at its middle, with a seam between it and the next and a tie under every place where three meet', loaded: 'A dry year makes that likelier.', form: { open: 0 }, crease: 0.4, wall: { plan: 'plates', cells: 32 + Math.floor(more() * 30), rib: span(0.02, 0.025), web: 0.4, gap: span(0.08, 0.13), spikes: 0, ports: 0, inner: 0, ...(more() < 0.35 ? { needles: span(0.3, 0.65), reach: span(0.5, 0.9) } : {}) } },
    { weight: 0.3 + 1.3 * canopy, id: 'scaled', is: { armour: 1 }, part: 'wall', says: 'scaled, as a cone is: its scales stand a golden angle apart, which lays them in two sets of spirals that cross, and the counts of the two sets are always neighbours in the Fibonacci numbers. Each scale lies over the ones behind it', loaded: 'Trees about a place make that likelier.', form: { lobes: 0, fold: 0, open: 0, taper: -span(0.1, 0.3) }, stretch: [0.82, span(1.2, 1.45), 0.82], wall: { plan: 'scales', cells: [55, 89, 89, 144][Math.floor(more() * 4)], rib: span(0.02, 0.024), web: 0.45, spikes: 0, ports: 0, inner: 0 } },
    { weight: 0.3 + 1.2 * season, id: 'banded', is: { armour: 0.9, long: 0.3 }, part: 'wall', says: 'banded, as a woodlouse is: arched bands over its back from end to end, each lapping the one behind it, held by a keel and a rail down either flank. Its belly is open', loaded: 'A year in unlike seasons makes that likelier.', form: { lobes: 0, fold: 0, open: 0, bend: span(0.15, 0.4), taper: -span(0.05, 0.3) }, stretch: [0.78, span(1.3, 1.5), 0.78], wall: { plan: 'bands', rows: 7 + Math.floor(more() * 6), cover: span(0.62, 0.8), rib: span(0.022, 0.026), web: 0.45, spikes: 0, ports: 0, inner: 0, reach: span(0.3, 0.5) } },
    (() => {
      // (each turn is wider than the last by the golden ratio twice over, or near it: 2.6 times)
      const wider = 2.618034 * span(0.96, 1.08);
      return { weight: 0.3 + 1.2 * sea, id: 'coil', is: { shell: 1 }, says: `a chambered coil, as a nautilus is: a tube wound flat on itself, each turn ${wider.toFixed(1)} times as wide as the last (the golden ratio, twice over, is 2.6), its narrow part walled off into chambers and its mouth left whole`, loaded: 'Sea about a place makes that likelier.', form: { coil: span(4.4, 5.4), coilGrow: Math.log(wider) / (2 * Math.PI), coilRise: 0, lobes: 0, twist: 0, open: span(0.1, 0.15) }, stretch: [0.28, 1.4, 0.3] as [number, number, number], thorns: 0.08, wall: { septa: 9 + Math.floor(more() * 8), cells: 150 + Math.floor(more() * 70), ports: 0, inner: 0, order: 0 } };
    })(),
    { weight: only('sails') * (0.3 + 1.1 * clamp((tempMonth + 5) / 35)), id: 'winged', is: { finned: 1 }, part: 'wall', says: 'winged: veined sails stand from a slim body, each a golden angle round from the last and none the mirror of another. Their cells are smaller toward the tip, as a dragonfly’s are', loaded: 'A warm month makes that likelier.', form: { lobes: 0, fold: 0, open: 0 }, stretch: [0.5, span(1.15, 1.35), 0.5], wall: { wings: 3 + Math.floor(more() * 3), span: span(1.3, 1.8), cells: 50 + Math.floor(more() * 30), inner: 0, order: 0 } },
    // and four more, each by a rule of its own
    (() => {
      const starts = more() < 0.4 ? 1 + Math.floor(more() * 2) : 0;
      return { weight: 0.3 + 1.1 * damp, id: 'bladed', is: { finned: 0.9 }, part: 'wall' as const, says: `bladed: a cage of thin fins standing on edge round it, ${starts === 2 ? 'two of them wound side by side the whole length' : starts ? 'one fin wound the whole length' : 'ring after ring, all leaning one way'}, closer together toward one end. Two wires wound opposite ways run over their tips and a keel under them, so each is held in three places`, loaded: 'Damp air makes that likelier.', form: { lobes: 0, fold: 0, open: 0, twist: 0, dimple: -span(0.25, 0.45), bend: span(0.08, 0.3) }, stretch: [0.5, span(1.3, 1.5), 0.5] as [number, number, number], wall: { plan: 'blades' as const, rows: 15 + Math.floor(more() * 8), helix: starts, rib: 0.022, web: 0.45, reach: span(0.13, 0.2), spikes: 0, ports: 0, inner: 0, order: 0 } };
    })(),
    (() => {
      // (each turn is about three times as wide as the last: it goes a little over once round)
      const wider = span(2.8, 3.3);
      return { weight: 0.3 + 1.3 * snowy, id: 'pleated', is: { shell: 0.8, finned: 0.3 }, part: 'whole' as const, says: `pleated, as a fan is: a fat tube wound a little over once round, each turn ${wider.toFixed(1)} times as wide as the last, its wall folded into ridges that are deepest on its outer side. Its inner side is open, with a lip that runs up over every fold and down into every valley`, loaded: 'Snow in its year makes that likelier.', form: { coil: span(3.4, 4), coilGrow: Math.log(wider) / (2 * Math.PI), coilRise: 0, lobes: 0, fold: 0, twist: 0, open: 0 }, stretch: [0.3, 1.4, 0.32] as [number, number, number], wall: { plan: 'pleats' as const, rows: 34 + Math.floor(more() * 12), cover: span(0.62, 0.74), rib: 0.022, web: 0.45, spikes: 0, ports: 0, inner: 0, order: 0 } };
    })(),
    (() => {
      const seeds = more() < 0.45 ? 89 : 144;
      return { weight: 0.3 + 1.2 * wetYear, id: 'pillbox', is: { flat: 0.9, lacy: 0.5 }, part: 'whole' as const, says: `a pillbox, as a diatom is: two lids and a belt between them. Each lid is a lace of ${seeds} cells laid a golden angle apart, as the seeds of a sunflower are, with thirteen ribs sweeping out from a ring at its middle and twenty-one spines round its shoulder. The second lid is the first turned a golden angle, so the two never line up`, loaded: 'A wet year makes that likelier.', form: { lobes: 0, fold: 0, open: 0, twist: 0, bend: 0, taper: 0, bump: 0.02, drum: span(0.4, 0.6) }, stretch: [1.08, span(0.32, 0.4), 1.08] as [number, number, number], wall: { valves: seeds, rib: span(0.018, 0.021), flat: 1.7, web: 0.6, grade: 0, reach: span(0.12, 0.2), spikes: 0, ports: 0, inner: 0, order: 0 } };
    })(),
    { weight: 0.3 + 0.8 * (1 - rugged), id: 'dollar', is: { flat: 1 }, part: 'whole', says: 'a low dome in five like parts, as a sand dollar is: a flower of five petals on its back, each two rows of pores; five slots clean through it between the petals, each with a lip and pillars inside; and a fringe of short spines under its edge. Its back is nearly whole and its sole an open net', loaded: 'Flat ground makes that likelier.', form: { lobes: 5, fold: span(0.03, 0.06), spiral: 0, open: 0, twist: 0, bend: 0, taper: 0, bump: 0.03, sole: span(0.66, 0.76) }, stretch: [1.2, span(0.33, 0.4), 1.2], wall: { petals: 5, cells: 310 + Math.floor(more() * 50), rib: span(0.019, 0.021), flat: 1.7, web: 0.6, grade: 0, reach: span(0.1, 0.16), spikes: 0, ports: 0, inner: 0, order: 0 } },
    // After Montse's four sheets and Mot's membrane studies (see the README): what a net may be made of, and what may
    // stand on it. These came after bodies were being kept. A body numbered below `NEWER` is thrown for among the builds
    // above only, as it always was; from that number on, these are thrown for with the rest. Any of them may be named
    // for any body, whatever its number. Their chances are a run of their own, so nothing above is built otherwise.
    { weight: only('veined') * newer * (0.3 + 1.2 * green), id: 'veined', is: { veined: 1 }, part: 'wall', says: 'veined, as a leaf is: its net is of two weights. A few heavy trunks, drawn smooth, part it into wide fields, and the ribs within each field are fine. It is swollen a little to one side, and its two sides are nearly images of one another but not quite', loaded: 'Green ground makes that likelier.', form: { mirror: lspan(0.6, 0.85), lop: lspan(0.12, 0.3) }, wall: { veined: lspan(0.8, 1), mixed: lspan(1.15, 1.45) } },
    { weight: only('pearls') * newer * (0.3 + 1.2 * wetYear), id: 'beaded', is: { pearled: 1, veined: 0.9 }, part: 'wall', says: `beaded: rows of beads stand along its ${!sign || sign.veined ? 'heavier ' : ''}ribs, each row small at its ends and large at its middle, the largest five times the smallest${!sign || sign.veil ? '. Some of its cells are closed with a pierced sheet, set back behind the ribs' : ''}`, loaded: 'A wet year makes that likelier.', form: { mirror: lspan(0.7, 0.9) }, wall: { ...also('veined', 'veined', lspan(0.85, 1)), pearls: lspan(0.75, 0.95), ...also('veil', 'veil', lspan(0.3, 0.5)), ...also('veil', 'pore', lspan(0.4, 0.6)) } },
    { weight: only('veil') * newer * (0.3 + 1.2 * snowy), id: 'veiled', is: { veiled: 1 }, part: 'wall', says: 'veiled: most of its cells are closed with fine work, a sheet pierced with pores that are small by the ribs and wide at its middle. Each is hung from the ribs round its cell and set back behind them, so the ribs stand over it as one layer over another', loaded: 'Snow in its year makes that likelier.', form: {}, wall: { veil: lspan(0.55, 0.75), pore: lspan(0.4, 0.7), ...also('veined', 'veined', lspan(0.35, 0.6)) } },
    { weight: only('sails') * newer * (0.3 + 1.2 * windYear), id: 'crested', is: { fanned: 1, pearled: 0.7 }, part: 'whole', says: 'crested: two fans stand from a slim body, one to each side, and neither is quite the image of the other. A few rays leave the root of each and fork as they go, as the rays of a fin do, with lace between them whose holes are graded from pinholes by the root to windows at its edge. Pearls stand where the lace ends, and threads hang below the body, curled at their ends', loaded: 'A windy year makes that likelier.', form: { lobes: 0, fold: 0, open: 0, mirror: lspan(0.8, 0.95) }, stretch: [0.5, lspan(0.95, 1.1), 0.6], wall: { crests: 2, crest: lspan(1.1, 1.4), fingers: 7 + Math.floor(late() * 4), veil: lspan(0.45, 0.65), pearls: lspan(0.6, 0.85), strings: 4 + Math.floor(late() * 4), cells: 40 + Math.floor(late() * 12), ports: 0, spikes: 0, inner: 0, order: 0 } },
    { weight: only('sails') * newer * (0.3 + 1.2 * damp), id: 'sheeted', is: { sheeted: 1, horned: 1 }, part: 'whole', says: 'hung with sheets: a slender body with wide windows, horns at its ends, and four frames standing from it as the bones of a hand do, an upper pair and a lower. From the ends of the fingers of each frame a thin sheet of its own tissue is held out: pleated as a fan is, pierced in rows, beaded along its free edge, and drawn out at each rib into a curled thread', loaded: 'Damp air makes that likelier.', form: { lobes: 0, fold: 0, open: 0, twist: 0, dimple: -lspan(0.2, 0.4), mirror: lspan(0.82, 0.95) }, stretch: [0.42, lspan(0.95, 1.1), 0.45], wall: { cells: 26 + Math.floor(late() * 10), rib: lspan(0.028, 0.032), flat: 1.2, web: 0.6, veined: lspan(0.6, 0.8), ports: Math.min(inner === 'chambers' ? 9 : 0, 2 + Math.floor(late() * 2)), spikes: 0, horns: late() < 0.7 ? 4 : 2, pearls: lspan(0.5, 0.7), crests: 4, crest: lspan(0.9, 1.15), fingers: 5 + Math.floor(late() * 2), mesh: 3, curl: 0, sheet: 1, pore: 1, inner: 0, order: 0 }, sheets: { size: lspan(1.15, 1.6), pores: lspan(0.3, 0.9), rows: 3 + Math.floor(late() * 7), slack: lspan(1.14, 1.28), dark: late() < 0.35 } },
  ];
  // --- the two kinds (a body numbered from `RETURNED` on). The five builds that came last are thrown for by no place
  // any more, and are not offered to a maker. What was kept of them is two kinds of body, each the kind of one place
  // and built after the one animal that place is known for (`Place.after`).
  //   a medusa      after the jellyfish of a lake of sea water. A slender body that holds wide clear sheets of its own
  //                 tissue out on frames, beaded in rows along their free edges, and trails tendrils in its water
  //   a butterfly   after those that winter in one fir forest. Fans of bone lace stand from it in pairs, as wings do,
  //                 their rays rolled at the ends; feelers stand from its head, and tails hang below it
  // Every body of such a place is of its kind, and no body of any other place has wings of either sort. Chance says
  // how many sheets or fans it has, how long, how open and how beaded: a run of its own. ---
  const kdraw = rng(hash(place.id) * 9241 + turn * 3187 + 41), kspan = (lo: number, hi: number) => lo + (hi - lo) * kdraw(), kint = (lo: number, n: number) => lo + Math.floor(kdraw() * n);
  const kin: Build | null = !back || !place.after || inner === 'none' || inner === 'ferro' ? null : place.after === 'medusa' ? (() => {
    const frames = kdraw() < 0.3 ? 3 : 4;
    return {
      id: 'sheeted', weight: 1, is: { sheeted: 1 }, part: 'whole' as const, loaded: '',
      says: `a medusa: a slender body with wide windows, and ${frames === 3 ? 'three' : 'four'} frames standing from it as the bones of a hand do. From the ends of the fingers of each frame a wide clear sheet of its own tissue is held out: pleated as a fan is, beaded in rows along its free edge, and drawn out at each rib into a curled thread`,
      form: { lobes: 0, fold: 0, open: 0, twist: 0, dimple: -kspan(0.15, 0.35), mirror: kspan(0.82, 0.95) },
      // (a mantle is drawn out and pressed already, by its own kind)
      stretch: (inner === 'mantle' ? [0.7, kspan(0.64, 0.72), 0.95] : [0.44, kspan(0.95, 1.1), 0.47]) as [number, number, number],
      wall: { cells: kint(26, 10), rib: kspan(0.026, 0.031), flat: 1.2, web: 0.6, veined: kspan(0.5, 0.75), ports: Math.min(inner === 'chambers' ? 9 : 0, kint(2, 2)), spikes: 0, pearls: kspan(0.45, 0.7), crests: frames, crest: kspan(0.85, 1.1), fingers: kint(5, 2), mesh: 3, curl: 0, sheet: 1, pore: 1, order: 0 },
      sheets: { size: kspan(1.7, 2.3), pores: kspan(0.04, 0.28), rows: kint(7, 6), slack: kspan(1.2, 1.3), dark: false },
    };
  })() : (() => {
    const fans = kdraw() < 0.65 ? 4 : 2;
    return {
      id: 'crested', weight: 1, is: { fanned: 1, pearled: 0.7, horned: 1 }, part: 'whole' as const, loaded: '',
      says: `a butterfly: ${fans === 4 ? 'four fans stand from a slim body, an upper pair and a lower' : 'two fans stand from a slim body, one to each side'}, as wings do, and no one is quite the image of its fellow. A few rays leave the root of each and fork as they go, with lace between them whose holes are graded from pinholes by the root to windows at its edge, and the end of every ray is rolled. Pearls stand where the lace ends. Two feelers stand from its head, bowed as the arms of a lyre are, and tails hang below it, curled at their ends`,
      form: { lobes: 0, fold: 0, open: 0, mirror: kspan(0.84, 0.96) },
      stretch: [0.5, kspan(0.95, 1.1), 0.6] as [number, number, number],
      wall: { crests: fans, crest: kspan(1.25, 1.6), fingers: kint(8, 4), curl: kspan(0.55, 0.95), veil: kspan(0.45, 0.65), pearls: kspan(0.6, 0.85), strings: kint(2, 3), horns: 2, horn: kspan(0.8, 1.1), cells: kint(40, 12), ports: 0, spikes: 0, inner: 0, order: 0 },
    };
  })();
  const builds = back ? every.filter((b) => !LATER.includes(b.id ?? '')) : every;
  // The build is thrown for by the place alone. Nothing a maker pushes moves the throw: a push is an amount, laid over
  // the body afterwards (see "by hand", below), so the body under a slider is the same body all the way along it.
  // A maker may name its shape, its wall, or both, outright: so a shell may be plated, or a star slatted, two kinds in
  // one skeleton. (A build that is one design, shape and wall together, is a shape, and keeps its own wall.)
  const push = hand?.push ?? {}, p = (k: keyof Push) => clamp(push[k] ?? 0);
  const named = hand?.pick ?? {}, byName = !!(named.shape || named.wall);
  const net: Build = { id: 'net', weight: 0, says: '', loaded: '', form: {} };
  const thrown: Build = (() => {
    if (!free) return builds[0];
    if (kin) return kin;
    let at = rand() * builds.reduce((sum, b) => sum + b.weight, 0);
    for (const b of builds) { at -= b.weight; if (at <= 0) return b; }
    return builds[0];
  })();
  let unfit = '';
  const build: Build = (() => {
    // (what was thrown is a shape in a net, or a wall on the plain shape of its kind)
    let shape = thrown.part === 'wall' ? builds[0] : thrown, wall = thrown.part === 'wall' ? thrown : net;
    if (named.shape) shape = named.shape === 'plain' ? builds[0] : builds.find((b) => b.part !== 'wall' && b.id === named.shape) ?? shape;
    if (named.wall) wall = named.wall === 'net' ? net : builds.find((b) => b.part === 'wall' && b.id === named.wall) ?? wall;
    // Not every wall can be laid on every shape and stay one piece that a printer can take. Plates on a tube wound more than
    // once round come loose where the tube is narrow; bands on a body that is wrung or swollen to one side stand out past
    // the room the skeleton is grown in. (Every other pairing was grown and looked over: see the README.)
    if (wall !== net && shape.part === 'whole') { if (named.wall && named.wall !== 'net') unfit = `${cap(shape.says.split(/[:,]/)[0])} is one design, shape and wall together: it keeps its own wall.`; wall = net; }
    else if (wall.id === 'plated' && (shape.form.coil ?? 0) > 3) { unfit = 'Plates come loose on a tube wound more than once round, where it is narrow. It was left a net.'; wall = net; }
    else if (wall.id === 'banded' && (!!shape.form.spiral || !!shape.form.lop || !!shape.form.bead)) { unfit = 'Bands come apart on a body that is wrung, swollen to one side or drawn into beads. It was left a net.'; wall = net; }
    if (wall === net) return shape;
    // (a wall with no shape to go on brings the shape it always had)
    if (shape === builds[0] || !shape.id) return wall;
    const wound = !!shape.form.coil;
    return {
      id: wall.id, weight: 1, loaded: '', cross: [shape.id, wall.id!] as [string, string],
      says: `${shape.says.split(':')[0]}, and ${wall.says.split(/[:,]/)[0]}: the shape of one kind of body with the wall of another`,
      // (the wall's own figures, laid over the shape's; a wound body keeps its chambers, and has no room for long spines)
      form: { ...Object.fromEntries(Object.entries(wall.form).filter(([k, v]) => v === 0 && (k === 'lobes' || k === 'fold' || k === 'open'))), ...shape.form }, stretch: shape.stretch, crease: wall.crease, thorns: shape.thorns,
      wall: { ...(shape.wall ?? {}), ...wall.wall, ...(wound && wall.wall?.reach ? { reach: Math.min(wall.wall.reach, 0.25) } : {}) },
    };
  })();
  const cells = Math.round(about(95 + 115 * wetYear, 0.42) * (inner === 'core' ? 0.72 : 1));
  // (one fold or arm more or less than the year gives, now and then)
  const yearLobes = inner === 'strands' ? 3 + Math.round(2 * season) : inner === 'chambers' ? 3 + Math.round(3 * season) : 0;
  const nudge = hand?.nudge ?? {}, n = (k: keyof NonNullable<Hand['nudge']>) => clamp(nudge[k] ?? 0, -1, 1);
  // (folds may be asked for more or fewer, where its build has not settled them: a fold at a time, their depth by degrees.
  // Nothing by hand draws a chance: whatever is asked, every other figure of the body falls as it fell)
  const folds = n('folds');
  const lobes = build.form.lobes ?? (yearLobes ? Math.max(2, yearLobes + (odds(0.4) ? (rand() < 0.5 ? -1 : 1) : 0) + Math.round(3 * folds)) : folds > 0 ? 2 + Math.round(3 * folds) : 0);
  const fold = build.form.fold ?? (inner === 'strands' ? about(0.5 + 0.12 * season, 0.14) * (1 + 0.6 * folds) : inner === 'chambers' ? about(0.2 + 0.2 * season, 0.3) * (1 + 0.6 * folds) : (0.2 + 0.2 * season) * Math.max(0, folds)) * (build.crease ?? 1);
  reasons.push({ span: 'Its year', measure: 'Warmest month less coldest', figure: `${(c.warmest - c.coldest).toFixed(1)} °C`, gives: lobes ? `${lobes} ${inner === 'strands' ? 'arms' : 'folds'} round the body, ${season > 0.5 ? 'deep, for a year that swings widely' : 'shallow, for a year that is much the same throughout'}, and ${cells} cells in its wall.` : `${cells} cells in its wall, on a surface ${season > 0.5 ? 'much' : 'a little'} marked by the turn of the year.` });

  // --- last thirty days: size, spines, hue ---
  // (the month's rain, taken as if it fell all year: 60 mm a year is none, 3,600 mm is all, each doubling counting the same)
  const share = rainMonth / Math.max(4, usual);
  const wetNow = clamp(Math.log(Math.max(1, rainMonth * 12) / 60) / Math.log(60));
  let scale = about(0.66 + 0.5 * (at('size') ?? wetNow), 0.07) * (1 + 0.32 * n('size'));
  const ports = inner === 'chambers' ? Math.max(1, Math.round(1 + 3 * wetNow) + (odds(0.35) ? (rand() < 0.5 ? -1 : 1) : 0)) : 0;
  const dry = 1 - wetNow;
  // (given a reading, its ribs run from finer than any month makes them to heavier: the rule's own span lies in the middle of that)
  const thickAt = at('thickness'), spiny = at('spines') ?? dry;
  const rib = about(thickAt === null ? 0.019 + 0.011 * dry : 0.0135 + 0.022 * thickAt, 0.14);
  const spikes = clamp(((inner === 'core' ? 0.12 : 0.03) + 0.26 * Math.pow(spiny, 1.5) + 0.08 * snowy) * (free ? within(0.3, 1.5) : 1), 0, 0.4);
  const reach = about(0.3 + 0.17 * spiny, 0.3);
  const own_ = (id: AttrId) => at(id) === null, elsewhere = (what: string) => ` (${what} given another reading by hand: see Layers.)`;
  reasons.push({
    span: recent, measure: live ? 'Rain' : 'Rain in a usual month', figure: `${n0(rainMonth)} mm`,
    gives: `${live ? `${share < 0.5 ? 'A lean month' : share > 1.5 ? 'A lush month' : 'A usual month'}, ${share.toFixed(1)} of what a month here brings. ` : ''}${own_('size') ? `The body stands ${scale.toFixed(2)} of the full size${ports ? ` with ${ports} port${ports > 1 ? 's' : ''}` : ''}.` : ports ? `It has ${ports} port${ports > 1 ? 's' : ''}.` : ''} ${own_('thickness') && own_('spines') ? (dry > 0.5 ? `Its ribs are thick, and ${(spikes * 100).toFixed(0)}% of its junctions are drawn out into spines.` : `Its ribs are fine, and only ${(spikes * 100).toFixed(0)}% of its junctions carry spines.`) : own_('thickness') ? `Its ribs are ${dry > 0.5 ? 'thick' : 'fine'}.` : own_('spines') ? `${(spikes * 100).toFixed(0)}% of its junctions are drawn out into spines.` : ''}${own_('size') && own_('thickness') && own_('spines') ? '' : elsewhere(`${[own_('size') ? '' : 'its size', own_('thickness') ? '' : 'the thickness of its ribs', own_('spines') ? '' : 'its spines'].filter(Boolean).join(', ').replace(/^./, (x) => x.toUpperCase())} ${[own_('size'), own_('thickness'), own_('spines')].filter((x) => !x).length > 1 ? 'were' : 'was'}`)}`.replace(/\s+/g, ' ').trim(),
  });
  const warm = clamp((tempMonth + 5) / 35);
  const turned = Math.round(shift(22));
  const byHue = typeof hand?.hue === 'number';
  // Cold is blue for every body. From there a body made before the method warms one way round the wheel, through violet
  // and rose to amber. One made by it warms by the side the water in its air puts it on: a place of damp air through
  // the colours of the sea and the leaf (teal, green, gold), a place of dry air through the colours of dusk (blue-violet,
  // violet, magenta) and no further: it stops short of rose, coral and amber, which are the colours of flesh, and
  // which a soft body has only in what is small on it or very pale (see `pastel`). The line between the two sides is
  // the same as for how deep its colours are: 56% humid, over its year. A place near it makes bodies of both.
  // Not every body made by the method wears them: they are one way a body may be coloured, and its kind and its place
  // say how likely. A mantle is a jelly, and a jelly's colours are the soft ones; a body from where the sea is all about
  // is likelier to be coloured as the things of a reef are; strands and chambers are as often the deep colours of
  // living flesh, rose and coral and amber among them, as soft ones; and a body from the cold, half and half, as the
  // things of cold water are either pale and clear or red. The rest wear the deep colours the first bodies had.
  // (A maker may give any body either: `Hand.palette`. Nothing of its skeleton turns on which.)
  const softOdds = clamp((inner === 'mantle' ? 0.65 : inner === 'core' ? 0.45 : inner === 'chambers' ? 0.35 : 0.25) + 0.3 * sea, 0.15, 0.85);
  const ownSoft = ruled && pd.palette < softOdds;
  // A body numbered from `RETURNED` on wears one of several palettes (see `PALETTES` in colour.ts). Which one is thrown
  // for by the weights its place gives (`paletteOdds`): so most bodies of a forest are in the colours of earth and
  // flesh, most of a cold place in those of cold water, most of a tropical shore in those of a reef, and the colours
  // the first bodies had are thrown for everywhere. A maker may name one for any body.
  // (a ferrofluid is black whatever is asked, and a body with no life has nothing to colour: both keep the first colours)
  const coloured = inner !== 'ferro' && inner !== 'none';
  const odds_ = back && coloured ? paletteOdds(place, inner) : [];
  const ownPal: PaletteId = (() => { let at = rd.palette; for (const o of odds_) { at -= o.share; if (at <= 0) return o.id; } return odds_[0]?.id ?? 'first'; })();
  const named_ = hand?.palette, handPal: PaletteId | null = !named_ || !coloured ? null : named_ === 'soft' ? 'pastel' : named_ === 'deep' ? 'first' : PALETTE_IDS.includes(named_) ? named_ : null;
  const pal: Palette | null = back ? PALETTES[handPal ?? ownPal] : null;
  const softly = pal ? pal.soft : hand?.palette === 'soft' || (ownSoft && hand?.palette !== 'deep');
  const dampYear = clamp((c.humidity - 20) / 72);
  const sideOf = (method: boolean) => method && dampYear + 0.14 * ((back ? rd.side : pd.side) - 0.5) > 0.5;
  const wetSide = sideOf(softly), nearSides = softly && Math.abs(dampYear - 0.5) < 0.07;
  const wheelOf = (method: boolean, wet: boolean) => (t: number) => (!method ? 250 + 165 * t : wet ? 250 - 165 * t : 250 + 85 * t);
  // (a reef's body is in two opposed colours, a cool one and a warm: chance says which of the two is its own)
  const wheelIn = (q: Palette) => (t: number) => q.wheel(t, sideOf(true)) + (q.id === 'reef' && rd.flip < 0.4 ? 180 : 0);
  const wheel = pal ? wheelIn(pal) : wheelOf(softly, wetSide);
  // (Chance turns a body's colour a little, its own way. It never turns a soft body's into the colours of flesh: the
  // nearer its month has put it to them, at either end of its wheel, the less room it has to turn that way.)
  const turnOf = (method: boolean, base: number) => (!method ? turned : turned * Math.min(1, Math.max(0, turned < 0 ? base - GOLD : ORCHID - base) / 22));
  const hueOf = (method: boolean, wet: boolean) => { const base = wheelOf(method, wet)(at('hue') ?? warm); return (base + turnOf(method, base) + 360) % 360; };
  /** the hue a body numbered from `RETURNED` on has in a palette (only a pastel is kept out of the colours of flesh) */
  const hueIn = (q: Palette) => { const base = wheelIn(q)(at('hue') ?? warm); return (((base + turnOf(q.id === 'pastel', ((base % 360) + 360) % 360)) % 360) + 360) % 360; };
  const turnedBy = Math.round(pal ? turnOf(pal.id === 'pastel', ((wheel(at('hue') ?? warm) % 360) + 360) % 360) : turnOf(softly, wheel(at('hue') ?? warm)));
  const hue = byHue ? ((hand!.hue! % 360) + 360) % 360 : pal ? hueIn(pal) : hueOf(softly, wetSide);
  // (its bone takes its tint by the hue its number alone gives: a maker's choice of soft or deep recolours no skeleton)
  const boneBy = pal ? (byHue || !handPal ? hue : hueIn(PALETTES[ownPal])) : byHue || softly === ownSoft ? hue : hueOf(ownSoft, sideOf(ownSoft));
  reasons.push({
    span: recent, measure: 'Mean temperature', figure: `${tempMonth.toFixed(1)} °C`,
    gives: byHue ? `Its month would have made it ${hueName((wheel(warm) + 360) % 360)}. Its hue was set by hand (see below).` : !own_('hue') ? `Its month would have made it ${hueName((wheel(warm) + 360) % 360)}. It is ${hueName(hue)}.${elsewhere('Its hue was')}` : `Its hue: ${hueName(hue)}, ${Math.round(hue)}° round the wheel${pal ? `, where the warmth of its month puts it in its palette (${pal.name}).` : !softly ? ' that runs from blue in the cold through violet and rose to amber in the heat.' : `. Cold is blue for every body. From there a place of damp air warms through the colours of the sea and the leaf, teal and green to gold; a place of dry air through the colours of dusk, violet to magenta, and stops there short of red. ${wetSide ? 'Its air is damp' : 'Its air is dry'} (${c.humidity.toFixed(0)}% humid over its year)${nearSides ? ', though only just: bodies from here fall on either side, and this one fell on this' : ''}.`}${turnedBy ? ` (${Math.abs(turnedBy)}° of that is this body's own, by chance.)` : ''}${live && Math.abs(tempMonth - c.temperature) > 4 ? ` The year's mean is ${c.temperature.toFixed(1)} °C: in another season it is another colour.` : ''}`,
  });

  if (byHue) reasons.push({ span: 'By hand', measure: 'Its hue', figure: `${Math.round(hue)}°`, gives: `${hueName(hue)[0].toUpperCase()}${hueName(hue).slice(1)}, by hand. Its other colours are found from this one, as they always are.` });

  // --- last two days: lean and colour strength ---
  const leanAt = at('lean') ?? windy;
  const twist = 0.1 + 0.85 * leanAt + shift(0.3), bend = 0.22 * leanAt;
  reasons.push({ span: days, measure: 'Mean wind', figure: `${wind.toFixed(1)} km/h`, gives: !own_('lean') ? `${windy > 0.5 ? 'Windy days' : windy > 0.2 ? 'A light wind' : 'Still days'}.${elsewhere('How far it is turned and leans was')}` : windy > 0.5 ? 'Windy days. The whole body is turned along its length and leans, as a tree does on a headland.' : windy > 0.2 ? 'A light wind. The body is turned a little along its length.' : 'Still days. The body stands nearly straight.' });
  // (by hand it is carried past what any place gives, or the hand would have nothing to move in a place already at one end:
  // washed nearly to grey one way, deeper than the dampest place's the other)
  const strength0 = clamp(0.3 + 0.7 * (at('depth') ?? damp) + shift(0.08), 0.2, 1);
  const strength = n('depth') < 0 ? strength0 + n('depth') * (strength0 + 0.25) : strength0 + 0.45 * n('depth');
  // A body in the soft colours (see `softly`, and `pastel`) has light ones, as things that live in water have, which
  // sit on white bone and never read as meat. (A ferrofluid is black, and stays so.) How far apart its colours
  // stand is by how much life is about its place, which is the greenness of its ground over the year, or the sea where
  // it is mostly sea: one colour and its neighbours on bare ground, colours from across the wheel in a rainforest or on
  // a reef, where the things that live there are of every colour.
  const gentle = softly && inner !== 'ferro' && inner !== 'none';
  const alive = Math.max(L?.green ?? 0, 0.75 * sea);
  const apart = gentle ? clamp((alive - 0.2) / 0.5 + 0.6 * ((back ? rd.two : pd.two) - 0.5)) : 0;
  const s = pal ? (coloured ? pal.scheme(hue, strength, apart) : scheme(hue, strength)) : gentle ? pastel(hue, strength, apart) : scheme(hue, strength);
  reasons.push({ span: days, measure: 'Mean humidity', figure: `${humid.toFixed(0)}%`, gives: !own_('depth') ? `${damp > 0.6 ? 'Damp air' : damp > 0.3 ? 'Middling air' : 'Dry air'}.${elsewhere('The depth of its colours was')}` : damp > 0.6 ? 'Damp air. Its colours are saturated.' : damp > 0.3 ? 'Middling air. Its colours are neither dusty nor full.' : 'Dry air. Its colours are dusty.' });

  if (pal && coloured) {
    const list = odds_.map((o) => `${o.name.toLowerCase()} ${(o.share * 100).toFixed(0)}%`).join(', '), mine = odds_.find((o) => o.id === ownPal);
    if (handPal) reasons.push({ span: 'By hand', measure: 'Its palette', figure: pal.name, gives: `${pal.says} Named by hand. Its place would have given it ${PALETTES[ownPal].name.toLowerCase()} (of the bodies made here: ${list}).` });
    else reasons.push({ span: 'By chance', measure: 'Its palette', figure: pal.name, gives: `${pal.says} A body wears one of several sets of colours, and its place says how likely each is. Of the bodies made here: ${list}. ${mine && mine.id !== 'first' ? `${mine.why} ` : ''}This one fell to ${pal.name.toLowerCase()}.` });
  }
  if (!pal && hand?.palette && inner !== 'ferro' && inner !== 'none') reasons.push({ span: 'By hand', measure: 'Its colours', figure: hand.palette, gives: hand.palette === 'soft' ? 'Soft, by hand: the light colours of a thing that lives in water, on the side of the wheel the air of its place puts it.' : 'Deep, by hand: the saturated colours the first bodies had.' });
  if (gentle && (!pal || pal.id === 'pastel')) {
    // (the other colour it wears: a mantle's is the band toward its lip, any other body's its second colour)
    const other = hueName(inner === 'mantle' ? toLch(parseInt(s.tints[3].slice(1), 16))[2] : hue + 38 + 130 * apart), own = hueName(hue);
    reasons.push({ span: 'Its ground', measure: 'Greenness of its ground, and the sea about it', figure: `${(L?.green ?? 0).toFixed(2)}, ${(sea * 100).toFixed(0)}%`, gives: `The more life about a place, the more unlike the colours its bodies wear. ${apart > 0.66 ? `${sea > 0.3 && 0.75 * sea > (L?.green ?? 0) ? 'The sea is about this one' : 'Its ground is green the year round'}: its colours stand across the wheel from one another, ${own} and ${other}.` : apart > 0.25 ? `Its ground is green for part of the year: its colours stand well apart on the wheel, ${own} and ${other}.` : `Its ground is bare: its colours are close neighbours${other !== own ? `, ${own} and ${other}` : `, all of them ${own}`}.`} They are kept light, as the colours of things that live in water are, so that they sit on white bone. Rose, coral and amber are the colours of flesh: it has them only in what is small on it or very pale, and its darker colours are taken the other way round the wheel.` });
  }

  // --- the time of its year, and how wet its week has been: what grows on it follows both ---
  // A place outside the tropics with a year that swings has seasons, by the day it was read on and the side of the
  // equator it stands on. What grows on a body there is not always on it: leaves come and turn and fall, moss stands
  // up in a wet week and draws back in a dry one, fungi fruit after rain and most of all in autumn.
  const day = w?.day ?? null;
  const seasons = day !== null && Math.abs(place.lat) > 23.5 && c.warmest - c.coldest > 7;
  // (days since the turn of the year in the north, or since the middle of it in the south: so day 0 is deep winter in either)
  const since = day === null ? 0 : (((day + 10 + (place.lat < 0 ? 182.5 : 0)) % 365) + 365) % 365;
  const time: 'winter' | 'spring' | 'summer' | 'autumn' | null = !seasons ? null : since < 69 || since >= 344 ? 'winter' : since < 161 ? 'spring' : since < 253 ? 'summer' : 'autumn';
  // (how much of its growth turns with the season: all of it where the satellite sees the land go from green to bare, less where it stays green)
  const turns = !seasons ? 0 : clamp(0.35 + (L ? (L.greenest - L.leanest - 0.08) / 0.3 : 0.3));
  // (how far into leaf it is: bare in deep winter, full from late spring to early autumn)
  const inLeaf = !seasons ? 1 : 1 - turns * (1 - clamp(Math.min((since - 60) / 70, (330 - since) / 55)));
  const fog = w ? clamp(Math.max((6 - w.visibility) / 5.5, (w.lowCloud / 100) * clamp((w.humidity - 85) / 15) * 0.6)) : 0;
  if (time) reasons.push({ span: recent, measure: 'The time of its year', figure: time, gives: time === 'autumn' ? 'Autumn here. What grows on it has turned amber and rust, and is thinning; fungi fruit most now.' : time === 'winter' ? 'Winter here. What grows on it is dull and sparse, and much of it has fallen.' : time === 'spring' ? 'Spring here. What grows on it is new: light, yellow-green, and not yet all there.' : 'Summer here. What grows on it is full and deep green.', growth: true });

  // --- its ground: how it is built ---
  // what grows on it is as green as the land was when the satellite last passed: olive when lean, full green when lush.
  // Then its season turns that: toward amber in autumn, dull in winter, light and new in spring
  const tone = (l: number, ch: number, h: number): [number, number, number] =>
    time === 'autumn' ? [l + 0.06 * turns, ch + 0.07 * turns, h + (58 - h) * 0.9 * turns]
    : time === 'winter' ? [l - 0.05 * turns, ch * (1 - 0.5 * turns), h + (86 - h) * 0.6 * turns]
    : time === 'spring' ? [l + 0.09 * turns, ch + 0.035 * turns, h + (124 - h) * 0.5 * turns]
    : [l, ch, h];
  const leaf = css(lch(...tone(0.62, 0.04 + 0.11 * green, 112 + 38 * green))), leafDeep = css(lch(...tone(0.45, 0.04 + 0.1 * green, 118 + 38 * green)));
  if (L) {
    if (canopy > 0.3) reasons.push({ span: 'Its ground', measure: 'Under trees', figure: `${L.tree}%`, gives: `${canopy > 0.7 ? 'Forest' : 'Broken woodland'}. The body stands tall on roots: its spines gather at its base, and its cells are finer toward its top.`, growth: 'Vines leave through its pores, and moss hangs in threads from the undersides of its ribs when the week has been wet enough to hold it.' });
    if (rugged > 0.35) reasons.push({ span: 'Its ground', measure: 'Rise and fall within 13 km', figure: `${n0(L.relief)} m`, gives: `${rugged > 0.7 ? 'High mountain' : 'Hill country'}. Its surface is thrown up unevenly${canopy > rugged ? '' : ', and its spines gather at its top, as peaks'}.` });
    if (sea > 0.15) reasons.push({ span: 'Its ground', measure: 'Sea about it', figure: `${(sea * 100).toFixed(0)}%`, gives: 'More water than land. It is opened at one end, with finer cells and lighter ribs, as coral is.', growth: 'Polyps stand on its ribs.' });
    if (bare > 0.3) reasons.push({ span: 'Its ground', measure: 'Bare ground', figure: `${L.bare}%`, gives: 'Little grows here. Its ribs are planed broad and flat, and its cells are fewer and larger.' });
    if (L.greenAt) reasons.push({ span: 'Its ground', measure: `Greenness, ${new Date(L.greenAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`, figure: L.greenNow.toFixed(2), gives: `${canopy > 0.3 ? 'The colour of its vines and threads' : 'The colour of what grows on it'}: ${green > 0.7 ? 'full green' : green > 0.4 ? 'a quiet green' : 'a dry olive'}. Through the year it ran from ${L.leanest.toFixed(2)} to ${L.greenest.toFixed(2)}.`, growth: true });
  }

  // --- what its skeleton is made of: its ground first, then its year; the first that holds decides ---
  const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
  type Made = { bone: FinishName; span: Span; measure: string; figure: string; gives: string };
  const could: Made[] = [];
  const shore = { span: 'Its ground' as Span, measure: 'Sea about it, and the mean of its year', figure: `${pct(sea)}, ${c.temperature.toFixed(1)} °C` };
  if (sea > 0.5) could.push(c.temperature > 18
    ? { bone: 'blown', ...shore, gives: 'Warm sea on every side. Its skeleton is blown glass: clear where it faces you, with fine dark canes running up it.' }
    : { bone: 'glass', ...shore, gives: 'Cold sea on every side. Its skeleton is glass: clear where it faces you, solid where it turns away.' });
  // (two finishes that no place has by rule, and some bodies have by chance)
  if (sea > 0.5 && free) could.push({ bone: 'web', ...shore, gives: 'Sea on every side. Its skeleton is nearly clear, with a white web through it, as a glass sponge’s is.' });
  if (sea > 0.15) could.push(c.temperature > 18
    ? { bone: 'foam', ...shore, gives: 'A warm shore. Its skeleton is glossy and takes the colour of sea foam.' }
    : { bone: 'lace', ...shore, gives: 'A cold shore. Its skeleton is half clear, with white veins through it, as sea ice has.' });
  if (c.rain < 300 && bare > 0.3) could.push({ bone: 'coiled', span: 'Its year', measure: 'Rain in the year, on bare ground', figure: `${n0(c.rain)} mm, ${L!.bare}% bare`, gives: 'Dry bare ground. Its skeleton is unglazed clay, built up in coils.' });
  if (c.snow > 60) could.push({ bone: 'porcelain', span: 'Its year', measure: 'Snow in the year', figure: `${n0(c.snow)} cm`, gives: 'Deep snow. Its skeleton is fired white and glossy, as porcelain is.' });
  if (c.coldest < -10) could.push({ bone: 'pearl', span: 'Its year', measure: 'Coldest month', figure: `${c.coldest.toFixed(1)} °C`, gives: 'Hard frost. Its skeleton is pearl, and shows other colours as it turns.' });
  if (canopy > 0.7 && c.temperature > 18) could.push({ bone: 'chitin', span: 'Its ground', measure: 'Under trees, and the mean of its year', figure: `${L!.tree}%, ${c.temperature.toFixed(1)} °C`, gives: 'Hot closed forest. Its skeleton is horn with a sheen on it, as a beetle’s case is.' });
  if (c.rain > 2500) could.push({ bone: 'glazed', span: 'Its year', measure: 'Rain in the year', figure: `${n0(c.rain)} mm`, gives: 'Rain most days. Its skeleton is glazed, and looks wet when it is dry.' });
  if (c.wetDays >= 120 && c.warmest < 26) could.push({ bone: 'gilled', span: 'Its year', measure: 'Wet days, and the warmest month', figure: `${c.wetDays} days, ${c.warmest.toFixed(1)} °C`, gives: 'Wet often and never hot. Its skeleton is matte and plain above, and the underside of each rib stands in blades, as under a mushroom’s cap.' });
  if (c.warmest > 30) could.push({ bone: 'reef', span: 'Its year', measure: 'Warmest month', figure: `${c.warmest.toFixed(1)} °C`, gives: 'Hot summers. Its skeleton is matte and pitted, as old coral is.' });
  if (free && c.wetDays >= 50 && c.wetDays < 120 && bare <= 0.3) could.push({ bone: 'dotted', span: 'Its year', measure: 'Wet days', figure: `${c.wetDays} days`, gives: 'Rain in spells, with dry days between. Its skeleton is glazed pale and speckled, as dry stone is by the first drops.' });
  // Four that are wet, as a living thing is before it is cleaned for a drawer. They are drawn for apart from everything
  // else (see below): the plain body of a place keeps the finish it had, and nothing else about any body turns on them.
  const wet: Made[] = [];
  if (c.wetDays >= 150 && canopy > 0.35) wet.push({ bone: 'slime', span: 'Its year', measure: 'Wet days, under trees', figure: `${c.wetDays} days, ${L!.tree}%`, gives: 'Wet more days than not, under trees. Its skeleton is slimed: half clear and wet, with beads of slime standing on it.' });
  if (c.coldest > 0 && c.warmest < 24) wet.push({ bone: 'gristle', span: 'Its year', measure: 'Coldest and warmest months', figure: `${c.coldest.toFixed(1)} °C, ${c.warmest.toFixed(1)} °C`, gives: 'Never frozen and never hot. Its skeleton does not harden past cartilage: milky, half clear, and flushed where it is oldest.' });
  if (c.coldest <= 0 && c.snow > 5 && c.snow <= 60) wet.push({ bone: 'opal', span: 'Its year', measure: 'Coldest month, and snow in the year', figure: `${c.coldest.toFixed(1)} °C, ${n0(c.snow)} cm`, gives: 'Frost, and a little snow. Its skeleton is opal: milk-white, half clear, with colour in it as it turns.' });
  if (sea > 0.15 && c.wetDays >= 100) wet.push({ bone: 'roe', span: 'Its ground', measure: 'Sea about it, and wet days in the year', figure: `${pct(sea)}, ${c.wetDays} days`, gives: 'A wet shore. Its skeleton is clear as spawn is, with warm specks inside it.' });
  // (the first that holds is the plain body's; where more than one holds, some bodies of the place wear another)
  let made = oneOf(could);
  if (made && made !== could[0]) made.gives += ' More than one finish holds for its place: this body, by chance, wears this one.';
  if (free && wet.length > 0) {
    const draw = rng(hash(place.id) * 6151 + turn * 7727 + 13);
    if (draw() < 0.4) {
      made = wet[Math.floor(draw() * wet.length)];
      if (could.length > 0) made.gives += ' More than one finish holds for its place: this body, by chance, wears this one.';
    }
  }
  if (hand?.bone && hand.bone in FINISHES && hand.bone !== made?.bone) made = { bone: hand.bone, span: 'By hand', measure: 'What its skeleton is made of', figure: FINISHES[hand.bone].label, gives: made ? `Its place would have made it ${FINISHES[made.bone].label.toLowerCase()}. It was given this instead.` : 'Its place gives it plain bone. It was given this instead.' };
  if (made) reasons.push({ span: made.span, measure: made.measure, figure: made.figure, gives: made.gives });
  // of the colours that finish may take, it takes the one that sits best beside its own life: nearest the pale colour across the wheel from it
  // (one made by the method takes none of the colours of flesh, where its finish has another: a half-clear skeleton
  // flushed pink or peach reads as skin)
  const boneTint = (() => {
    const all = made && (FINISHES[made.bone] as { tint?: string[] }).tint;
    if (!all) return undefined;
    const at = (t: string) => toLch(parseInt(t.slice(1), 16)), fleshy = (t: string) => { const [, ch, h] = at(t); return ch > 0.03 && (h >= 345 || h < 76); };
    const clear = ruled ? all.filter((t) => !fleshy(t)) : all, own = clear.length > 0 ? clear : all;
    const want = (boneBy + 150) % 360, away = (t: string) => { const d = Math.abs(at(t)[2] - want) % 360; return Math.min(d, 360 - d); };
    return own.reduce((best, t) => (away(t) < away(best) ? t : best));
  })();

  // --- its year again: where the cells crowd, and an open end under a sun that does not set ---
  const grade = clamp((swing - 0.25) * 0.9 + 0.35 * canopy, -0.3, 0.7) * (inner === 'mantle' ? -1 : 1);
  const open = inner === 'mantle' ? 0.2 : inner === 'core' ? 0 : 0.2 * sea;
  reasons.push({ span: 'Its year', measure: 'Shortest and longest day', figure: `${c.shortestDay.toFixed(1)} h, ${c.longestDay.toFixed(1)} h`, gives: swing > 0.6 ? 'From no day at all to no night. The cells crowd hard toward one end of the body.' : swing > 0.2 ? 'The days swing through the year, and the cells crowd toward one end of the body.' : 'Days of nearly one length all year. The cells are spread evenly.' });

  const tall = 1 + 0.3 * canopy;
  // (given a reading, it stands from three tenths shorter than the middle of its kind to three tenths taller, and as much narrower or broader)
  const tallAt = at('height'), wideAt = at('width'), up = tallAt === null ? null : 2 * tallAt - 1, wide = wideAt === null ? 1 : 1 + 0.3 * (2 * wideAt - 1);
  const own = {
    chambers: { stretch: [1, (up === null ? 0.86 + 0.2 * windy : 0.96 + 0.3 * up) * tall, 1] as [number, number, number], taper: -0.12 * canopy },
    strands: { stretch: [1, up === null ? 0.5 + 0.12 * windy : 0.56 + 0.15 * up, 1] as [number, number, number], taper: 0 },
    mantle: { stretch: [0.64, up === null ? 1.5 : 1.5 * (1 + 0.3 * up), 0.48] as [number, number, number], taper: -0.3 },
    core: { stretch: [1, (up === null ? 0.94 + 0.2 * windy : 1.04 + 0.3 * up) * tall, 1] as [number, number, number], taper: 0.1 * windy },
    ferro: { stretch: [1, up === null ? 0.92 : 0.92 * (1 + 0.3 * up), 1] as [number, number, number], taper: 0 },
    none: { stretch: [1, 1, 1] as [number, number, number], taper: 0 },
  }[inner];
  // its build draws it out or presses it flat, and then no two are the same length and breadth
  const stretch = own.stretch.map((x, k) => about((k === 1 || wide === 1 ? x : x * wide) * (build.stretch?.[k] ?? 1), 0.13)) as [number, number, number];
  // (however it is drawn out, it is never longer than the room has place for, nor so long that its ribs are lost)
  { const most = Math.max(...stretch); if (most > 1.5) for (let k = 0; k < 3; k++) stretch[k] *= 1.5 / most; }
  const order = odds(0.3) ? within(0.55, 1) : 0, mixed = free ? within(0.2, 1.4) : undefined;
  const recipe: Recipe = {
    seed: hash(place.id) + turn * 101,
    cells: Math.round(cells * (1 + 0.3 * sea) * (1 - 0.22 * bare)), grade: clamp(grade + shift(0.2), -0.5, 0.75), rib: rib * (1 - 0.2 * sea), flat: about(1.8 + 0.3 * damp + 0.6 * bare, 0.25), web: about(0.6 + 0.15 * damp + 0.2 * canopy, 0.3),
    inner: inner === 'core' ? 0.66 : inner === 'mantle' ? 0.82 : 0,
    // a forest's body has roots to stand on whatever the weather; a mountain's has peaks
    ports, spikes: Math.max(spikes, 0.11 * canopy, 0.09 * rugged), reach: Math.min(build.thorns ?? 9, reach + 0.16 * canopy + 0.1 * rugged),
    crown: clamp(rugged - 1.1 * canopy + shift(0.3), -1, 1),
    ...(order ? { order } : {}), ...(mixed !== undefined ? { mixed } : {}),
    form: { stretch, taper: own.taper + shift(0.08), lobes, fold, bump: about(0.06 + 0.05 * season + 0.07 * rugged, 0.5), twist: inner === 'core' ? twist * 0.4 : twist, bend: bend + (free ? 0.1 * rand() : 0), open, ...build.form, ...(build.form.twist ? { twist: twist + build.form.twist } : {}), ...(build.form.open ? { open: Math.max(open, build.form.open) } : {}), ...(build.form.taper !== undefined ? { taper: own.taper + build.form.taper } : {}),
      // (a wound body is turned and narrowed by its winding alone)
      ...(build.form.coil ? { twist: build.form.twist ?? 0, taper: 0, bend: 0, bump: about(0.05, 0.4) } : {}) },
    ...(build.wall ?? {}),
    res: 256,
  };
  // --- its lean: what every body made from `LEANT` on carries of the later builds, whatever its own build is ---
  // The builds that came last (veined, beaded, veiled, crested, hung with sheets) are five among thirty. From `LEANT`
  // on they are thrown twice as often, and a body of any other build takes something of theirs as well. A net may be
  // parted into trunks and fine work, beaded, or veiled. Any wall that has junctions to stand them on may carry frames
  // that hold out sheets of its own tissue, or fans of lace; horns; and threads. One that can stand none may still let
  // sheets out through its wall. A body that carries frames or fans is drawn slimmer and its net made wider-celled, so
  // that they are the larger part of it, as they are in the studies these were made after. Its chances are a run of
  // their own, all drawn whether or not they are used: so nothing above is built otherwise, and a wall named by hand
  // changes only what that wall can carry. What a maker pushes is laid over this as over any build.
  // (what each mark says of itself: the reading that gave it. Said by a body that has the mark over whatever build it is,
  // and by one whose build is the mark)
  type Mark = Omit<Reason, 'gives'> & { gives: string };
  const marks: Record<'veined' | 'pearls' | 'veil', Mark> = {
    veined: { span: 'Its ground', measure: 'Under trees', figure: `${L?.tree ?? 0}%`, gives: 'Closed forest. Its net is of two weights, as a leaf is: a few heavy trunks, with fine ribs between them. Only a body from under trees has this.' },
    pearls: { span: 'Its year', measure: 'Wet days', figure: `${c.wetDays} days`, gives: 'Rain most days of its year. Drops stand on its ribs and never dry: rows of pearls, small at the ends of a row and large at its middle. Only a body from a place this wet has them.' },
    veil: { span: 'Its year', measure: 'Snow in the year', figure: `${n0(c.snow)} cm`, gives: 'Deep snow. Some of its cells are closed over with a pierced veil, set back behind the ribs, as snow lies in a net. Only a body from snow country has them.' },
  };
  // (a windswept shore: what gave it whatever it holds out into the wind)
  // (`counted`: how many it has, and how long, is by the wind of its year, as it is for what is stood on a net; a whole
  // design has its own figures. `soft`: what it holds out is its own tissue, which this hour's wind moves; bone is not moved)
  const blown = (held: string, by: { counted?: boolean; soft?: boolean } = { counted: true, soft: true }): Mark => ({ span: 'Its year', measure: 'Mean wind of the year and its coldest month, with sea about it', figure: `${c.wind.toFixed(1)} km/h, ${c.coldest.toFixed(1)} °C, ${(sea * 100).toFixed(0)}%`, gives: `A windswept shore in the tropics: wind enough to fill a sail, and warm open water to sail on, as a by-the-wind sailor has. ${cap(held)}.${by.counted ? ' The windier its year, the more of them and the longer.' : ''}${by.soft ? ' This hour’s wind moves the sheets.' : ' They are bone, and stand as they grew: the wind of its year is in them, and not this hour’s.'} Only a body from such a shore holds sails out as its kind does.` });
  // (made winged away from such a shore: what gave it that)
  const born = (held: string): Mark => ({ span: days, measure: live ? 'Mean wind, as it was made' : 'Mean wind of its year', figure: `${wind.toFixed(1)} km/h`, gives: `Of the bodies a place makes with chambers, a mantle or a core, one in ten is made winged, as an aphid colony, most of whose young are wingless, bears some with wings; and three in ten in a spell of wind a sail could use (${SAIL} km/h over two days), for wings are for leaving on the wind. This is one of them${wind >= SAIL ? ', made in such a spell' : wind > SAIL - 4 ? ', made in wind near that' : ''}: ${held}. It has two, the fewest a body holds out, and they are shorter than the sails of a windswept shore's body. This hour's wind moves them.` });
  type Hung = NonNullable<Build['sheets']> & { count: number };
  let leant: { sheets: Hung | null; framed: boolean; stood: boolean; horned: boolean } | null = null;
  if (turn >= LEANT && !back && !LATER.includes(build.id ?? '')) {
    const ldraw = rng(hash(place.id) * 4517 + turn * 6841 + 53), lot = (lo: number, hi: number) => lo + (hi - lo) * ldraw(), chance = (p: number) => ldraw() < p;
    const d = {
      veined: chance(0.7), veinedBy: lot(0.5, 0.95), pearls: chance(0.5), pearlsBy: lot(0.4, 0.85), veil: chance(0.4), veilBy: lot(0.25, 0.55), pore: lot(0.4, 0.7), mirror: chance(0.6), mirrorBy: lot(0.6, 0.9),
      stand: ldraw(), count: ldraw(), long: lot(0.95, 1.3), fingers: ldraw(), horns: chance(0.35), four: chance(0.4), strings: chance(0.35), threads: 3 + Math.floor(ldraw() * 4), slim: lot(0.7, 0.86), few: lot(0.45, 0.7),
      size: lot(1.15, 1.6), pores: lot(0.3, 0.9), rows: 3 + Math.floor(ldraw() * 7), slack: lot(1.14, 1.28), dark: chance(0.3), out: chance(0.45), outs: 2 + Math.floor(ldraw() * 3), outSize: lot(0.6, 1.1),
    };
    const plan = recipe.plan ?? 'cells', design = !!recipe.valves || !!recipe.petals, laced = plan === 'cells' && !design, wound = !!recipe.form.coil, soft = inner !== 'none';
    // (a wall of pleats has no junction to stand one on; sails, needles and limbs stand where they would; and a wound body has no room for them)
    const bears = !design && plan !== 'pleats' && !wound && !recipe.wings && !recipe.needles && !recipe.form.arms;
    // A body made by the method carries each of these where its place calls for it and nowhere else (see `sign`): its
    // sails on a windswept shore, a net of two weights in closed forest, pearls where it rains most days, veils under
    // deep snow, horns on high ground. Chance still says how much of each there is, and whether its two sides are
    // alike. It hangs no threads below it: that was the lean's alone.
    const has = sign ? { veined: sign.veined, pearls: sign.pearls, veil: sign.veil, horns: sign.horns, strings: false } : { veined: d.veined, pearls: d.pearls, veil: d.veil, horns: d.horns, strings: d.strings };
    // (one made winged away from a shore holds out sheets of its own tissue, on frames or through its wall: lace fans of bone are a shore's alone)
    const winged = !!sign && (sign.sails || sign.morph), shorter = sign && !sign.sails ? 0.85 : 1;
    const stood = sign ? (!winged ? '' : bears && soft && pd.stand < 0.6 ? 'frames' : sign.sails && bears && pd.stand < 0.78 ? 'fans' : '') : bears && d.stand < 0.5 && soft ? 'frames' : bears && d.stand < 0.75 ? 'fans' : '';
    /** what its wings are from: its shore, or the few of any place that are made winged */
    const wingsBy = (held: string) => (sign?.sails ? blown(held) : born(held)), wingLine = !!sign?.sails && atLine(c.wind, SAIL, 1.5);
    // (how far past the line its year's wind is: the windier, the more sails it holds out, and the longer and slacker they are.
    // One made winged away from a sail shore has two, the fewest, and short, however windy its place: or a cold windy
    // shore's few would out-sail the shore whose mark sails are)
    const few = !!sign && !sign.sails, airy = few ? 0 : clamp((c.wind - SAIL) / 6), sailN = (two: boolean) => (two || few ? 2 : Math.min(4, Math.max(2, Math.round(2 + 2 * airy + 1.2 * (pd.sails - 0.5))))), sailLong = (1.1 + 0.5 * airy) * (0.9 + 0.2 * pd.sailLong), sailSlack = 1.14 + 0.12 * airy + 0.04 * (pd.sailSlack - 0.5);
    const says: string[] = [];
    /** what it was given, and (for a body made by the method) the reading that gave it */
    const say = (what: string, why?: Omit<Reason, 'gives'> & { gives: string }, line?: boolean) => { if (sign && why) reasons.push({ ...why, gives: `${why.gives}${line ? ' Its place stands close to the line for this: bodies from here fall on either side of it.' : ''}` }); else says.push(what); };
    if (laced) {
      if (has.veined) { recipe.veined = d.veinedBy; recipe.mixed = Math.max(recipe.mixed ?? 1, 1.15); say('its net is of two weights, a few heavy trunks with fine ribs between them', marks.veined, atLine(canopy, 0.6, 0.08)); }
      if (has.pearls) { recipe.pearls = d.pearlsBy; say('pearls stand on its ribs', marks.pearls, atLine(c.wetDays, 250, 15)); }
      // (a frame's own figures leave no room for veils: see the build that is hung with sheets)
      if (has.veil && stood !== 'frames') { recipe.veil = d.veilBy; recipe.pore = d.pore; say('some of its cells are closed with a pierced veil, set back behind the ribs', marks.veil, atLine(c.snow, 60, 10)); }
      if (d.mirror && !wound) { recipe.form.mirror = d.mirrorBy; says.push('its two sides are nearly images of one another, and not quite'); }
    }
    let sheets: Hung | null = null;
    if (stood === 'frames') {
      // (a cage of blades has two junctions that can stand one, and no more)
      const n = sign ? sailN(plan === 'blades') : plan === 'blades' || d.count < 0.45 ? 2 : d.count < 0.65 ? 3 : 4;
      Object.assign(recipe, { crests: n, crest: sign ? (0.95 + 0.35 * airy) * shorter : d.long, fingers: 5 + Math.floor(d.fingers * 2), sheet: 1, mesh: 3, curl: 0, pore: 1 });
      sheets = { count: n, size: sign ? sailLong * shorter : d.size, pores: d.pores, rows: d.rows, slack: sign ? sailSlack : d.slack, dark: d.dark };
      const held = `${['two', 'three', 'four'][n - 2]} frames stand from it as the bones of a hand do, each holding out a pleated sheet of its own tissue`;
      say(held, wingsBy(held), wingLine);
    } else if (stood === 'fans') {
      const n = sign ? sailN(plan === 'blades') : plan === 'blades' || d.count < 0.6 ? 2 : d.count < 0.8 ? 3 : 4;
      Object.assign(recipe, { crests: n, crest: sign ? 0.95 + 0.35 * airy : d.long, fingers: 6 + Math.floor(d.fingers * 4) });
      const held = `${['two', 'three', 'four'][n - 2]} fans of forking rays stand from it, with lace between the rays`;
      say(held, blown(held, { counted: true }), atLine(c.wind, SAIL, 1.5));
    }
    const horned = bears && has.horns && !((recipe.form.open ?? 0) > 0.02);
    if (horned) { recipe.horns = d.four ? 4 : 2; say('horns stand from its ends, bowed out and back as the arms of a lyre are', { span: 'Its ground', measure: 'Height above the sea', figure: `${n0(L?.height ?? 0)} m`, gives: 'High ground. Horns stand from its ends, bowed out and back as the arms of a lyre are, as on the animals that live high. Only a body from high ground has them.' }, atLine(L?.height ?? 0, 1200, 150)); }
    if (bears && has.strings) { recipe.strings = d.threads; says.push('threads hang below it, curled at their ends'); }
    if (stood) {
      const st = recipe.form.stretch;
      if (st && Math.min(st[0], st[2]) > 0.6) recipe.form.stretch = [st[0] * d.slim, st[1], st[2] * d.slim];
      if (laced && build.wall?.cells === undefined) { recipe.cells = Math.max(26, Math.round(recipe.cells * d.few)); recipe.ports = Math.min(recipe.ports, 3); }
    }
    // (one whose wall already stands sails of bone has its sails: no sheets are let out as well)
    if (!sheets && soft && (sign ? winged && stood !== 'fans' && !recipe.wings : d.out)) {
      const n = sign ? sailN(false) : d.outs;
      sheets = { count: n, size: sign ? 0.6 * sailLong * shorter : d.outSize, pores: d.pores, rows: d.rows, slack: sign ? sailSlack : d.slack, dark: d.dark };
      const held = `${['two', 'three', 'four'][n - 2]} sheets of its own tissue are let out through its wall`;
      say(held, wingsBy(held), wingLine);
    }
    // (a shore that is all but windy enough, and fell short: it says so)
    if (sign && !sign.sails && warmSea && atLine(c.wind, SAIL, 1.5)) reasons.push({ span: 'Its year', measure: 'Mean wind of the year, with sea about it', figure: `${c.wind.toFixed(1)} km/h, ${(sea * 100).toFixed(0)}%`, gives: `A shore that is all but windy enough to fill a sail: the line is ${SAIL} km/h. Bodies from here fall on either side of it, and this one holds nothing out into the wind.` });
    // (and a windy shore whose sea is under ice: it says so too)
    if (sign && sea > 0.15 && !openSea && c.wind + 1.5 >= SAIL) reasons.push({ span: 'Its year', measure: 'Mean wind and mean temperature of the year, with sea about it', figure: `${c.wind.toFixed(1)} km/h, ${c.temperature.toFixed(1)} °C, ${(sea * 100).toFixed(0)}%`, gives: 'Wind enough to fill a sail, but its sea is under ice for most of the year: there is no open water to sail on, and it holds nothing out into the wind.' });
    // (and a windy shore of open water that is cold: it says that)
    if (sign && openSea && !warmSea && c.wind + 1.5 >= SAIL) reasons.push({ span: 'Its year', measure: 'Mean wind of the year and its coldest month, with sea about it', figure: `${c.wind.toFixed(1)} km/h, ${c.coldest.toFixed(1)} °C, ${(sea * 100).toFixed(0)}%`, gives: `Wind enough to fill a sail, and open water, but cold water: the animals that hold a sail to the wind, the by-the-wind sailor and the man-of-war, live in warm seas. A shore's bodies hold sails out as a kind only in the tropics, where the coldest month is ${TROPIC} °C or warmer.${sign.morph ? ' This one is winged all the same, as a few of any place’s bodies are.' : ' This one holds nothing out into the wind.'}` });
    leant = { sheets, framed: stood === 'frames', stood: !!stood, horned };
    if (says.length > 0) reasons.push({ span: 'By chance', measure: sign ? 'What no reading decided' : 'What it carries of the later builds', figure: `no. ${turn}`, gives: `${cap(says.join('; '))}.` });
  }
  // A body made by the method whose build is one of the later ones has the mark of its place in its build. It says which
  // reading gave it, as a body that has the mark over any other build does. (Where its build was named by hand at a
  // place that has no such reading, there is nothing to say but that: see "Its build", by hand.)
  if (sign && (LATER.includes(build.id ?? '') || build.id === 'winged')) {
    const tell = (why: Mark, line: boolean) => reasons.push({ ...why, gives: `${why.gives}${line ? ' Its place stands close to the line for this: bodies from here fall on either side of it.' : ''}` });
    const walled = build.id === 'veined' || build.id === 'beaded' || build.id === 'veiled';
    if (walled && recipe.veined && sign.veined) tell(marks.veined, atLine(canopy, 0.6, 0.08));
    if (walled && recipe.pearls && sign.pearls) tell(marks.pearls, atLine(c.wetDays, 250, 15));
    if (walled && recipe.veil && sign.veil) tell(marks.veil, atLine(c.snow, 60, 10));
    if (!walled && sign.sails) tell(blown(build.id === 'crested' ? 'two fans of forking rays stand from it, with lace between the rays' : build.id === 'sheeted' ? 'four frames stand from it as the bones of a hand do, each holding out a pleated sheet of its own tissue' : 'sails of bone stand from it, veined as a wing is', { soft: build.id === 'sheeted' }), atLine(c.wind, SAIL, 1.5));
  }
  // A build that is one design, shape and wall together, has cells, ports, spines and ends of its own. The readings
  // above say what a net from here would have had of those. So, for the two designs that came after bodies were being
  // kept, its build says what it has instead, as those stand at the last (whatever was laid over it by hand).
  // (The crested one has no ports: on a slim body of forty or fifty cells a port, which is a cell and its whole ring,
  // is a sixth of the wall, and two of them run into one. Its chambers would come out there as one cap over its veils
  // and the roots of its fans. Without ports they stand in its open cells.)
  const itsOwn = () => {
    if (build.part !== 'whole' || (build.id !== 'crested' && build.id !== 'sheeted')) return '';
    const has = [
      build.wall?.cells !== undefined ? `${recipe.cells} cells in the wall of its body` : '',
      build.wall?.ports !== undefined && inner === 'chambers' ? (recipe.ports > 0 ? `${recipe.ports} port${recipe.ports === 1 ? '' : 's'}` : 'no ports, its chambers standing in its open cells') : '',
      build.wall?.spikes !== undefined ? (recipe.spikes > 0.005 ? `${(recipe.spikes * 100).toFixed(0)}% of its junctions drawn out into spines` : 'no spines') : '',
      build.form.open !== undefined ? ((recipe.form.open ?? 0) > 0.02 ? 'one end opened' : 'both ends closed') : '',
    ].filter(Boolean);
    return has.length ? ` As one design it has figures of its own, whatever its readings would give a net from here: ${has.length > 1 ? `${has.slice(0, -1).join(', ')} and ${has.at(-1)}` : has[0]}.` : '';
  };
  // (a wall that is not a net has a thickness of its own, which no month moves. A reading it is given moves it about that)
  const ownRib = build.wall?.rib !== undefined;
  if (ownRib && thickAt !== null) recipe.rib = build.wall!.rib! * ((0.0135 + 0.022 * thickAt) / 0.0245);
  // --- by hand: what a maker pushed or moved, laid over what the place gave ---
  // Every push is an amount. At nothing the body is as its place made it, and the further it is moved the more of the one
  // thing there is. Nothing here throws dice, and each moves its own figures and no others: so two of them together are
  // the two of them, and neither changes what the other does. Where a body has nothing for a push to act on, it says so.
  const deaf: Partial<Record<keyof Push, string>> = {};
  // (the sheets it holds out past its skeleton: its build's own, which a maker may lengthen; or a maker's, from nothing)
  let hung: Hung | null = build.sheets ? { ...build.sheets, count: recipe.crests ?? 4 } : leant?.sheets ?? null;
  if (hand) {
    recipe.steady = true;
    recipe.form.even = true;
    const F = recipe.form, plan = recipe.plan ?? 'cells', net = plan === 'cells';
    // (one design: a pillbox, a sand dollar. Its lace is laid by its own rule, and is not added to)
    const design = !!recipe.valves || !!recipe.petals, laced = net && !design;
    const soft = inner === 'strands' || inner === 'mantle';
    const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const walled: Record<string, string> = { plates: 'plates', scales: 'scales', bands: 'bands', blades: 'blades', pleats: 'pleats', hoops: 'hoops', slats: 'slats' };
    const one = recipe.valves ? 'A pillbox' : 'A sand dollar';
    // (figures that are this body's own, and the same whatever is asked of it: how many flutes, beads, limbs and sails it would have)
    const mine = rng(hash(place.id) * 4099 + turn * 9343 + 71);
    const flutes = 3 + Math.floor(mine() * 3), beads = 2 + Math.floor(mine() * 3), arms = 3 + Math.floor(mine() * 5), sharp = 3.5 + 5.5 * mine(), sails = 3 + Math.floor(mine() * 3);
    // (and, drawn after those so that they fall as they fell: how many fans, horns and sheets it would have)
    const fans = mine() < 0.6 ? 2 : 4, prongs = mine() < 0.55 ? 2 : 4, films = 3 + Math.floor(mine() * 3);

    // wound: a ball is drawn into a tube and the tube wound on itself, from a bent horn to a spire. More winds it further
    const w = p('shell'), had = F.coil ?? 0;
    // (how far a body that was not wound has become a wound one: its own turn, lean and folds give way to the winding)
    let gone = 0;
    if (w > 0) {
      if (soft) deaf.shell = `${cap(life)} cannot follow a tube wound on itself. Give it chambers, a core or a ferrofluid, and it can.`;
      else if (design) deaf.shell = `${one} is one design, and is not wound.`;
      // (a tube wound on itself has no junction free to stand a fan or a frame on: wound, a body would lose the ones it has)
      else if (recipe.crests && !had) deaf.shell = 'A body that carries fans or frames is not wound: a tube wound on itself has nowhere to stand them.';
      else {
        const most = plan === 'plates' ? 3 : plan === 'pleats' ? 4.6 : 5.2;
        if (had) {
          F.coil = Math.min(Math.max(had, most), had + 2.4 * w);
          // (a tube wound past once round has to stand clear of itself: it rises as it comes to that, and not all at once)
          if (had < 2.7 && !(F.coilRise === 0 && (F.coilGrow ?? 0) >= 0.14)) F.coilRise = mix(F.coilRise ?? 0, Math.max(F.coilRise ?? 0, 1.3), ease((F.coil - had) / (2.7 - had)));
        } else {
          gone = ease(w / 0.35);
          F.coil = Math.min(most, 4.8 * w);
          F.tube = clamp(w / 0.2);
          // (the wide end is a little over twice the narrow one, however far it is wound)
          F.coilGrow = Math.min(0.22, 0.42 / Math.max(0.1, F.coil));
          F.coilRise = 1.3 * ease((F.coil - 1.2) / 1.5);
          F.stretch = [F.stretch[0] * mix(1, 0.42, gone), F.stretch[1] * mix(1, 1.4, gone), F.stretch[2] * mix(1, 0.42, gone)];
          F.taper *= 1 - gone; F.bend *= 1 - gone; F.twist *= 1 - gone; F.fold *= 1 - gone;
          if (F.sway) F.sway *= 1 - gone;
          recipe.reach = mix(recipe.reach, Math.min(recipe.reach, 0.12), gone);
          if (!closed(recipe)) F.open = Math.max(F.open, 0.13 * ease(w / 0.4));
        }
      }
    }
    const wound = !!F.coil;

    // long and flat: drawn out along its length or pressed down along it, and a little the other way across it
    {
      const along = (1 + 0.5 * n('length')) * (1 + 0.6 * p('long')) * (1 - 0.5 * p('flat'));
      F.stretch = [F.stretch[0] / Math.pow(along, 0.3), F.stretch[1] * along, F.stretch[2] / Math.pow(along, 0.3)];
      // (pressed, its ends flatten toward lids; a wound body is pressed along the axis it winds about)
      if (p('flat') > 0 && !design) { if (!wound) F.drum = Math.max(F.drum ?? 0, 0.3 * p('flat')); else F.stretch[2] *= 1 - 0.45 * p('flat') * (had ? 1 : gone); }
    }

    // taller, and broader: each its own way, and neither moves the other. A skeleton is grown in a room, and is never drawn
    // out past what the room has place for: where one of these would, it is grown as large as the room allows and the whole
    // body is stood larger by the rest, so that taller is taller and not only narrower
    if (n('height') || n('width')) {
      const before = Math.max(...F.stretch), tallBy = Math.exp(0.4 * n('height')), wideBy = Math.exp(0.4 * n('width'));
      F.stretch = [F.stretch[0] * wideBy, F.stretch[1] * tallBy, F.stretch[2] * wideBy];
      // (stood larger, its ribs are as thick as they were and no thicker: taller is not thicker, and its cells stay open)
      const grew = clamp(Math.max(...F.stretch) / Math.max(before, 1.5), 1, 1.4);
      scale *= grew; recipe.rib /= grew;
    }
    // straighter, or turned and leaning further, than its reading left it
    // (straighter is by degrees to straight; further is added, as much again as the windiest place turns and leans a body, so
    // that a body from a still place has something to move as well. One that stands square by its build is left square)
    if (n('lean') && !wound && !(build.form.twist === 0 && build.form.bend !== undefined)) {
      const k = n('lean');
      if (k < 0) { F.twist *= 1 + k; F.bend *= 1 + k; }
      else { F.twist += (F.twist < 0 ? -1 : 1) * 0.95 * k; F.bend += (F.bend < 0 ? -1 : 1) * 0.3 * k; }
    }

    // bulbs: drawn into beads along its length, the necks between them deeper the further it is pushed
    const bulbs = p('bulbs');
    if (bulbs > 0) {
      if (design) deaf.bulbs = `${one} is one design, and is not drawn into beads.`;
      // (a band is a flat hoop: drawn in to a neck it gapes, and the skeleton is no longer closed)
      else if (plan === 'bands') deaf.bulbs = 'Bands gape where a body is drawn in to a neck, and it could not be printed. Give it another wall, and it can be beaded.';
      else {
        // (the necks are drawn in across its length, as far as to under a third of its width: see `former`. And it is
        // drawn out as it is beaded, further the more beads it has, or they would be discs and not beads)
        // (a tube wound more than once round is narrow already at its small end: drawn in further than half, it parts there)
        const tube = ease(((F.coil ?? 0) - 1.6) / 1.4), deepest = mix(0.72, 0.5, tube);
        F.beads = F.beads ?? beads; F.bead = Math.min(deepest, (F.bead ?? 0) + (deepest - 0.02) * bulbs);
        // (a wound tube is long enough already, and is not drawn out further)
        const along = 1 + (0.1 + 0.1 * F.beads) * bulbs * (1 - tube);
        F.stretch = [F.stretch[0] / Math.pow(along, 0.3), F.stretch[1] * along, F.stretch[2] / Math.pow(along, 0.3)];
      }
    }

    // limbs: stood out from it every way, further the further it is pushed
    const limbs = p('limbs');
    if (limbs > 0) {
      if (design) deaf.limbs = `${one} is one design, and has no limbs.`;
      // (the further they stand out, the narrower they are drawn)
      else { F.arms = F.arms ?? arms; F.armSharp = (F.armSharp ?? sharp) * (1 + 0.7 * limbs); F.armReach = Math.min(1.6, (F.armReach ?? 0) + 1.25 * limbs); }
    }

    // sails: stood from a net, longer the further it is pushed; a cage of blades stands taller
    const finned = p('finned');
    if (finned > 0) {
      if (plan === 'blades') recipe.reach *= 1 + 1.3 * finned;
      else if (laced) { if (recipe.wings) recipe.span = (recipe.span ?? 1.5) * (1 + 0.5 * finned); else { recipe.wings = sails; recipe.span = 1.75 * finned; } }
      else deaf.finned = design ? `${one} is one design, and carries no sails.` : `Sails stand from a net. A wall of ${walled[plan]} carries none.`;
    }

    // twisted: wrung about its length as it grew. Its wall and its folds wind round it; a body with no folds is fluted, so
    // the turn shows; each bead is wrung on its own; what stands off it is swept round; and its sails are turned as blades are
    const twisted = p('twist');
    F.twist += 3 * twisted + 1.3 * n('twist');
    if (twisted > 0) {
      const flutable = (net || plan === 'plates' || plan === 'slats') && !design;
      if (flutable || (F.lobes > 0 && F.fold > 0 && !design)) {
        // (folds it did not show are not shown now: its flutes begin from nothing)
        if (!(F.lobes > 0)) { F.lobes = flutes; F.fold = 0; }
        if (flutable) F.fold += 0.15 * ease(twisted / 0.7) * (1 - clamp(F.fold / 0.3));
        F.spiral = (F.spiral ?? 1.4) + 3.2 * twisted;
      }
      if (F.beads && F.bead) F.wring = 1.1 * twisted;
      F.swirl = twisted;
      if (recipe.wings) recipe.furl = 2.4 * twisted;
    }

    // spiky: more junctions drawn out into spines, and further; from a third of the way, needles besides
    const spiky = p('spiky');
    if (spiky > 0) {
      if (plan === 'scales' || plan === 'bands' || plan === 'pleats') deaf.spiky = `Fine spines are drawn up from a net, and a wall of ${walled[plan]} has none. Thorns stand on any wall: push Thorny.`;
      else if (plan === 'blades') deaf.spiky = 'Its blades stand where spines would. Push Finned and they stand taller, or Thorny for thorns on them.';
      else {
        // (a wound body has little room for them)
        const thorns = build.thorns ?? (wound ? mix(9, 0.1, gone) : 9);
        if (laced || plan === 'hoops' || plan === 'slats') recipe.spikes = clamp(recipe.spikes + 0.34 * spiky, 0, 0.5);
        recipe.reach = Math.min(thorns * (1 + 1.5 * spiky), recipe.reach * (1 + 0.9 * spiky));
        if (!design && !had) recipe.needles = Math.max(recipe.needles ?? 0, 0.75 * ease((spiky - 0.3) / 0.7) * (1 - gone));
      }
    }

    // fewer spines or more, and shorter or longer, than its reading left it: down to none
    if (n('spines')) {
      const by = n('spines');
      recipe.spikes = clamp(recipe.spikes * (by < 0 ? 1 + by : 1 + 1.5 * by), 0, 0.5);
      if (recipe.needles) recipe.needles = clamp(recipe.needles * (by < 0 ? 1 + by : 1 + 0.3 * by));
      recipe.reach *= 1 + 0.5 * by;
    }

    // thorny: solid cones on its junctions. A few short thorns first; then more of them, longer and broader in the foot;
    // and toward the end the long ones lean over as they rise, as horns do. They stand on any wall
    const thorny = p('thorny');
    if (thorny > 0) {
      recipe.thorns = 0.85 * Math.pow(thorny, 1.3);
      // (a wound body has less room between its turns, and one design keeps its own lines clear)
      recipe.thorn = (0.2 + 0.75 * thorny) * (wound ? mix(1, 0.6, had ? 1 : gone) : design ? 0.6 : 1);
      recipe.stout = 2.4 + 3.2 * thorny;
      recipe.hook = 0.12 + 0.5 * ease((thorny - 0.4) / 0.6);
    }

    // lacy: more and smaller cells on finer ribs; more rings where it is rings, more plates where it is plates
    const lacy = p('lacy');
    if (lacy > 0) {
      if (laced) { recipe.cells = Math.round(recipe.cells * (1 + 1.2 * lacy)); recipe.web *= 1 - 0.35 * lacy; }
      else if (plan === 'plates') recipe.cells = Math.round(recipe.cells * (1 + 0.8 * lacy));
      else if (recipe.rows) recipe.rows = Math.round(recipe.rows * (1 + 0.5 * lacy));
      recipe.rib *= 1 - 0.28 * lacy;
    }
    // (a rib is never finer than can be printed, nor so heavy by this alone that its cells close)
    recipe.rib = clamp(recipe.rib * (1 + 0.45 * n('thick')), 0.013, 0.04);

    // armoured: closed over. A net's ribs broaden and flatten until its cells are pores; seams close; bands reach further round
    const armour = p('armour');
    if (armour > 0) {
      if (laced) { recipe.rib *= 1 + 0.55 * armour; recipe.flat *= 1 + 1.2 * armour; recipe.web *= 1 + 0.25 * armour; }
      else if (plan === 'plates') { recipe.gap = (recipe.gap ?? 0.1) * (1 - 0.65 * armour); recipe.rib *= 1 + 0.3 * armour; }
      else if (plan === 'bands' || plan === 'pleats') recipe.cover = mix(recipe.cover ?? 0.7, 0.93, armour);
      else { recipe.rib *= 1 + (design ? 0.4 : 0.5) * armour; if (plan === 'hoops' || plan === 'slats') recipe.flat *= 1 + 1.4 * armour; }
    }

    // --- what a net may be made of, and what may stand on it: each an amount, as the others are, and each its own ---
    const notNet = (what: string, has: string) => (design ? `${one} is one design, and ${has}.` : `${what} A wall of ${walled[plan]} is not a net.`);
    // veined: its net parted into fields, the ribs between them made heavy trunks and the ribs within them fine
    const veined = p('veined');
    if (veined > 0) {
      if (laced) recipe.veined = mix(recipe.veined ?? 0, 1, veined);
      else deaf.veined = notNet('Trunks and fine work are the two weights of a net.', 'its lace is of one weight');
    }
    // veiled: more and more of its cells closed with fine work, set back behind the ribs
    const veiled = p('veiled');
    if (veiled > 0) {
      if (laced) recipe.veil = mix(recipe.veil ?? 0, 0.85, veiled);
      else deaf.veiled = notNet('A veil closes an open cell of a net.', 'its cells are left open');
    }
    // pearled: balls standing on its bone. On its junctions first, then in rows along its heavier ribs, then in rows beside those
    const pearled = p('pearled');
    if (pearled > 0) {
      if (laced) recipe.pearls = mix(recipe.pearls ?? 0, 1, pearled);
      else deaf.pearled = notNet('Pearls stand on the ribs of a net.', 'carries no pearls');
    }
    // fanned: fans of forking rays, with lace between them, stood from it. From nothing, and longer; one that has them has them longer
    // (fans and horns stand from a junction of the wall, whatever the wall is made of: plates, scales, bands, blades,
    // hoops and slats have them as a net has. A pillbox and a sand dollar are each one design and carry none; and a wall
    // of pleats is one folded sheet, with no junction to stand one on)
    const bears = !design && plan !== 'pleats' && !F.coil;
    const noStand = (has: string) => (design ? `${one} is one design, and ${has}.` : plan === 'pleats' ? 'A wall of pleats is one folded sheet, and has no junction to stand one on.' : 'A tube wound on itself has no junction free to stand one on.');
    const fanned = p('fanned');
    if (fanned > 0) {
      if (!bears) deaf.fanned = noStand('carries no fans');
      else if (recipe.crests) recipe.crest = (recipe.crest ?? 1) * (1 + 0.5 * fanned);
      // (a cage of blades has two junctions that can stand one, and no more)
      else { recipe.crests = plan === 'blades' ? 2 : fans; recipe.crest = 1.4 * fanned; }
    }
    // horned: long prongs from its two ends, bowed out and back as the arms of a lyre are. From nothing, and longer
    const horned = p('horned');
    if (horned > 0) {
      if (!bears) deaf.horned = noStand('carries no horns');
      else if (recipe.horns) recipe.horn = (recipe.horn ?? 1) * (1 + 0.6 * horned);
      else { recipe.horns = prongs; recipe.horn = 1.5 * horned; }
    }
    // (closed over, its veils and the lace of its fans close as well: from threads, to a sheet pierced with pores, to nearly whole)
    if (armour > 0 && laced && (recipe.veil || recipe.crests)) recipe.pore = mix(recipe.pore ?? 1, 0.12, armour);
    // sheeted: thin sheets of its own tissue, held out past its skeleton (see membranes.ts). They are let out through
    // the openings of its wall, whatever it is made of, or hung from its frames where it has frames. From nothing, and longer; a body that has
    // them by its build has them longer. What else is asked of the body is asked of them too, since they are made of
    // it: pearled, they carry more rows of beads; lacy, their pores are wider; armoured, their pores close.
    const sheeted = p('sheeted');
    if (sheeted > 0) {
      if (inner === 'none') deaf.sheeted = 'A sheet is living tissue, and this body has no life inside to grow one.';
      else hung = hung ? { ...hung, size: hung.size * (1 + 0.45 * sheeted) } : { count: films, size: 0.25 + 1.2 * sheeted, pores: 0.6, rows: 4, slack: 1.18, dark: false };
    }
    if (hung) { hung.pores = clamp(mix(hung.pores, 1, 0.7 * lacy) * (1 - 0.8 * armour)); hung.rows = Math.round(mix(hung.rows, 12, pearled)); }

    if (build.form.fold && build.form.lobes && !design) F.fold *= 1 + 0.6 * folds;
    // (a build with horns of its own stands them on its two ends, and its upper frames beside them: opened, it would
    // have to stand them somewhere else. So its ends stay as they are. So do those of a body that has horns, frames or
    // fans by its lean. Each of its frames stands on the junction that faces its way best, wherever on the wall that
    // is: of fifty such bodies, an end opened by 0.07 stood a frame somewhere else on seven, and by 0.15 on fifteen)
    if (!closed(recipe) && inner !== 'core' && !build.wall?.horns && !leant?.horned && !leant?.stood) {
      // (a build that has fans of its own is opened only a little way: its fans stand on junctions 0.3 to 0.7 of the way
      // up it, and an end opened further than this would take the junction from under one of them in a body out of three)
      F.open = clamp(F.open + (build.wall?.crests ? 0.15 : 0.28) * n('open'), 0, 0.45);
      // (and a net has more ports with it, or fewer. Not a build that has fans or frames of its own: each of those stands
      // on the junction that faces its way best, a port takes a ring of junctions with it, and on so slim a body one port
      // more or fewer stands a frame somewhere else. Such a body is opened at its end, and keeps the ports it has)
      if (inner === 'chambers' && net && !build.wall?.crests) recipe.ports = Math.max(0, recipe.ports + Math.round(2 * n('open')));
    }
    // (however it is drawn out, it is never longer than the room has place for)
    { const most = Math.max(...F.stretch); if (most > 1.5) F.stretch = F.stretch.map((x) => (x * 1.5) / most) as [number, number, number]; }

    if (byName) reasons.push({ span: 'By hand', measure: 'Its build', figure: [named.shape, named.wall].filter(Boolean).join(', in '), gives: `${build.cross ? `Two kinds in one skeleton: its shape is ${build.says.split(':')[0]}.` : build.says ? `It is ${build.says.split(':')[0]}.` : 'It has the plain build of its kind.'} This was named by hand, and not thrown for.${unfit ? ` ${unfit}` : ''}${itsOwn()}` });
    const said = PUSHES.filter((k) => p(k.key) > 0).map((k) => `${k.name.toLowerCase()} ${p(k.key).toFixed(2)}${deaf[k.key] ? ' (nothing here for it to act on)' : ''}`);
    if (said.length > 0) reasons.push({ span: 'By hand', measure: 'Amounts laid over it', figure: said.join(', '), gives: 'Each of these is an amount, from none of a thing to all of it, laid over the body its place made. None of them throws dice: it is the same body under every one, and each moves only its own figures.' });
    const moved = (['size', 'length', 'folds', 'twist', 'open', 'thick', 'height', 'width', 'spines', 'lean', 'depth'] as const).filter((k) => Math.abs(n(k)) > 0.02).map((k) => `${k === 'thick' ? 'thickness' : k === 'open' ? 'openness' : k === 'lean' ? 'turn and lean' : k === 'depth' ? 'depth of colour' : k} ${n(k) > 0 ? '+' : '−'}${Math.abs(n(k)).toFixed(2)}`);
    if (moved.length > 0) reasons.push({ span: 'By hand', measure: 'Moved from what its place gave', figure: moved.join(', '), gives: 'Each of these was the place\'s figure first, and was moved a part of the way by hand.' });
  }
  if (free && !byName) {
    const wall = build.wall?.plan ? '' : order ? 'Its cells stand in turning rows, as the seeds do in a seed head.' : (recipe.mixed ?? mixed!) > 1 ? 'Its cells are very unlike in size: wide windows in one part of the wall and a fine mesh in another.' : (recipe.mixed ?? mixed!) < 0.5 ? 'Its cells are much of a size all over.' : '';
    reasons.push({ span: 'By chance', measure: 'Its build', figure: `no. ${turn}`, gives: `${build.says ? `Of the bodies its place could make, this one is ${build.says}. ${build.loaded}${itsOwn()}` : 'Of the bodies its place could make, this one has the plain build of its kind.'} ${wall} No reading decided these: another body from here would be built otherwise.`.replace(/\s+/g, ' ').trim() });
  }

  // --- the smaller things, each grown by this hour ---
  const elements: Element[] = [];
  /** why its place gave it each kind of thing that grows on it, or gave it none */
  const whys: Partial<Record<GrowthKey, string>> = {
    hairs: inner === 'ferro' || inner === 'none' ? `${inner === 'ferro' ? 'A ferrofluid' : 'A body with no life inside'} carries no hairs.` : `Every body with ${life} carries hairs.`,
    stores: inner === 'none' ? 'It has no life inside to keep stores.' : 'Every living body keeps stores.',
    polyps: sea > 0.15 ? `Sea about it: ${(sea * 100).toFixed(0)}% of its ground.` : 'Polyps stand on a body with the sea about it. There is too little sea here.',
    vines: 'Vines grow where the year is warm and wet, or under trees. Its place has neither.',
    threads: canopy > 0.3 ? '' : 'Moss hangs from a body under trees. There are too few here.',
    fungi: 'Fungi take the bone where it is wet often and never hot. Its year is too dry, or too hot.',
    cups: 'Cups stand on a body from steep ground. Its ground is not steep enough.',
    ice: 'Icicles hang in a month below freezing. This one has not been.',
  };
  let fungusKind = '';
  const fruit = css(lch(0.58, 0.05 + 0.13 * strength, hue - 55));
  if (inner === 'chambers') {
    elements.push({ kind: 'nuclei', on: 'creases', colour: s.second, count: Math.round(60 + 140 * wetYear), size: 0.032, by: 'wet' });
    grows.push({ by: 'wet', what: 'Nuclei, its stores, come out in the creases, and the chambers press harder' });
    elements.push({ kind: 'cilia', on: 'crowns', colour: s.accent, count: Math.round(80 + 120 * wetYear), size: 0.15, by: 'damp' });
    grows.push({ by: 'damp', what: 'Cilia lengthen on the crowns' });
    if ((c.temperature > 14 && c.rain > 1500) || canopy > 0.3) {
      elements.push({ kind: 'vines', on: 'wall', colour: L ? leafDeep : s.accent, tip: s.second, count: Math.max(1, Math.round((3 + 4 * wetYear + 4 * canopy) * (0.35 + 0.65 * inLeaf))), size: 0.024, by: 'warm' });
      grows.push({ by: 'warm', what: 'Vines grow out through the pores and weave over and under the ribs' });
      whys.vines = canopy > 0.3 ? `Under trees: ${L!.tree}% of its ground.` : `A warm wet year: ${c.temperature.toFixed(1)} °C, ${n0(c.rain)} mm.`;
    }
  } else if (inner === 'strands') {
    elements.push({ kind: 'nuclei', on: 'nodes', colour: s.second, count: Math.round(30 + 50 * wetYear), size: 0.028, by: 'wet' });
    grows.push({ by: 'wet', what: 'Nuclei swell round the nodes, and the gel is driven out toward the tips' });
    elements.push({ kind: 'cilia', on: 'core', colour: s.accent, count: 40, size: 0.18, by: 'damp' });
    grows.push({ by: 'damp', what: 'Cilia lengthen on the core' });
  } else if (inner === 'mantle') {
    elements.push({ kind: 'cilia', on: 'edge', colour: s.accent, tip: s.second, count: 110, size: 0.21, thick: 0.1, by: 'damp' });
    elements.push({ kind: 'nuclei', on: 'sheet', colour: s.pale, count: 30, size: 0.013 });
    grows.push({ by: 'damp', what: 'The fingers along its edges lengthen, and its folds are held' }, { by: 'wind', what: 'The wave along its seam quickens' });
  } else if (inner === 'ferro') {
    elements.push({ kind: 'nuclei', on: 'core', colour: s.second, count: 14, size: 0.022 });
    grows.push({ by: 'moon', what: 'Its spines stand taller' }, { by: 'wind', what: 'They travel over it faster' });
  } else if (inner === 'core') {
    elements.push({ kind: 'vines', on: 'core', colour: s.accent, tip: s.second, count: Math.round(6 + 4 * (1 - snowy)), size: 0.028, by: 'light' });
    elements.push({ kind: 'cilia', on: 'core', colour: s.tints[1], tip: s.second, count: 60, size: 0.13, by: 'warm' });
    elements.push({ kind: 'nuclei', on: 'core', colour: s.second, count: 22, size: 0.03 });
    grows.push({ by: 'light', what: 'Vines grow out from the core through both walls' }, { by: 'warm', what: 'Hairs lengthen on the core' }, { by: 'moon', what: 'The core draws in more often' });
    whys.vines = 'A core grows vines, out through both its walls.';
  }
  // threads hang from a forest's body, longer the damper the air
  // (moss is not always on it: a soaking week stands it up, a dry one draws it back to nothing; and it is thinner out of leaf)
  if (canopy > 0.3 && inner !== 'mantle') {
    const moss = Math.round(300 * canopy * (0.08 + 0.92 * soak) * (0.55 + 0.45 * inLeaf));
    const week = w ? `${w.week.toFixed(0)} mm, ${w.humidityDays.toFixed(0)}% humid` : `${c.wetDays} wet days in its year`;
    whys.threads = moss >= 24 ? `Under trees (${L!.tree}%), in a week wet enough to hold it: ${week}.` : `Under trees (${L!.tree}%), but the week has been too dry to hold it: ${week}.`;
    if (moss >= 24) {
      elements.push({ kind: 'drape', on: 'shell', colour: leaf, tip: s.pale, count: moss, size: 0.2 + 0.14 * soak, by: 'damp' });
      const d = grows.find((g) => g.by === 'damp');
      if (d) d.what += '. The moss that hangs from its ribs lengthens'; else grows.push({ by: 'damp', what: 'The moss that hangs from its ribs lengthens' });
      reasons.push({ span: live ? 'Last thirty days' : 'Its year', measure: live ? 'Rain in the last week, and the air' : 'Wet days', figure: week, gives: soak > 0.7 ? 'A soaking week under trees. Moss hangs thick from its ribs.' : soak > 0.35 ? 'A damp week under trees. Some moss hangs from its ribs.' : 'A dry week under trees. A little moss holds on under its ribs.', growth: true });
    } else reasons.push({ span: live ? 'Last thirty days' : 'Its year', measure: live ? 'Rain in the last week, and the air' : 'Wet days', figure: week, gives: 'A dry week. The moss that hangs from it in wet weather has drawn back to nothing.', growth: true });
  }
  // mist is held by any body, in any place, whenever there is mist; and so are dust and smoke
  elements.push({ kind: 'mist', on: 'air', colour: '#dfe9ee', count: Math.round(240 * (1 + 1.2 * fog)), size: 0.085, by: 'mist' });
  if (fog > 0.3) reasons.push({ span: 'This hour', measure: 'How far can be seen', figure: `${w!.visibility.toFixed(1)} km`, gives: 'Fog. It stands inside the body and about it, and thins as the air clears.', growth: true });
  grows.push({ by: 'mist', what: 'Mist gathers in and about it' });
  elements.push({ kind: 'mist', on: 'air', colour: '#d2a66a', count: 200, size: 0.06, by: 'haze' });
  grows.push({ by: 'haze', what: 'Dust and smoke from its air hang about it' });
  // The moon is light that is not its own, and pull. The sheen under a body's skin is not its own light either: clear
  // plates that send back what falls on them (see body/signal.ts). So it is roused by as much of the moon as is lit,
  // in every body with a life inside it. (Its pull is in the tide, which a body by the sea keeps its stores by; in a
  // ferrofluid's spines and a core's beat; and a meeting under a moon more than half lit leaves a bud.)
  if (inner !== 'none') {
    const told = grows.find((g) => g.by === 'moon'), what = 'The sheen under its skin is roused: a little gold under a crescent, green when the moon is full';
    if (told) told.what += `. ${what}`; else grows.push({ by: 'moon', what });
    if (w) {
      const lit = clamp(w.moon);
      reasons.push({ span: 'This hour', measure: 'The moon', figure: `${(lit * 100).toFixed(0)}% lit`, gives: `The moon is light that is not its own. So is the sheen under its skin, which is clear plates that send back what falls on them: it is roused by as much of the moon as is lit, ${lit < 0.08 ? 'and under a new moon it is dark' : lit < 0.4 ? 'and under a crescent it is a little gold' : lit < 0.75 ? 'and under a half moon it is gold going to green' : 'and under a moon this full it is green'}.${inner === 'ferro' ? ' The moon also pulls: its spines stand taller the more of it is lit.' : inner === 'core' ? ' The moon also pulls: its core draws in more often the more of it is lit.' : sea > 0.15 && typeof w.seaTrend === 'number' && elements.some((e) => e.kind === 'nuclei' && e.by === 'wet') ? ' The moon also pulls: it is in the tide, which this body keeps its stores by.' : ''}` });
    }
  }
  // What of its sea a body made by the method goes by. The swell, where a wave height is read off its shore. Where none
  // is (a lee shore, a fjord), the tide there; and where that is not read either, the wind over its water, which is
  // what raises a sea. (Made from its year alone, with no weather read, it is the swell. And a body made before the
  // method goes by the swell wherever it is from, as it always did.)
  const seaBy: By = !(ruled || kin) || !w || w.waves === undefined || typeof w.waves === 'number' ? 'swell' : typeof w.seaTrend === 'number' ? 'tide' : 'wind';
  // a body with the sea about it carries polyps on its ribs, which open with the swell; and its stores go by the tide
  if (sea > 0.15) {
    elements.push({ kind: 'cilia', on: 'shell', colour: s.second, tip: s.pale, count: Math.round(120 + 220 * sea), size: 0.11, thick: 0.06, by: seaBy });
    grows.push({ by: seaBy, what: 'The polyps on its ribs open' });
    const stores = elements.find((e) => e.kind === 'nuclei' && e.by === 'wet'), told = grows.find((g) => g.by === 'wet');
    if (stores) stores.by = 'tide';
    if (told) told.by = 'tide';
  }
  // where its life is chambers, the river nearest it helps to load them
  if (inner === 'chambers') grows.push({ by: 'flow', what: 'The river nearest it is running, and its chambers load' });
  // fungus takes the bone wherever it is wet often and never hot
  if (c.wetDays >= 120 && c.warmest < 26) {
    // and what kind fruits there is the place's too
    const forms: [NonNullable<Element['form']>, string][] = [];
    if (canopy > 0.5) forms.push(['shelf', 'Under trees, they are brackets, as on a trunk']);
    if (c.rain > 2500) forms.push(['funnel', 'In so much rain, they are funnels that fill']);
    if (c.warmest < 14) forms.push(['coral', 'In the cold, they are coral fungi, forked and without caps']);
    if (c.wind >= 17) forms.push(['bell', 'In the wind, they are bells that stay shut']);
    if (c.wetDays > 200) forms.push(['parasol', 'Wet two days in three, they are parasols, wide and flat']);
    forms.push(['cap', 'They are caps on stalks']);
    const [fungus, kind] = oneOf(forms)!;
    fungusKind = kind;
    // (they are in the bone all year, and fruit after rain: most in autumn, least in a dry summer or under frost)
    const flush = clamp((0.15 + 0.85 * soak) * (time === 'autumn' ? 1.5 : time === 'summer' ? 0.6 : time === 'winter' ? 0.7 : 1) * (tempMonth < 0 ? 0.3 : 1), 0, 1.4);
    const caps = Math.round((20 + c.wetDays / 4) * flush);
    whys.fungi = `Wet often and never hot: ${c.wetDays} wet days, warmest month ${c.warmest.toFixed(1)} °C. ${caps >= 5 ? 'They are fruiting now.' : 'None is fruiting now: it has been too dry, or too cold.'}`;
    if (caps >= 5) {
      elements.push({ kind: 'fungus', on: 'shell', colour: fruit, count: caps, size: fungus === 'shelf' ? 0.085 : 0.065, form: fungus, by: 'wet' });
      if (!grows.some((g) => g.by === 'wet')) grows.push({ by: 'wet', what: 'Fungi fruit on the bone' });
      else grows.find((g) => g.by === 'wet')!.what += '. Fungi fruit on the bone';
    }
    reasons.push({ span: 'Its year', measure: 'Wet days, and the warmest month', figure: `${c.wetDays} days, ${c.warmest.toFixed(1)} °C`, gives: `Wet often and never hot. Fungi have taken hold in the bone, and fruit after rain. ${caps >= 5 ? `${flush > 1 ? 'They are in full flush now' : flush > 0.5 ? 'They are fruiting now' : 'A few are fruiting now'}. ${fungusKind}.` : 'None is fruiting now: it has been too dry, or too cold.'}`, growth: true });
  }

  // steep ground: cups on its ribs, to hold on by
  if (rugged > 0.75 || (rugged > 0.4 && odds(0.4))) {
    elements.push({ kind: 'suckers', on: 'shell', colour: s.accent, tip: s.pale, count: Math.round(24 + 40 * rugged), size: 0.05 });
    reasons.push({ span: 'Its ground', measure: 'Relief about it', figure: `${n0(L!.relief)} m`, gives: 'Steep ground. Cups stand on its ribs, as on the arm of a thing that has to hold on.', growth: true });
    whys.cups = `Steep ground: ${n0(L!.relief)} m of rise and fall about it.`;
  }
  // frost: where the month has been below freezing, icicles hang from its ribs, longer the harder it has frozen
  const frost = w ? clamp(-tempMonth / 12) * (w.temperature < 2 ? 1 : 0.4) : 0;
  if (frost > 0.08) {
    elements.push({ kind: 'drape', on: 'shell', colour: '#dcebf5', tip: '#ffffff', count: Math.round(60 + 200 * frost), size: 0.1 + 0.16 * frost, thick: 0.07 });
    reasons.push({ span: recent, measure: 'Mean temperature', figure: `${tempMonth.toFixed(1)} °C`, gives: 'A month below freezing. Icicles hang from the undersides of its ribs.', growth: true });
    whys.ice = `A month below freezing: ${tempMonth.toFixed(1)} °C.`;
  }
  // a dry place after rain: it is in bloom. Its hairs are doubled, and carry a bead each
  const bloom = !!w && c.rain < 400 && w.week > Math.max(2, usual * 0.6);
  if (bloom) reasons.push({ span: recent, measure: 'Rain in the last week', figure: `${w!.week.toFixed(1)} mm`, gives: 'Rain, where there is almost never rain. It is in bloom: its hairs are doubled, and each carries a bead.', growth: true });
  // no two bodies carry the same number of anything, or at the same size
  if (free) for (const e of elements) if (e.kind !== 'mist') { e.count = Math.max(4, Math.round(e.count * within(0.6, 1.45))); e.size *= within(0.82, 1.28); }
  if (bloom) for (const e of elements) if (e.kind === 'cilia') { e.count = Math.round(e.count * 2); e.bead = true; }

  // --- by hand: more or fewer of what reaches out from it, and arms. What it is given still grows and draws in by its place's readings ---
  const tally = () => ({
    hairs: elements.filter((e) => e.kind === 'cilia').reduce((n, e) => n + e.count, 0),
    vines: elements.filter((e) => e.kind === 'vines').reduce((n, e) => n + e.count, 0),
    threads: elements.filter((e) => e.kind === 'drape' && !e.thick).reduce((n, e) => n + e.count, 0),
    arms: elements.filter((e) => e.kind === 'arms').reduce((n, e) => n + e.count, 0),
  });
  const gave = tally();
  const of = (k: GrowthKey) => elements.filter((e) => growthOf(e) === k), sum = (all: Element[]) => all.reduce((n, e) => n + e.count, 0);
  const placed = new Map(GROWTHS.map((g) => { const mine = of(g.key); return [g.key, { n: sum(mine), by: (mine[0] ? mine[0].by ?? 'always' : null) as Grown['gave'] }] as const; }));
  // Its arms. A body made by the method that has the sea about it trails arms in the swell, as a jelly does: tendrils,
  // long and fine and lit along their length; or, where its ground is steep and it has to hold on, tentacles with cups.
  // How many is its ground's: the more sea about it, the more. How far out they are, and how wide they sway, is this
  // hour's swell, or what stands in for it where no wave height is read (see `seaBy`); and they are never drawn in
  // further than about two thirds of their length, so that a shore's body is known by them in a flat sea too. (A
  // body made before has arms only where a maker gave it some, of the kind its life grows.)
  // And one by a river, with no sea about it, may trail a few in the river (see `sign.river`): fewer than a shore's and
  // shorter, more of them for a greater river; and how far out they are, and how wide they sway, is how the river stands
  // between its least and its most of the last thirty days. They are never drawn in further than half their length.
  const trails = !!sign?.arms || (!!kin && place.after === 'medusa'), wades = !trails && !!sign?.river;
  const armsGiven = trails ? Math.max(3, Math.round(4 + 8 * sea + 3 * (pd.arms - 0.5))) : wades ? Math.max(2, Math.round(2 + 1.5 * clamp(Math.log10(flow! / RIVER) / 2) + 2.4 * pd.rivers)) : 0;
  const armKind: ArmKind = hand?.arm ?? (trails || wades ? (rugged > 0.4 ? 'tentacle' : 'tendril') : ARM_OF[inner]);
  /** its river and its week, as figures; and how many bodies in ten trail arms in a river in a week like this one */
  const riverSays = flow === null || !w ? '' : `${flow >= 100 ? n0(flow) : flow.toFixed(1)} m³/s, ${w.week.toFixed(0)} mm`, riverTen = Math.round(riverOdds * 10);
  const armName = ARMS[armKind].name.toLowerCase();
  {
    const grow = hand?.grow ?? {}, g = (k: keyof Grow) => clamp(grow[k] ?? 0, -1, 1);
    // (to the left, fewer, down to none; to the right, up to two and a half times as many, and longer)
    const more = (x: number) => (x < 0 ? 1 + x : 1 + 1.5 * x), longer = (x: number) => (x < 0 ? 1 + 0.4 * x : 1 + 0.5 * x);
    const said: string[] = [];
    const hairs = g('hairs');
    if (hairs) { for (const e of elements) if (e.kind === 'cilia') { e.count = Math.round(e.count * more(hairs)); e.size *= longer(hairs); } said.push(`hairs ${hairs > 0 ? '+' : '−'}${Math.abs(hairs).toFixed(2)}`); }
    // Vines: more of them, and heavier. A vine is out as far as the warmth or the light it grows by has brought it, and
    // in a cold month that is hardly out of its pore; so what a maker adds by hand is held part of the way out whatever
    // the reading, or there would be nothing to see for it. The rest of its way it still grows by the reading.
    const vines = g('vines'), has = elements.find((e) => e.kind === 'vines');
    if (vines) {
      if (has) {
        has.count = vines > 0 ? Math.max(Math.round(has.count * more(vines)), has.count + Math.round(8 * vines)) : Math.round(has.count * more(vines));
        if (vines > 0) { has.size *= 1 + 0.45 * vines; has.least = 0.55 * vines; }
      } else if (vines > 0) { elements.push({ kind: 'vines', on: inner === 'core' ? 'core' : 'wall', colour: L ? leafDeep : s.accent, tip: s.second, count: Math.round(2 + 10 * vines), size: 0.024 * (1 + 0.45 * vines), least: 0.55 * vines, by: inner === 'core' ? 'light' : 'warm' }); grows.push({ by: inner === 'core' ? 'light' : 'warm', what: 'Vines grow out through its pores and over its ribs' }); }
      said.push(`vines ${vines > 0 ? '+' : '−'}${Math.abs(vines).toFixed(2)}`);
    }
    const threads = g('threads'), hung = elements.find((e) => e.kind === 'drape' && !e.thick);
    if (threads) {
      if (hung) { hung.count = Math.round(hung.count * more(threads)); hung.size *= longer(threads); }
      else if (threads > 0 && inner !== 'mantle') { elements.push({ kind: 'drape', on: 'shell', colour: L ? leaf : s.accent, tip: s.pale, count: Math.round(280 * threads), size: 0.22 + 0.14 * threads, by: 'damp' }); grows.push({ by: 'damp', what: 'The threads that hang from its ribs lengthen' }); }
      said.push(`threads ${threads > 0 ? '+' : '−'}${Math.abs(threads).toFixed(2)}`);
    }
    // Arms: rooted in its soft body, they reach out through its skeleton. How many is one weight; how long and how thick
    // are two more, each about what its kind of arm is, and none of the three moves another. Its kind is its life's
    // (muscle grows tentacles, jelly tendrils) unless a maker names one.
    // (what its place gave may be added to, up to two and a half times as many, or taken from, down to none; where it
    // gave none, a maker adds from nothing)
    const armsBy = g('arms'), arms = Math.max(0, armsBy);
    const armsNow = inner === 'none' ? 0 : armsGiven > 0 ? (armsBy < 0 ? Math.round(armsGiven * (1 + armsBy)) : Math.max(Math.round(armsGiven * (1 + 1.5 * armsBy)), armsGiven + Math.round(8 * armsBy))) : Math.round(arms > 0 ? 2 + 16 * arms : 0);
    if (armsNow > 0) {
      const by: By = trails ? seaBy : wades ? 'flow' : inner === 'chambers' ? 'wet' : inner === 'strands' ? 'damp' : inner === 'mantle' ? 'wind' : inner === 'core' ? 'light' : 'moon';
      // (how long each kind is, and how thick where it leaves the body, as parts of the body's size)
      const [long, thick] = armKind === 'tendril' ? [2.1, 0.011] : armKind === 'tentacle' ? [1.45, 0.078] : [1, 0.062];
      // (no two bodies of a shore trail them at one length)
      const length = long * (trails ? 0.85 + 0.3 * pd.armLong : wades ? 0.8 * (0.85 + 0.3 * pd.armLong) : 1) * Math.exp(0.8 * g('armLong')), girth = thick * Math.exp(1.1 * g('armThick'));
      // (a tendril is pale and clear, and lit in the body's far colour; a tentacle is of the body's own; a club is the far colour, tipped)
      const [colour, tip] = armKind === 'tendril' ? [s.pale, s.accent] : armKind === 'tentacle' ? [s.tints[0], s.second] : [s.accent, s.second];
      // (A core lies deep inside its skeleton. On a body made by the method its arms are rooted where they look out through
      // the most open cells, and are as long as this from the first bone they pass: see `Element.past`. One made before
      // it keeps its arms as they were, their length counted from the core.)
      elements.push({ kind: 'arms', arm: armKind, on: inner === 'chambers' ? 'crowns' : inner === 'strands' ? 'nodes' : inner === 'mantle' ? 'edge' : 'core', colour, tip, count: armsNow, size: length, thick: girth, least: trails ? 0.6 : wades ? 0.5 : 0.35, by, ...((ruled || back) && inner === 'core' ? { past: true } : {}) });
      grows.push({ by, what: trails ? `Its ${armName} reach further out through its skeleton, and sway wider` : wades ? `Its ${armName} reach further out into the river, and sway wider` : `Its ${armName} reach out through its skeleton` });
      if (wades) reasons.push({ span: recent, measure: 'The river nearest it, and the rain of its week', figure: riverSays, gives: `A river runs by it, and not a brook: the line is ${RIVER} m³/s, as a mean over the last thirty days. A body by a river, with no sea about it, may trail arms in the river, and the wetter its week the likelier: one in ten in a dry week, seven in ten in a soaking one, and ${riverTen} in ten in a week like this. This is one of them: ${armsGiven} ${armName}, ${armKind === 'tendril' ? 'long and fine, and lit along their length' : armKind === 'tentacle' ? 'muscle, curled at their ends, with two rows of cups' : 'fingers that end in a knob'}${hand?.arm ? ' (their kind was named by hand)' : rugged > 0.4 ? `. Its ground is steep (${n0(L!.relief)} m of rise and fall), and it has to hold on in the current: so they are tentacles and not tendrils` : ''}. Fewer than a shore's body trails, and shorter; the greater the river, the more. How the river stands between its least and its most of the month says how far out they are and how wide they sway: about half out at its lowest, all the way at its highest.${atLine(flow!, RIVER, 1.5) ? ' Its river stands close to the line for this: bodies from here fall on either side of it.' : ''}` });
      if (trails) reasons.push({ span: 'Its ground', measure: 'Sea about it, for its arms', figure: pct(sea), gives: `Sea about it. It trails ${armsGiven} ${ARMS[armKind].name.toLowerCase()} in its sea, as a jelly does: ${armKind === 'tendril' ? 'long and fine, and lit along their length' : armKind === 'tentacle' ? 'muscle, curled at their ends, with two rows of cups' : 'fingers that end in a knob'}${hand?.arm ? ' (their kind was named by hand)' : rugged > 0.4 ? `. Its ground is steep (${n0(L!.relief)} m of rise and fall), and it has to hold on: so they are tentacles and not tendrils` : ''}. The more sea about a place, the more of them. ${by === 'swell' ? 'This hour’s swell says how far out they are and how wide they sway: about two thirds out in a flat sea, all the way in waves of 4 m' : by === 'tide' ? 'No wave height is read off its shore, so the tide there says how far out they are and how wide they sway: all the way while the sea comes in fast, about two thirds out while it goes out fast' : 'Neither waves nor tide are read off its shore, so the wind over its water, which is what raises a sea, says how far out they are and how wide they sway: about two thirds out in still air, all the way in a wind of 40 km/h'}. Only a body from a shore has them.${atLine(sea, 0.15, 0.04) ? ' Its place stands close to the line for this: bodies from here fall on either side of it.' : ''}` });
      if (trails || wades ? armsBy !== 0 || g('armLong') !== 0 || g('armThick') !== 0 : true) said.push(`${ARMS[armKind].name.toLowerCase()} ${trails || wades ? `${armsBy < 0 ? '−' : '+'}${Math.abs(armsBy).toFixed(2)}` : arms.toFixed(2)}${g('armLong') ? `, length ${g('armLong') > 0 ? '+' : '−'}${Math.abs(g('armLong')).toFixed(2)}` : ''}${g('armThick') ? `, thickness ${g('armThick') > 0 ? '+' : '−'}${Math.abs(g('armThick')).toFixed(2)}` : ''}`);
    }
    else if (armsGiven > 0 && inner !== 'none') {
      said.push(`${ARMS[armKind].name.toLowerCase()} taken away`);
      reasons.push(wades ? { span: recent, measure: 'The river nearest it, and the rain of its week', figure: riverSays, gives: `A river runs by it, in a wet week. Its place gave it ${armsGiven} ${armName} to trail in the river. They were taken away by hand.` } : { span: 'Its ground', measure: 'Sea about it, for its arms', figure: pct(sea), gives: `Sea about it. Its place gave it ${armsGiven} ${armName} to trail in its sea. They were taken away by hand.` });
    }
    // (a body by a river that trails nothing in it says so: this is one of the many that do not)
    if (sign && !trails && !wades && inner !== 'none' && flow !== null && near(flow, RIVER, 1.5, pd.riverLine) && !near(sea, 0.15, 0.04, pd.arm)) reasons.push({ span: recent, measure: 'The river nearest it, and the rain of its week', figure: riverSays, gives: `A river runs by it, and not a brook: the line is ${RIVER} m³/s, as a mean over the last thirty days. A body by a river may trail arms in the river, and the wetter its week the likelier: one in ten in a dry week, seven in ten in a soaking one, and ${riverTen} in ten in a week like this. This one trails none.` });
    for (let i = elements.length - 1; i >= 0; i--) if (elements[i].kind !== 'mist' && elements[i].count < 1) elements.splice(i, 1);
    if (said.length > 0) reasons.push({ span: 'By hand', measure: 'What reaches out from it', figure: said.join(', '), gives: `More or fewer of each than its place gave, by hand.${armsNow > 0 && (!(trails || wades) || hand?.arm) ? ` Its arms are ${ARMS[armKind].name.toLowerCase()}${hand?.arm ? ', by hand' : `: the kind a body with ${LIVES[inner]} grows`}.` : ''} They still grow and draw in by its place's readings, and by whatever its tendrils are tied to; what was added by hand is never drawn back to nothing.` });
  }
  // --- by hand again: each kind of thing that grows on it may be taken away altogether, thinned or thickened, shortened or
  // lengthened, and given another reading to grow by. Each of these is its own, and moves nothing else on the body ---
  const asked = hand?.growths ?? {};
  {
    const more = (x: number) => (x < 0 ? 1 + x : 1 + 1.5 * x), signed = (x: number) => `${x > 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;
    const said: string[] = [];
    for (const kind of GROWTHS) {
      const g = asked[kind.key];
      if (!g) continue;
      const many = clamp(g.many ?? 0, -1, 1), long = clamp(g.long ?? 0, -1, 1);
      let mine = of(kind.key);
      // (mushrooms may be given to a body whose place fruits none: caps on stalks, held part of the way out whatever the ground's water)
      if (kind.key === 'fungi' && mine.length === 0 && many > 0 && !g.off) {
        const e: Element = { kind: 'fungus', on: 'shell', colour: fruit, count: Math.round(6 + 60 * many), size: 0.065, form: 'cap', least: 0.6, by: 'wet' };
        elements.push(e); mine = [e];
        grows.push({ by: 'wet', what: 'The fungi given to it by hand fruit on the bone' });
      } else if (many) for (const e of mine) e.count = Math.round(e.count * more(many));
      // (a vine is as long as it has grown: kept short, it is never let out past a part of its way; held out, never drawn back past one)
      if (long) for (const e of mine) {
        if (e.kind === 'vines') { if (long < 0) e.most = 1 + 0.8 * long; else e.least = Math.max(e.least ?? 0, 0.8 * long); }
        else e.size *= Math.exp(0.7 * long);
      }
      if (g.by && mine.length > 0) {
        const was = mine[0].by;
        for (const e of mine) { if (g.by === 'always') delete e.by; else e.by = g.by; }
        if (was !== (g.by === 'always' ? undefined : g.by)) {
          const told = was ? grows.find((x) => x.by === was) : undefined;
          if (told) told.what += ` (its ${kind.many} were given another reading by hand)`;
          if (g.by !== 'always') grows.push({ by: g.by, what: `Its ${kind.many} grow, by hand` });
        }
      }
      if (g.off) for (const e of mine) e.count = 0;
      if (g.off && mine.length > 0) said.push(`${kind.many} taken away`);
      else if (mine.length > 0 && (many || long || g.by)) said.push(`${kind.many}${many ? `, how many ${signed(many)}` : ''}${long ? `, ${kind.long ? kind.long.name.toLowerCase() : 'length'} ${signed(long)}` : ''}${g.by ? `, ${g.by === 'always' ? 'always full grown' : `growing by ${g.by}`}` : ''}`);
    }
    for (let i = elements.length - 1; i >= 0; i--) if (elements[i].kind !== 'mist' && elements[i].count < 1) elements.splice(i, 1);
    if (said.length > 0) reasons.push({ span: 'By hand', measure: 'What grows on it', figure: said.join('; '), gives: 'Each kind of thing its place grew on it was kept, thinned, lengthened or taken away by hand. Nothing else about the body turns on these.', growth: true });
  }
  const grown: Grown[] = GROWTHS.map((kind) => {
    const mine = of(kind.key), was = placed.get(kind.key)!;
    return { key: kind.key, given: was.n, now: sum(mine), gave: was.by, by: mine[0] ? mine[0].by ?? 'always' : null, off: !!asked[kind.key]?.off, why: whys[kind.key] ?? '' };
  });
  const reaching = (() => { const now = tally(); return { hairs: { given: gave.hairs, now: now.hairs }, vines: { given: gave.vines, now: now.vines }, threads: { given: gave.threads, now: now.threads }, arms: { given: armsGiven, now: now.arms } }; })();
  // --- its sheets: thin films of its own tissue, held out past its skeleton (see membranes.ts). They are the last thing
  // added to it, and no chance is drawn for them: so everything else on the body is as it was without them. A film is
  // the pale of the colour across the wheel from its life, washed nearly to grey; its edge and its pearls are near white;
  // and on inked bone its beads are black glass, as the beads of that bone are ---
  // (a medusa's are held out in its water: its swell moves them, or its tide, and no wind reaches them)
  const afloat = !!kin && build === kin && place.after === 'medusa';
  // --- by hand: its wings. Shorter or longer; and fewer or more spikes to each (veins, on a sail). Neither touches the
  // other, nor anything else on the body. How its sheets move is told to them, and changes nothing about how they are made ---
  const asks = hand?.wings ?? {}, longer = clamp(asks.long ?? 0, -1, 1), rayAsk = clamp(asks.rays ?? 0, -1, 1), drawn = Math.pow(2, longer * (longer < 0 ? 1.1 : 0.7)), sheeted = !!hung && inner !== 'none', framed = sheeted && !!(build.wall?.crests || leant?.framed);
  let wings: Creature['wings'], rayed = 1;
  if (recipe.wings) {
    const given = recipe.veins ?? 5, now = clamp(Math.round(given * Math.pow(2, 0.8 * rayAsk)), 3, 9);
    if (longer) recipe.span = (recipe.span ?? 1.5) * drawn;
    if (now !== given) recipe.veins = now;
    wings = { kind: 'sails', soft: false, hung: false, count: recipe.wings, given, now };
  }
  if (recipe.crests) {
    // (the frames a sheet is hung on are not made longer with it: they keep to the body, and the sheet goes on from them)
    const given = recipe.fingers ?? 9, now = clamp(Math.round(given * Math.pow(2, 0.9 * rayAsk)), 3, framed ? 11 : 18);
    if (longer && !framed) recipe.crest = (recipe.crest ?? 1) * drawn;
    if (now !== given) { recipe.fingers = now; rayed = now / given; }
    wings = { kind: 'fans', soft: false, hung: framed, count: recipe.crests, given, now };
  }
  if (sheeted && hung) {
    if (longer) hung = { ...hung, size: hung.size * drawn };
    if (!framed) rayed = Math.pow(2, 0.9 * rayAsk);
    wings = { kind: 'sheets', soft: true, hung: framed, count: hung.count, given: framed ? wings!.given : 4, now: framed ? wings!.now : clamp(Math.round(4 * rayed), 3, 9), ripplesBy: afloat ? (seaBy === 'wind' ? 'swell' : seaBy) : 'wind' };
  }
  // (what of their movement was asked, with whatever was put back as it was left out)
  const moves = (() => { const out: Moves<By> = {}; for (const { key } of MOVES) { const m = asks.moves?.[key], much = clamp(m?.much ?? 0, -1, 1); if (m && (Math.abs(much) > 0.02 || m.by)) out[key] = { ...(Math.abs(much) > 0.02 ? { much } : {}), ...(m.by ? { by: m.by } : {}) }; } return wings?.soft && Object.keys(out).length ? out : null; })();
  if (wings && (longer || rayAsk || moves)) {
    const told = [...(longer ? [`length ${longer > 0 ? '+' : '−'}${Math.abs(longer).toFixed(2)}`] : []), ...(wings.now !== wings.given ? [`${wings.now} ${wings.kind === 'sails' ? 'veins' : 'spikes'} to each, from ${wings.given}`] : []),
      ...(moves ? MOVES.filter((m) => moves[m.key]).map((m) => { const x = moves[m.key]!; return `${m.name.toLowerCase()}${x.much ? ` ${x.much > 0 ? '+' : '−'}${Math.abs(x.much).toFixed(2)}` : ''}${x.by ? ` ← ${x.by === 'always' ? 'steady' : GROWS_BY.find((b) => b.id === x.by)!.name.toLowerCase()}` : ''}`; }) : [])];
    if (told.length) reasons.push({ span: 'By hand', measure: 'Its wings', figure: told.join('; '), gives: `${wings.kind === 'sheets' ? 'Its sheets were' : wings.kind === 'fans' ? 'Its fans were' : 'Its sails were'} changed by hand${moves ? ', and so was how they move' : ''}. Nothing else about the body turns on it.` });
    for (const m of MOVES) { const by = moves?.[m.key]?.by; if (by && by !== 'always') { const g = grows.find((x) => x.by === by), what = m.key === 'pace' ? 'Its sheets move quicker' : m.key === 'sway' ? 'Its sheets fold further over' : 'Ripples run deeper along its sheets'; if (g) g.what += `. ${what}`; else grows.push({ by, what }); } }
  }
  if (hung && inner !== 'none') {
    // (hung from the rims of its fans or frames where its build has them, and any more than those let out through its
    // wall; on a net all of them are let out through the wall, whatever fans are stood on it by hand: so the one weight
    // never moves what the other made)
    elements.push({ kind: 'membranes', on: build.wall?.crests || leant?.framed ? 'edge' : 'wall', colour: css(lch(0.76, 0.025 + 0.04 * clamp(strength), hue + 172)), tip: css(lch(0.95, 0.012, hue + 62)), count: hung.count, size: hung.size, slack: hung.slack, pores: hung.pores, rows: hung.rows, ...(hung.dark || made?.bone === 'ink' ? { band: '#15161b' } : {}), ...(afloat ? { by: seaBy === 'wind' ? 'swell' as By : seaBy, least: SHEETS_OUT } : {}), ...(rayed !== 1 ? { rays: rayed } : {}), ...(moves ? { moves } : {}) });
    const told = grows.find((g) => g.by === 'damp'), what = 'Its sheets hold a fold longer before they let it go';
    if (told) told.what += `. ${what}`; else grows.push({ by: 'damp', what });
    // (unless a maker gave their ripples another reading, or took them away)
    if (afloat && !moves?.ripple?.by && (moves?.ripple?.much ?? 0) > -0.98) {
      const by: By = seaBy === 'wind' ? 'swell' : seaBy, sea_ = grows.find((g) => g.by === by), ripples = 'Slow ripples run out along its sheets';
      if (sea_) sea_.what += `. ${ripples}`; else grows.push({ by, what: ripples });
      reasons.push({ span: 'This hour', measure: by === 'tide' ? 'The tide at its place' : 'The swell at its place', figure: w && typeof (by === 'tide' ? w.seaTrend : w.waves) === 'number' ? (by === 'tide' ? `${Math.abs(w.seaTrend!).toFixed(2)} m/h` : `${w.waves!.toFixed(1)} m`) : 'not read', gives: 'Its sheets are held out in water, and not in air. They are moved by its sea: slow ripples run out along them, deeper the more the water is moving. No wind reaches them, and they are not carried to one side.' });
    }
    reasons.push({ span: days, measure: 'Mean humidity', figure: `${humid.toFixed(0)}%`, gives: 'At each beat a fold is sent out along its sheets, from where they are held to their free edge. Damp air holds a sheet curled, and dry air lets it go.' });
  }
  // its hairs: beaded where the sea is about it, banded where the year swings hard, ringed where it is wet most days
  for (const e of elements) if (e.kind === 'cilia') {
    if (sea > 0.15 && e.on === 'shell') e.bead = true;
    if (season > 0.6) e.band = s.second;
    if (c.wetDays > 200) e.ringed = true;
  }
  if (season > 0.6 && elements.some((e) => e.kind === 'cilia')) reasons.push({ span: 'Its year', measure: 'Warmest month against coldest', figure: `${c.warmest.toFixed(1)} °C, ${c.coldest.toFixed(1)} °C`, gives: 'A year that swings hard. Its hairs carry a band below the tip.', growth: true });
  // its tissue: clear jelly with the sea about it, packed cells under closed forest, banded where the year swings hard; otherwise its kind's own
  // (For a body made by the method four more are read, so that no body is left the meat of its kind for want of a
  // reading: ringed spots between the tropics, muscle on steep ground, a net of walls on dry bare ground, vessels where
  // it is wet most weeks; and packed cells where none of them holds. The first that holds is the likeliest; where
  // more than one holds, some bodies wear another.)
  type Dressed = { skin: NonNullable<Look['skin']>; span: Span; measure: string; figure: string; gives: string };
  const skins: Dressed[] = [];
  if (sea > 0.4) skins.push({ skin: 'jelly', span: 'Its ground', measure: 'Sea about it', figure: pct(sea), gives: 'Sea on most sides. Its tissue is clear jelly, with specks adrift in it.' });
  if (canopy > 0.6) skins.push({ skin: 'cells', span: 'Its ground', measure: 'Under trees', figure: `${L!.tree}%`, gives: 'Closed forest. Its tissue is packed cells, each with its nucleus, as a leaf is.' });
  if (season > 0.75) skins.push({ skin: 'banded', span: 'Its year', measure: 'Warmest month against coldest', figure: `${c.warmest.toFixed(1)} °C, ${c.coldest.toFixed(1)} °C`, gives: 'A year that swings hard. Its tissue is banded, a band laid down with each turn of it.' });
  if (ruled) {
    if (Math.abs(place.lat) < 23.5) skins.push({ skin: 'spotted', span: 'Its ground', measure: 'Latitude', figure: `${Math.abs(place.lat).toFixed(1)}° ${place.lat < 0 ? 'S' : 'N'}`, gives: 'Between the tropics, where the sun passes overhead. Its tissue keeps its pigment in ringed spots, as a sea slug does.' });
    if (rugged > 0.4) skins.push({ skin: 'muscle', span: 'Its ground', measure: 'Rise and fall within 13 km', figure: `${n0(L!.relief)} m`, gives: 'Steep ground, where a body has to hold on. Its tissue is muscle, with its grain running the length of it.' });
    if (bare > 0.3 || c.rain < 300) skins.push({ skin: 'network', span: 'Its ground', measure: 'Bare ground, and rain in the year', figure: `${L?.bare ?? 0}%, ${n0(c.rain)} mm`, gives: 'Dry bare ground. Its tissue is a clear membrane of large cells, and what is seen of it is the net of their walls, as mud dries into plates.' });
    if (c.wetDays >= 100) skins.push({ skin: 'veined', span: 'Its year', measure: 'Wet days', figure: `${c.wetDays} days`, gives: 'Wet most weeks of its year. Vessels stand on its tissue and carry light along it, as water runs in rills.' });
    // (and where none of these holds, it is what grows on open ground)
    if (skins.length === 0) skins.push({ skin: 'cells', span: 'Its ground', measure: 'Under grass and scrub', figure: `${L?.growth ?? 0}%`, gives: 'Open ground under grass and scrub, with none of what marks other places: no sea, no closed forest, no steep or bare ground, no rain most weeks. Its tissue is packed cells, each with its nucleus, as a blade of grass is.' });
  }
  // (a palette of clear colours: where its place gives it no tissue of its own, or half the time where it does, its tissue is clear jelly)
  if (pal?.clear && coloured && !skins.some((k) => k.skin === 'jelly') && (skins.length === 0 || rd.clear < 0.5)) skins.unshift({ skin: 'jelly', span: 'By chance', measure: 'Its palette, for its tissue', figure: pal.name, gives: 'The colours of this palette are clear ones. Its tissue is clear jelly, with specks adrift in it.' });
  const dressed = inner === 'ferro' || skins.length === 0 ? null : !ruled || skins.length === 1 || pd.skin < 0.6 ? skins[0] : skins[1 + Math.min(skins.length - 2, Math.floor(pd.skinOther * (skins.length - 1)))];
  const skin: Look['skin'] = dressed?.skin;
  if (dressed) reasons.push({ span: dressed.span, measure: dressed.measure, figure: dressed.figure, gives: dressed === skins[0] ? dressed.gives : `${dressed.gives} More than one kind of tissue holds for its place: this body, by chance, has this one.` });

  // (A mantle wears a broad band toward its lip. A soft one's is its far colour, which stops short of the colours of
  // flesh; one in the first bodies' colours keeps the colour across the wheel from its own.)
  const look: Look = inner === 'mantle' ? { tints: [s.tints[0], s.tints[2], gentle ? s.tints[3] : s.accent, s.second], elements }
    : inner === 'core' ? { tints: [css(gentle ? lch(0.62, 0.06 + 0.1 * strength, hue) : lch(0.38, 0.05 + 0.13 * strength, hue)), s.pale], elements }
    : inner === 'ferro' ? { tints: [s.deep, s.accent], blob: s.deep, elements }
    : { tints: s.tints, core: s.deep, gel: s.pale, elements };
  if (made) { look.bone = made.bone; look.boneTint = boneTint; }
  if (skin) look.skin = skin;
  if (gentle) look.soft = true;
  // --- the surface of its skeleton: its finish, moved by hand, by a reading, or by both. At nothing it is the finish as it is ---
  const byFace = (k: keyof Surface) => clamp(hand?.surface?.[k] ?? 0, -1, 1);
  // (a reading puts it somewhere between its two ends, and the hand moves it on from there toward one of them: all the way, at the hand's most)
  const face = (k: keyof Surface) => clamp(2 * movedTo(at(k) ?? 0.5, byFace(k)) - 1, -1, 1);
  const surface: Surface = { polish: face('polish'), clear: face('clear'), glass: face('glass'), slime: face('slime'), wet: face('wet'), colour: face('colour') };
  if (Object.values(surface).some((v) => Math.abs(v) > 0.004)) look.surface = surface;
  // (the colour its bone takes: a hue named by hand; or its finish's own; or, where its finish takes none, the pale colour across the wheel from its life)
  const ownHue = typeof hand?.boneHue === 'number';
  if (ownHue) look.boneTint = css(lch(0.8, 0.11, ((hand!.boneHue! % 360) + 360) % 360));
  // (given more colour, what it takes has more colour in it, by degrees from its finish's own: that colour deepened; or, where
  // the finish takes none, or one that is itself a cream or a straw, the pale colour across the wheel from its life, which is
  // the one its finish's own was chosen to sit near. Bone is ivory to begin with and is never let go dark: a cream deepened
  // as far as bone may go is still all but ivory, and would show nothing)
  const ownTint = made && boneTint ? toLch(parseInt(boneTint.slice(1), 16)) : null;
  const ivoryish = !ownTint || ownTint[1] < 0.05 || (ownTint[2] > 75 && ownTint[2] < 115 && ownTint[1] < 0.09);
  // (a colour within sixty degrees of ivory's own would show as little as the cream does, and is moved out to sixty from it, on the side it lies)
  const clearOfIvory = (h: number) => { const d = ((h - 96 + 540) % 360) - 180; return Math.abs(d) >= 60 ? h : (96 + (d < 0 ? -60 : 60) + 360) % 360; };
  if (!ownHue && surface.colour > 0) {
    const to: [number, number, number] = ivoryish ? [0.82, 0.12, clearOfIvory((hue + 150) % 360)] : [Math.min(ownTint![0], 0.84), Math.max(ownTint![1], 0.12), ownTint![2]];
    const from = ownTint ?? [to[0], 0.03, to[2]], k = surface.colour, rad = Math.PI / 180;
    const A = from[1] * Math.cos(from[2] * rad) * (1 - k) + to[1] * Math.cos(to[2] * rad) * k, B = from[1] * Math.sin(from[2] * rad) * (1 - k) + to[1] * Math.sin(to[2] * rad) * k;
    look.boneTint = css(lch(from[0] + (to[0] - from[0]) * k, Math.hypot(A, B), ((Math.atan2(B, A) / rad) + 360) % 360));
  }
  {
    const said = (Object.keys(surface) as (keyof Surface)[]).filter((k) => Math.abs(byFace(k)) > 0.02).map((k) => `${ATTRS.find((a) => a.id === k)!.name.toLowerCase()} ${byFace(k) > 0 ? '+' : '−'}${Math.abs(byFace(k)).toFixed(2)}`);
    if (ownHue) said.push(`colour ${Math.round(hand!.boneHue!)}° (${hueName(hand!.boneHue!)})`);
    if (said.length > 0) reasons.push({ span: 'By hand', measure: 'The surface of its skeleton', figure: said.join(', '), gives: `Laid over what its skeleton is made of${made ? ` (${FINISHES[made.bone].label.toLowerCase()})` : ''}: each is that finish moved a part of the way, and none moves another. Bone stays pale whatever colour it is given.` });
  }

  // --- what moves what: every attribute, the reading it is moved by, how far, and what that comes to ---
  const F = recipe.form, across = (F.stretch[0] + F.stretch[2]) / 2;
  const fixed = !!build.form.coil || !!F.coil || (build.form.twist === 0 && build.form.bend !== undefined), noSpines = build.wall?.spikes !== undefined;
  // (a wound tube's turns are never nearer than the tube is thick, as the skeleton's former has it: one wound as close as that is no shorter for being drawn out less)
  const close = !!F.coil && F.stretch[1] / F.coil <= (Math.max(F.stretch[0], F.stretch[2]) * 1.19 * (1 + 0.5 * Math.abs(F.fold) + F.bump) * 1.05 + 0.06) / 0.72;
  const drives: Drive[] = ATTRS.map((a) => {
    const t = ties.find((x) => x.attr === a.id);
    // (its place's own rule for a body built as this one is: a wall with a thickness of its own is moved by no month, and so on)
    const deaf = a.id === 'hue' && byHue ? 'Its hue was set by hand (Inner body, Its hue). No reading moves it while that stands.'
      : a.id === 'spines' && noSpines ? 'Its wall carries no fine spines for a reading to move. Thorns stand on any wall: Skeleton, Thorny.'
      : a.id === 'lean' && fixed ? 'Its build is turned by its own winding or stands square, and no reading moves that.' : undefined;
    const rule = deaf || (a.id === 'thickness' && ownRib) ? null : ruleOf(a, inner);
    const from = t ? (source(t.from) ? t.from : '') : rule?.from ?? '', much = t ? (from ? clamp(t.much, -1, 1) : 0) : rule?.much ?? 0;
    const read = source(from), level = read ? read.level(place, W) : null, pos = stands(level, much);
    const by = a.layer === 'surface' ? byFace(a.id as keyof Surface) : a.hand ? n(a.hand as keyof NonNullable<Hand['nudge']>) : 0;
    const word = (v: number) => (v < 0.3 ? a.less : v > 0.7 ? a.more : `Between ${a.less.toLowerCase()} and ${a.more.toLowerCase()}`);
    // (a wound body's length is the tube it is wound from: how far that is drawn out is said, and not how tall the coil stands)
    const gives = a.id === 'height' ? (F.coil ? `Its tube is drawn out ${(F.stretch[1] / across).toFixed(1)} times as far along the winding as across it${by < -0.02 && close ? '. Its turns lie as close as its tube allows: drawn out less, it stands the same. There is nothing here for less height to act on' : ''}` : `${(F.stretch[1] / across).toFixed(2)} times as tall as it is broad`)
      : a.id === 'width' ? (F.coil ? `Its tube is ${(across / F.stretch[1]).toFixed(2)} times as far across as it is drawn out along the winding` : `${(across / F.stretch[1]).toFixed(2)} times as broad as it is tall`)
      : a.id === 'thickness' ? `Ribs ${(recipe.rib * 100).toFixed(1)} hundredths of its size thick`
      : a.id === 'spines' ? (recipe.needles && !recipe.spikes ? `A needle stands on ${(recipe.needles * 100).toFixed(0)}% of its junctions` : `${(recipe.spikes * 100).toFixed(0)}% of its junctions drawn out into spines${recipe.needles ? `, and a needle stands on ${(recipe.needles * 100).toFixed(0)}%` : ''}`)
      : a.id === 'lean' ? (Math.abs(F.twist) + 3 * Math.abs(F.bend) < 0.25 ? 'Nearly straight' : Math.abs(F.twist) + 3 * Math.abs(F.bend) < 0.9 ? 'Turned a little along its length' : 'Turned along its length, and leaning')
      : a.id === 'size' ? `${scale.toFixed(2)} of the full size`
      : a.id === 'hue' ? `${cap(hueName(hue))}, ${Math.round(hue)}° round the wheel`
      : a.id === 'depth' ? (strength > 1.005 ? `Colours ${((strength - 1) * 100).toFixed(0)}% deeper than the dampest place gives` : strength < 0.195 ? 'Colours washed nearly to grey: paler than the driest place gives' : `Colours at ${(strength * 100).toFixed(0)}% of their full strength`)
      : (() => {
        const k = a.id as keyof Surface, v = surface[k], f0: Finish = FINISHES[made?.bone ?? 'raw'];
        // (the colour it takes is said with it)
        const takes = k !== 'colour' ? '' : ownHue ? ` Its colour was named by hand: ${hueName(hand!.boneHue!)}, ${Math.round(hand!.boneHue!)}° round the wheel.` : v > 0.02 && look.boneTint ? ` It takes ${hueName(toLch(parseInt(look.boneTint.slice(1), 16))[2])}.` : '';
        if (Math.abs(v) < 0.02) return `As its finish is${made ? ` (${FINISHES[made.bone].label.toLowerCase()})` : ''}.${takes}`;
        // (a weight with nothing to act on says so)
        const nothing = v > 0 ? '' : k === 'clear' ? (f0.clear <= 0 && !f0.thin ? ' This finish is solid already: there is nothing in it to close.' : '')
          : k === 'glass' ? (f0.clear <= 0 && !f0.thin && surface.clear <= 0.02 ? ' This finish is solid already: it holds all the pigment it can, and there is nothing here for more of it to do.' : '')
          : k === 'slime' ? (!f0.dew ? ' There is no slime on this finish to clean off.' : '')
          : k === 'wet' ? ' No finish is wet of itself: drier only evens its colour from end to end.'
          : k === 'colour' ? (!f0.tint || f0.stain <= 0 ? ' This finish takes no colour: there is none to take out.' : ivoryish && !ownHue ? ' The colour this finish takes here is all but ivory already.' : '')
          : f0.coat <= 0 && f0.rough >= 0.7 ? ' This finish is nearly matte already.' : '';
        return `${word(0.5 + 0.5 * v)}: ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)} from what its finish is.${nothing}${takes}`;
      })();
    return { attr: a.id, from, much, rule: !t, own: rule, figure: read ? read.figure(place, W) : null, level, at: pos, with: movedTo(pos, by), hand: by, gives, ...(deaf ? { deaf } : {}) };
  });
  {
    const said = ties.map((t) => { const a = ATTRS.find((x) => x.id === t.attr), from = source(t.from); return a ? `${a.name.toLowerCase()} ← ${from ? `${from.name.toLowerCase()}, weight ${t.much > 0 ? '+' : '−'}${Math.abs(t.much).toFixed(2)}` : 'no reading'}` : ''; }).filter(Boolean);
    if (said.length > 0) reasons.push({ span: 'By hand', measure: 'Readings given to its attributes', figure: said.join('; '), gives: 'Each of these attributes is moved by the reading it was given, in place of its place’s own rule: it stands at the middle of its span when the reading is at its middle, and is carried toward one end as the reading rises, by as much of the span as its weight says. See Layers.' });
  }
  const spans: Span[] = ['By hand', 'Last thirty days', 'Last two days', 'Its ground', 'Its year', 'By chance'];
  reasons.sort((a, b) => spans.indexOf(a.span) - spans.indexOf(b.span));
  // (what a maker may name here: the shapes and the walls its kind of body has)
  const ids = (part: boolean) => builds.filter((b) => !!b.id && (b.part === 'wall') === part).map((b) => b.id!);
  return {
    recipe, inner, look, scale, life, live, reasons, grows, build: build.id ?? '', says: build.says, ...(build.cross ? { cross: build.cross } : {}),
    thrown: thrown.id ?? 'plain', shapes: ids(false), walls: ids(true), deaf, ...(unfit ? { unfit } : {}), reach: reaching, arm: armKind, ...(trails ? { armsIn: 'sea' as const } : wades ? { armsIn: 'river' as const } : {}),
    drives, growths: grown, ...(wings ? { wings } : {}),
    ...(pal && coloured ? { palette: { id: pal.id, name: pal.name, says: pal.says, hand: !!handPal, own: ownPal, odds: odds_ } } : {}),
    ...(kin && build === kin ? { after: place.after } : {}),
  };
}

// (how a place stands this hour, as levels for its body to grow by, is in signals/weather.ts: the public pages need it without the rest of this)
export { levelsAt } from '../signals/weather';
