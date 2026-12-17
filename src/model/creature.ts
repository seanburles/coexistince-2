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

import type { Form, Recipe } from '../body/shell';
import { rng } from '../body/rng';
import { scheme, css, lch, toLch } from '../body/colour';
import { FINISHES, type FinishName } from '../body/bone';
import type { By, Element, Inner, Levels, Look } from '../stage/stage';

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
}

export type Span = 'This hour' | 'Last two days' | 'Last thirty days' | 'Its ground' | 'Its year' | 'By chance';

export interface Reason {
  /** which clock it was read on, what was measured, the figure, and what it did to the body */
  span: Span;
  measure: string;
  figure: string;
  gives: string;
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
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 9973; };
const HUES: [number, string][] = [[20, 'rose'], [50, 'coral'], [85, 'amber'], [130, 'gold-green'], [200, 'teal'], [255, 'blue'], [290, 'blue-violet'], [325, 'violet'], [350, 'magenta'], [361, 'rose']];
const hueName = (h: number) => HUES.find(([to]) => h < to)![1];
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

/**
 * A body for a place. `turn` is which of the bodies the place could make this one is: 0 is
 * the plain one, and any other number is a body of its own, the same whenever it is asked
 * for again. `w` is the weather as it has just been; left out (it could not be had), the
 * year's own means stand in for it, and the body says so.
 */
export function creature(place: Place, turn = 0, w: Weather | null = null): Creature {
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

  const windy = clamp((wind - 4) / 22), damp = clamp((humid - 20) / 72);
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
  const inner = kind(c.coldest + shift(3), about(c.rain, 0.2), c.wind + shift(2.5));
  const crossed = inner !== kind(c.coldest, c.rain, c.wind);
  const life = { core: 'a core with vines', ferro: 'a ferrofluid', strands: 'capillary strands', mantle: 'a mantle', chambers: 'pressure chambers', none: '' }[inner];
  reasons.push(
    inner === 'ferro' ? { span: 'Its ground', measure: 'Rain in the year, on bare ground', figure: `${n0(c.rain)} mm, ${place.land!.bare}% bare`, gives: 'Almost no water, and bare mineral ground. The life is a black fluid with iron in it, which stands up in spines toward whatever pulls at it.' }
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
  type Build = { /** a name for it, where a page may ask for one of this build */ id?: string; weight: number; says: string; loaded: string; form: Partial<Form>; stretch?: [number, number, number]; thorns?: number; /** how much of its kind's folding it keeps: armour does not crease deep */ crease?: number; wall?: Partial<Recipe> };
  const high = L ? clamp(L.height / 2200) : 0;
  // (the builds that came later draw their chances from a run of their own, so the ones before them are built as they were)
  const more = rng(hash(place.id) * 6151 + turn * 7727), span = (lo: number, hi: number) => lo + (hi - lo) * more();
  const builds: Build[] = inner === 'strands' ? [
    { weight: 1.3, says: '', loaded: '', form: {} },
    { weight: 0.5 + sea, says: 'a dome, its arms hanging from it as scallops', loaded: 'Sea about a place makes that likelier.', form: { taper: -within(0.3, 0.45) }, stretch: [1, within(1.6, 2), 1] },
    { weight: 0.7, says: 'a clover of fat lobes', loaded: '', form: { lobes: 2 + Math.floor(rand() * 2), fold: within(0.58, 0.66) }, stretch: [1, within(1.15, 1.45), 1] },
    { weight: 0.5 + rugged, says: 'a wheel of many short arms', loaded: 'Steep ground makes that likelier.', form: { lobes: 6 + Math.floor(rand() * 2), fold: within(0.4, 0.48) } },
    { weight: 0.5 + windy, says: 'a boat, longer one way than the other and bent along its keel', loaded: 'Wind makes that likelier.', form: { bend: within(0.25, 0.4) }, stretch: [1, 1, within(0.55, 0.7)] },
  ] : inner === 'mantle' ? [
    { weight: 1.3, says: '', loaded: '', form: {} },
    { weight: 0.6 + windy, says: 'a sleeve, open at both ends', loaded: 'Wind makes that likelier.', form: { base: within(0.14, 0.2), taper: -0.1 } },
    { weight: 0.7, says: 'a sickle, bent along its length', loaded: '', form: { bend: within(0.4, 0.6) } },
    { weight: 0.7, says: 'a bulb, broad below and drawn to a neck', loaded: '', form: { waist: -within(0.15, 0.25), waistAt: -0.3, taper: -within(0.38, 0.5) }, stretch: [1.2, 0.85, 1.25] },
    { weight: 0.5 + windy, says: 'wrung along its length, as a cloth is', loaded: 'Wind makes that likelier.', form: { twist: within(1.7, 2.5) } },
  ] : [
    { weight: 1.2, says: '', loaded: '', form: {} },
    { weight: 0.35 + 1.5 * windYear, says: 'a spindle, drawn out to a point at each end', loaded: 'A windy year makes that likelier.', form: { dimple: -within(0.45, 0.75) }, stretch: [0.8, within(1.35, 1.6), 0.8] },
    { weight: 0.35 + 1.6 * rugged, says: 'a star, with limbs standing out from it every way', loaded: 'Steep ground makes that likelier.', form: { arms: 3 + Math.floor(rand() * 5), armReach: within(0.5, 0.9), armSharp: within(3.5, 9) } },
    { weight: 0.3 + 1.4 * bare, says: 'a disc, pressed flat, with a belt round it', loaded: 'Bare ground makes that likelier.', form: { dimple: within(0.25, 0.5), waist: -within(0.1, 0.2) }, stretch: [1.15, within(0.5, 0.62), 1.15] },
    ...(inner === 'core' ? [] : [{ weight: 0.25 + 1.8 * sea, says: 'a cup, wide and open at one end', loaded: 'Sea about a place makes that likelier.', form: { taper: within(0.3, 0.45), open: within(0.2, 0.3), dimple: 0.15 } }]),
    { weight: 0.35 + 1.3 * season, says: 'a gourd, drawn in at a waist', loaded: 'A year in two unlike halves makes that likelier.', form: { waist: within(0.38, 0.58), waistAt: within(-0.35, 0.35) }, stretch: [0.95, within(1.3, 1.5), 0.95] },
    { weight: 0.3 + 1.3 * clamp(c.wetDays / 220), says: 'a string of beads', loaded: 'Rain that comes in many spells makes that likelier.', form: { beads: 2 + Math.floor(rand() * 3), bead: within(0.22, 0.36) }, stretch: [0.85, within(1.35, 1.7), 0.85] },
    { weight: 0.3 + 1.2 * windy, says: 'a crescent, bent along its length', loaded: 'Wind makes that likelier.', form: { bend: within(0.38, 0.6), taper: within(-0.15, 0.15) }, stretch: [0.9, 1.35, 0.9] },
    { weight: 0.4 + 0.9 * swing, says: 'a screw: its folds wind round it as they run', loaded: 'Days that swing through the year make that likelier.', form: { lobes: 2 + Math.floor(rand() * 3), fold: within(0.3, 0.42), spiral: within(2.5, 4.5), twist: within(0.6, 1.2) } },
    { weight: 0.45, says: 'a lump, no two sides of it alike', loaded: '', form: { bump: within(0.28, 0.4), arms: 2 + Math.floor(rand() * 2), armReach: within(0.25, 0.4), armSharp: within(2, 3) } },
    { weight: 0.55, says: 'lopsided: swollen on one side and drawn in on the other', loaded: '', form: { lop: within(0.4, 0.7), bend: within(0.1, 0.25) } },
    { weight: 0.4 + 1.4 * high, says: 'a horn: a tube wound part of the way round on itself, narrow at one end and wide at the other', loaded: 'High ground makes that likelier.', form: { coil: within(1.3, 2.5), coilGrow: within(0.12, 0.26), coilRise: rand() < 0.4 ? within(0.4, 1) : 0, lobes: 0, twist: within(0.2, 0.9), open: within(0.1, 0.18) }, stretch: [0.4, 1.4, 0.4], thorns: 0.1 },
    { weight: 0.3 + 1.5 * sea, says: 'a spire: a tube wound more than once round, each turn standing clear of the last', loaded: 'Sea about a place makes that likelier.', form: { coil: within(3.3, 5), coilGrow: within(0.04, 0.12), coilRise: within(1.22, 1.6), lobes: 0, twist: within(0, 0.5), open: within(0.08, 0.14) }, stretch: [0.36, 1.4, 0.36], thorns: 0.08 },
    { weight: 0.3 + 1.3 * bare, says: 'an urchin: a small net with one straight needle standing from nearly every junction of it, a few of them very long', loaded: 'Bare ground makes that likelier.', form: { lobes: 0, fold: 0, open: 0, taper: 0, twist: 0, bend: 0 }, stretch: [0.52, 0.52, 0.52], wall: { needles: within(0.6, 0.9), spikes: 0, reach: within(1.2, 1.7), cells: 56 + Math.floor(rand() * 30), inner: 0, order: 0 } },
    { weight: 0.3 + 1.2 * windYear, says: 'hooped: not a net but rings round its length, no two standing alike, held by a rail that winds along it and runs out into a tail', loaded: 'A windy year makes that likelier.', form: { lobes: 0, fold: 0, open: 0, sway: within(0.2, 0.45), taper: -within(0.15, 0.4) }, stretch: [0.6, within(1.4, 1.6), 0.6], wall: { plan: 'hoops', rows: 8 + Math.floor(rand() * 6), rails: 1 + Math.floor(rand() * 2), rib: within(0.022, 0.03), flat: within(1.6, 2.6), spikes: 0, reach: within(0.35, 0.6), ports: 0, inner: 0 } },
    { weight: 0.3 + 1.1 * sea, says: 'slatted: close ribs round it between a few rails that run its length, a row of slots between each two rails', loaded: 'Sea about a place makes that likelier.', form: { open: within(0.12, 0.2) }, wall: { plan: 'slats', rows: 26 + Math.floor(rand() * 8), rails: 5 + Math.floor(rand() * 4), rib: 0.016, flat: 2.4, web: 0.3, spikes: 0, ports: 0, inner: 0 } },
    // armour, and shells: each built by a rule that something living builds by
    { weight: 0.3 + 1.2 * (1 - wetYear), id: 'plated', says: 'plated: not a net but plates, one to a cell, each raised to a boss at its middle, with a seam between it and the next and a tie under every place where three meet', loaded: 'A dry year makes that likelier.', form: { open: 0 }, crease: 0.4, wall: { plan: 'plates', cells: 32 + Math.floor(more() * 30), rib: span(0.02, 0.025), web: 0.4, gap: span(0.08, 0.13), spikes: 0, ports: 0, inner: 0, ...(more() < 0.35 ? { needles: span(0.3, 0.65), reach: span(0.5, 0.9) } : {}) } },
    { weight: 0.3 + 1.3 * canopy, id: 'scaled', says: 'scaled, as a cone is: its scales stand a golden angle apart, which lays them in two sets of spirals that cross, and the counts of the two sets are always neighbours in the Fibonacci numbers. Each scale lies over the ones behind it', loaded: 'Trees about a place make that likelier.', form: { lobes: 0, fold: 0, open: 0, taper: -span(0.1, 0.3) }, stretch: [0.82, span(1.2, 1.45), 0.82], wall: { plan: 'scales', cells: [55, 89, 89, 144][Math.floor(more() * 4)], rib: span(0.02, 0.024), web: 0.45, spikes: 0, ports: 0, inner: 0 } },
    { weight: 0.3 + 1.2 * season, id: 'banded', says: 'banded, as a woodlouse is: arched bands over its back from end to end, each lapping the one behind it, held by a keel and a rail down either flank. Its belly is open', loaded: 'A year in unlike seasons makes that likelier.', form: { lobes: 0, fold: 0, open: 0, bend: span(0.15, 0.4), taper: -span(0.05, 0.3) }, stretch: [0.78, span(1.3, 1.5), 0.78], wall: { plan: 'bands', rows: 7 + Math.floor(more() * 6), cover: span(0.62, 0.8), rib: span(0.022, 0.026), web: 0.45, spikes: 0, ports: 0, inner: 0, reach: span(0.3, 0.5) } },
    (() => {
      // (each turn is wider than the last by the golden ratio twice over, or near it: 2.6 times)
      const wider = 2.618034 * span(0.96, 1.08);
      return { weight: 0.3 + 1.2 * sea, id: 'coil', says: `a chambered coil, as a nautilus is: a tube wound flat on itself, each turn ${wider.toFixed(1)} times as wide as the last (the golden ratio, twice over, is 2.6), its narrow part walled off into chambers and its mouth left whole`, loaded: 'Sea about a place makes that likelier.', form: { coil: span(4.4, 5.4), coilGrow: Math.log(wider) / (2 * Math.PI), coilRise: 0, lobes: 0, twist: 0, open: span(0.1, 0.15) }, stretch: [0.28, 1.4, 0.3] as [number, number, number], thorns: 0.08, wall: { septa: 9 + Math.floor(more() * 8), cells: 150 + Math.floor(more() * 70), ports: 0, inner: 0, order: 0 } };
    })(),
    { weight: 0.3 + 1.1 * clamp((tempMonth + 5) / 35), id: 'winged', says: 'winged: veined sails stand from a slim body, each a golden angle round from the last and none the mirror of another. Their cells are smaller toward the tip, as a dragonfly’s are', loaded: 'A warm month makes that likelier.', form: { lobes: 0, fold: 0, open: 0 }, stretch: [0.5, span(1.15, 1.35), 0.5], wall: { wings: 3 + Math.floor(more() * 3), span: span(1.3, 1.8), cells: 50 + Math.floor(more() * 30), inner: 0, order: 0 } },
    // and four more, each by a rule of its own
    (() => {
      const starts = more() < 0.4 ? 1 + Math.floor(more() * 2) : 0;
      return { weight: 0.3 + 1.1 * damp, id: 'bladed', says: `bladed: a cage of thin fins standing on edge round it, ${starts === 2 ? 'two of them wound side by side the whole length' : starts ? 'one fin wound the whole length' : 'ring after ring, all leaning one way'}, closer together toward one end. Two wires wound opposite ways run over their tips and a keel under them, so each is held in three places`, loaded: 'Damp air makes that likelier.', form: { lobes: 0, fold: 0, open: 0, twist: 0, dimple: -span(0.25, 0.45), bend: span(0.08, 0.3) }, stretch: [0.5, span(1.3, 1.5), 0.5] as [number, number, number], wall: { plan: 'blades' as const, rows: 15 + Math.floor(more() * 8), helix: starts, rib: 0.022, web: 0.45, reach: span(0.13, 0.2), spikes: 0, ports: 0, inner: 0, order: 0 } };
    })(),
    (() => {
      // (each turn is about three times as wide as the last: it goes a little over once round)
      const wider = span(2.8, 3.3);
      return { weight: 0.3 + 1.3 * snowy, id: 'pleated', says: `pleated, as a fan is: a fat tube wound a little over once round, each turn ${wider.toFixed(1)} times as wide as the last, its wall folded into ridges that are deepest on its outer side. Its inner side is open, with a lip that runs up over every fold and down into every valley`, loaded: 'Snow in its year makes that likelier.', form: { coil: span(3.4, 4), coilGrow: Math.log(wider) / (2 * Math.PI), coilRise: 0, lobes: 0, fold: 0, twist: 0, open: 0 }, stretch: [0.3, 1.4, 0.32] as [number, number, number], wall: { plan: 'pleats' as const, rows: 34 + Math.floor(more() * 12), cover: span(0.62, 0.74), rib: 0.022, web: 0.45, spikes: 0, ports: 0, inner: 0, order: 0 } };
    })(),
    (() => {
      const seeds = more() < 0.45 ? 89 : 144;
      return { weight: 0.3 + 1.2 * wetYear, id: 'pillbox', says: `a pillbox, as a diatom is: two lids and a belt between them. Each lid is a lace of ${seeds} cells laid a golden angle apart, as the seeds of a sunflower are, with thirteen ribs sweeping out from a ring at its middle and twenty-one spines round its shoulder. The second lid is the first turned a golden angle, so the two never line up`, loaded: 'A wet year makes that likelier.', form: { lobes: 0, fold: 0, open: 0, twist: 0, bend: 0, taper: 0, bump: 0.02, drum: span(0.4, 0.6) }, stretch: [1.08, span(0.32, 0.4), 1.08] as [number, number, number], wall: { valves: seeds, rib: span(0.018, 0.021), flat: 1.7, web: 0.6, grade: 0, reach: span(0.12, 0.2), spikes: 0, ports: 0, inner: 0, order: 0 } };
    })(),
    { weight: 0.3 + 0.8 * (1 - rugged), id: 'dollar', says: 'a low dome in five like parts, as a sand dollar is: a flower of five petals on its back, each two rows of pores; five slots clean through it between the petals, each with a lip and pillars inside; and a fringe of short spines under its edge. Its back is nearly whole and its sole an open net', loaded: 'Flat ground makes that likelier.', form: { lobes: 5, fold: span(0.03, 0.06), spiral: 0, open: 0, twist: 0, bend: 0, taper: 0, bump: 0.03, sole: span(0.66, 0.76) }, stretch: [1.2, span(0.33, 0.4), 1.2], wall: { petals: 5, cells: 310 + Math.floor(more() * 50), rib: span(0.019, 0.021), flat: 1.7, web: 0.6, grade: 0, reach: span(0.1, 0.16), spikes: 0, ports: 0, inner: 0, order: 0 } },
  ];
  const build = (() => {
    if (!free) return builds[0];
    let at = rand() * builds.reduce((sum, b) => sum + b.weight, 0);
    for (const b of builds) { at -= b.weight; if (at <= 0) return b; }
    return builds[0];
  })();
  const cells = Math.round(about(95 + 115 * wetYear, 0.42) * (inner === 'core' ? 0.72 : 1));
  // (one fold or arm more or less than the year gives, now and then)
  const yearLobes = inner === 'strands' ? 3 + Math.round(2 * season) : inner === 'chambers' ? 3 + Math.round(3 * season) : 0;
  const lobes = build.form.lobes ?? (yearLobes ? Math.max(2, yearLobes + (odds(0.4) ? (rand() < 0.5 ? -1 : 1) : 0)) : 0);
  const fold = build.form.fold ?? (inner === 'strands' ? about(0.5 + 0.12 * season, 0.14) : inner === 'chambers' ? about(0.2 + 0.2 * season, 0.3) : 0) * (build.crease ?? 1);
  reasons.push({ span: 'Its year', measure: 'Warmest month less coldest', figure: `${(c.warmest - c.coldest).toFixed(1)} °C`, gives: lobes ? `${lobes} ${inner === 'strands' ? 'arms' : 'folds'} round the body, ${season > 0.5 ? 'deep, for a year that swings widely' : 'shallow, for a year that is much the same throughout'}, and ${cells} cells in its wall.` : `${cells} cells in its wall, on a surface ${season > 0.5 ? 'much' : 'a little'} marked by the turn of the year.` });

  // --- last thirty days: size, spines, hue ---
  // (the month's rain, taken as if it fell all year: 60 mm a year is none, 3,600 mm is all, each doubling counting the same)
  const share = rainMonth / Math.max(4, usual);
  const wetNow = clamp(Math.log(Math.max(1, rainMonth * 12) / 60) / Math.log(60));
  const scale = about(0.66 + 0.5 * wetNow, 0.07);
  const ports = inner === 'chambers' ? Math.max(1, Math.round(1 + 3 * wetNow) + (odds(0.35) ? (rand() < 0.5 ? -1 : 1) : 0)) : 0;
  const dry = 1 - wetNow;
  const rib = about(0.019 + 0.011 * dry, 0.14);
  const spikes = clamp(((inner === 'core' ? 0.12 : 0.03) + 0.26 * Math.pow(dry, 1.5) + 0.08 * snowy) * (free ? within(0.3, 1.5) : 1), 0, 0.4);
  const reach = about(0.3 + 0.17 * dry, 0.3);
  reasons.push({
    span: recent, measure: live ? 'Rain' : 'Rain in a usual month', figure: `${n0(rainMonth)} mm`,
    gives: `${live ? `${share < 0.5 ? 'A lean month' : share > 1.5 ? 'A lush month' : 'A usual month'}, ${share.toFixed(1)} of what a month here brings. ` : ''}The body stands ${scale.toFixed(2)} of the full size${ports ? ` with ${ports} port${ports > 1 ? 's' : ''}` : ''}. ${dry > 0.5 ? `Its ribs are thick, and ${(spikes * 100).toFixed(0)}% of its junctions are drawn out into spines.` : `Its ribs are fine, and only ${(spikes * 100).toFixed(0)}% of its junctions carry spines.`}`,
  });
  const warm = clamp((tempMonth + 5) / 35);
  const turned = Math.round(shift(22));
  const hue = (250 + 165 * warm + turned + 360) % 360;
  reasons.push({
    span: recent, measure: 'Mean temperature', figure: `${tempMonth.toFixed(1)} °C`,
    gives: `Its hue: ${hueName(hue)}, ${Math.round(hue)}° round the wheel that runs from blue in the cold through violet and rose to amber in the heat.${turned ? ` (${Math.abs(turned)}° of that is this body's own, by chance.)` : ''}${live && Math.abs(tempMonth - c.temperature) > 4 ? ` The year's mean is ${c.temperature.toFixed(1)} °C: in another season it is another colour.` : ''}`,
  });

  // --- last two days: lean and colour strength ---
  const twist = 0.1 + 0.85 * windy + shift(0.3), bend = 0.22 * windy;
  reasons.push({ span: days, measure: 'Mean wind', figure: `${wind.toFixed(1)} km/h`, gives: windy > 0.5 ? 'Windy days. The whole body is turned along its length and leans, as a tree does on a headland.' : windy > 0.2 ? 'A light wind. The body is turned a little along its length.' : 'Still days. The body stands nearly straight.' });
  const strength = clamp(0.3 + 0.7 * damp + shift(0.08), 0.2, 1);
  const s = scheme(hue, strength);
  reasons.push({ span: days, measure: 'Mean humidity', figure: `${humid.toFixed(0)}%`, gives: damp > 0.6 ? 'Damp air. Its colours are saturated.' : damp > 0.3 ? 'Middling air. Its colours are neither dusty nor full.' : 'Dry air. Its colours are dusty.' });

  // --- its ground: how it is built ---
  // what grows on it is as green as the land was when the satellite last passed: olive when lean, full green when lush
  const leaf = css(lch(0.62, 0.04 + 0.11 * green, 112 + 38 * green)), leafDeep = css(lch(0.45, 0.04 + 0.1 * green, 118 + 38 * green));
  if (L) {
    if (canopy > 0.3) reasons.push({ span: 'Its ground', measure: 'Under trees', figure: `${L.tree}%`, gives: `${canopy > 0.7 ? 'Forest' : 'Broken woodland'}. The body stands tall on roots: its spines gather at its base, its cells are finer toward its top, vines leave through its pores, and threads hang from the undersides of its ribs.` });
    if (rugged > 0.35) reasons.push({ span: 'Its ground', measure: 'Rise and fall within 13 km', figure: `${n0(L.relief)} m`, gives: `${rugged > 0.7 ? 'High mountain' : 'Hill country'}. Its surface is thrown up unevenly${canopy > rugged ? '' : ', and its spines gather at its top, as peaks'}.` });
    if (sea > 0.15) reasons.push({ span: 'Its ground', measure: 'Sea about it', figure: `${(sea * 100).toFixed(0)}%`, gives: 'More water than land. It is opened at one end, with finer cells and lighter ribs, as coral is, and polyps stand on its ribs.' });
    if (bare > 0.3) reasons.push({ span: 'Its ground', measure: 'Bare ground', figure: `${L.bare}%`, gives: 'Little grows here. Its ribs are planed broad and flat, and its cells are fewer and larger.' });
    if (L.greenAt) reasons.push({ span: 'Its ground', measure: `Greenness, ${new Date(L.greenAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`, figure: L.greenNow.toFixed(2), gives: `${canopy > 0.3 ? 'The colour of its vines and threads' : 'The colour of what grows on it'}: ${green > 0.7 ? 'full green' : green > 0.4 ? 'a quiet green' : 'a dry olive'}. Through the year it ran from ${L.leanest.toFixed(2)} to ${L.greenest.toFixed(2)}.` });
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
  if (made) reasons.push({ span: made.span, measure: made.measure, figure: made.figure, gives: made.gives });
  // of the colours that finish may take, it takes the one that sits best beside its own life: nearest the pale colour across the wheel from it
  const boneTint = (() => {
    const own = made && (FINISHES[made.bone] as { tint?: string[] }).tint;
    if (!own) return undefined;
    const want = (hue + 150) % 360, away = (t: string) => { const d = Math.abs(toLch(parseInt(t.slice(1), 16))[2] - want) % 360; return Math.min(d, 360 - d); };
    return own.reduce((best, t) => (away(t) < away(best) ? t : best));
  })();

  // --- its year again: where the cells crowd, and an open end under a sun that does not set ---
  const grade = clamp((swing - 0.25) * 0.9 + 0.35 * canopy, -0.3, 0.7) * (inner === 'mantle' ? -1 : 1);
  const open = inner === 'mantle' ? 0.2 : inner === 'core' ? 0 : 0.2 * sea;
  reasons.push({ span: 'Its year', measure: 'Shortest and longest day', figure: `${c.shortestDay.toFixed(1)} h, ${c.longestDay.toFixed(1)} h`, gives: swing > 0.6 ? 'From no day at all to no night. The cells crowd hard toward one end of the body.' : swing > 0.2 ? 'The days swing through the year, and the cells crowd toward one end of the body.' : 'Days of nearly one length all year. The cells are spread evenly.' });

  const tall = 1 + 0.3 * canopy;
  const own = {
    chambers: { stretch: [1, (0.86 + 0.2 * windy) * tall, 1] as [number, number, number], taper: -0.12 * canopy },
    strands: { stretch: [1, 0.5 + 0.12 * windy, 1] as [number, number, number], taper: 0 },
    mantle: { stretch: [0.64, 1.5, 0.48] as [number, number, number], taper: -0.3 },
    core: { stretch: [1, (0.94 + 0.2 * windy) * tall, 1] as [number, number, number], taper: 0.1 * windy },
    ferro: { stretch: [1, 0.92, 1] as [number, number, number], taper: 0 },
    none: { stretch: [1, 1, 1] as [number, number, number], taper: 0 },
  }[inner];
  // its build draws it out or presses it flat, and then no two are the same length and breadth
  const stretch = own.stretch.map((x, k) => about(x * (build.stretch?.[k] ?? 1), 0.13)) as [number, number, number];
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
  if (free) {
    const wall = build.wall?.plan ? '' : order ? 'Its cells stand in turning rows, as the seeds do in a seed head.' : mixed! > 1 ? 'Its cells are very unlike in size: wide windows in one part of the wall and a fine mesh in another.' : mixed! < 0.5 ? 'Its cells are much of a size all over.' : '';
    reasons.push({ span: 'By chance', measure: 'Its build', figure: `no. ${turn}`, gives: `${build.says ? `Of the bodies its place could make, this one is ${build.says}. ${build.loaded}` : 'Of the bodies its place could make, this one has the plain build of its kind.'} ${wall} No reading decided these: another body from here would be built otherwise.`.replace(/\s+/g, ' ').trim() });
  }

  // --- the smaller things, each grown by this hour ---
  const elements: Element[] = [];
  let fungusKind = '';
  const fruit = css(lch(0.58, 0.05 + 0.13 * strength, hue - 55));
  if (inner === 'chambers') {
    elements.push({ kind: 'nuclei', on: 'creases', colour: s.second, count: Math.round(60 + 140 * wetYear), size: 0.032, by: 'wet' });
    grows.push({ by: 'wet', what: 'Nuclei, its stores, come out in the creases, and the chambers press harder' });
    elements.push({ kind: 'cilia', on: 'crowns', colour: s.accent, count: Math.round(80 + 120 * wetYear), size: 0.15, by: 'damp' });
    grows.push({ by: 'damp', what: 'Cilia lengthen on the crowns' });
    if ((c.temperature > 14 && c.rain > 1500) || canopy > 0.3) {
      elements.push({ kind: 'vines', on: 'wall', colour: L ? leafDeep : s.accent, tip: s.second, count: Math.round(3 + 4 * wetYear + 4 * canopy), size: 0.024, by: 'warm' });
      grows.push({ by: 'warm', what: 'Vines grow out through the pores and weave over and under the ribs' });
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
  }
  // threads hang from a forest's body, longer the damper the air
  if (canopy > 0.3 && inner !== 'mantle') {
    elements.push({ kind: 'drape', on: 'shell', colour: leaf, tip: s.pale, count: Math.round(300 * canopy), size: 0.32, by: 'damp' });
    const d = grows.find((g) => g.by === 'damp');
    if (d) d.what += '. The threads that hang from its ribs lengthen'; else grows.push({ by: 'damp', what: 'The threads that hang from its ribs lengthen' });
  }
  // mist is held by any body, in any place, whenever there is mist; and so are dust and smoke
  elements.push({ kind: 'mist', on: 'air', colour: '#dfe9ee', count: 240, size: 0.085, by: 'mist' });
  grows.push({ by: 'mist', what: 'Mist gathers in and about it' });
  elements.push({ kind: 'mist', on: 'air', colour: '#d2a66a', count: 200, size: 0.06, by: 'haze' });
  grows.push({ by: 'haze', what: 'Dust and smoke from its air hang about it' });
  // a body with the sea about it carries polyps on its ribs, which open with the swell; and its stores go by the tide
  if (sea > 0.15) {
    elements.push({ kind: 'cilia', on: 'shell', colour: s.second, tip: s.pale, count: Math.round(120 + 220 * sea), size: 0.11, thick: 0.06, by: 'swell' });
    grows.push({ by: 'swell', what: 'The polyps on its ribs open' });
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
    elements.push({ kind: 'fungus', on: 'shell', colour: fruit, count: Math.round(20 + c.wetDays / 4), size: fungus === 'shelf' ? 0.085 : 0.065, form: fungus, by: 'wet' });
    if (!grows.some((g) => g.by === 'wet')) grows.push({ by: 'wet', what: 'Fungi fruit on the bone' });
    else grows.find((g) => g.by === 'wet')!.what += '. Fungi fruit on the bone';
    reasons.push({ span: 'Its year', measure: 'Wet days, and the warmest month', figure: `${c.wetDays} days, ${c.warmest.toFixed(1)} °C`, gives: `Wet often and never hot. Fungi have taken hold in patches on the bone. ${fungusKind}.` });
  }

  // steep ground: cups on its ribs, to hold on by
  if (rugged > 0.75 || (rugged > 0.4 && odds(0.4))) {
    elements.push({ kind: 'suckers', on: 'shell', colour: s.accent, tip: s.pale, count: Math.round(24 + 40 * rugged), size: 0.05 });
    reasons.push({ span: 'Its ground', measure: 'Relief about it', figure: `${n0(L!.relief)} m`, gives: 'Steep ground. Cups stand on its ribs, as on the arm of a thing that has to hold on.' });
  }
  // no two bodies carry the same number of anything, or at the same size
  if (free) for (const e of elements) if (e.kind !== 'mist') { e.count = Math.max(4, Math.round(e.count * within(0.6, 1.45))); e.size *= within(0.82, 1.28); }
  // its hairs: beaded where the sea is about it, banded where the year swings hard, ringed where it is wet most days
  for (const e of elements) if (e.kind === 'cilia') {
    if (sea > 0.15 && e.on === 'shell') e.bead = true;
    if (season > 0.6) e.band = s.second;
    if (c.wetDays > 200) e.ringed = true;
  }
  if (season > 0.6 && elements.some((e) => e.kind === 'cilia')) reasons.push({ span: 'Its year', measure: 'Warmest month against coldest', figure: `${c.warmest.toFixed(1)} °C, ${c.coldest.toFixed(1)} °C`, gives: 'A year that swings hard. Its hairs carry a band below the tip.' });
  // its tissue: clear jelly with the sea about it, packed cells under closed forest, banded where the year swings hard; otherwise its kind's own
  const skin: Look['skin'] = inner === 'ferro' ? undefined : sea > 0.4 ? 'jelly' : canopy > 0.6 ? 'cells' : season > 0.75 ? 'banded' : undefined;
  if (skin) reasons.push(
    skin === 'jelly' ? { span: 'Its ground', measure: 'Sea about it', figure: pct(sea), gives: 'Sea on most sides. Its tissue is clear jelly, with specks adrift in it.' }
    : skin === 'cells' ? { span: 'Its ground', measure: 'Under trees', figure: `${L!.tree}%`, gives: 'Closed forest. Its tissue is packed cells, each with its nucleus, as a leaf is.' }
    : { span: 'Its year', measure: 'Warmest month against coldest', figure: `${c.warmest.toFixed(1)} °C, ${c.coldest.toFixed(1)} °C`, gives: 'A year that swings hard. Its tissue is banded, a band laid down with each turn of it.' },
  );

  const look: Look = inner === 'mantle' ? { tints: [s.tints[0], s.tints[2], s.accent, s.second], elements }
    : inner === 'core' ? { tints: [css(lch(0.38, 0.05 + 0.13 * strength, hue)), s.pale], elements }
    : inner === 'ferro' ? { tints: [s.deep, s.accent], blob: s.deep, elements }
    : { tints: s.tints, core: s.deep, gel: s.pale, elements };
  if (made) { look.bone = made.bone; look.boneTint = boneTint; }
  if (skin) look.skin = skin;
  const spans: Span[] = ['Last thirty days', 'Last two days', 'Its ground', 'Its year', 'By chance'];
  reasons.sort((a, b) => spans.indexOf(a.span) - spans.indexOf(b.span));
  return { recipe, inner, look, scale, life, live, reasons, grows, build: build.id ?? '' };
}

/**
 * How the place stands this hour, as levels for its body to grow by. Wetness is the water in
 * the soil, by the weather model's own figure. Warmth and light are each read against the
 * place's own year: that is what the year is for.
 */
export function levelsAt(place: Place, w: Weather): Levels {
  const c = place.climate, span = c.longestDay - c.shortestDay;
  const rain = 0.15 * (1 - Math.exp(-w.rain / 2.5));
  return {
    wet: w.soil !== null ? clamp((w.soil - 0.04) / 0.34 + rain) : clamp(1 - Math.exp(-w.week / Math.max(1.5, c.rain / 52)) + rain),
    damp: clamp((w.humidity - 20) / 75),
    wind: clamp(w.wind / 40),
    warm: clamp((w.temperature - c.coldest) / Math.max(4, c.warmest - c.coldest), 0.05, 1),
    light: span < 1 ? 0.7 : clamp((w.daylight - c.shortestDay) / span, 0.05, 1),
    moon: clamp(w.moon),
    mist: clamp(Math.max((12 - w.visibility) / 11, (w.lowCloud / 100) * clamp((w.humidity - 80) / 20) * 0.6)),
    // (four metres of sea is a gale's; half a metre an hour is a fast tide)
    ...(typeof w.waves === 'number' ? { swell: clamp(w.waves / 4, 0.05, 1) } : {}),
    ...(typeof w.seaTrend === 'number' ? { tide: 0.5 + clamp(w.seaTrend / 0.5, -1, 1) / 2 } : {}),
    // (150 µg/m³ of fine particles is hazardous air; 600 of dust is a dust storm)
    ...(typeof w.smoke === 'number' || typeof w.dust === 'number' ? { haze: clamp(Math.sqrt(Math.max((w.smoke ?? 0) / 150, (w.dust ?? 0) / 600))) } : {}),
    ...(typeof w.river === 'number' ? { flow: clamp(w.river) } : {}),
  };
}
