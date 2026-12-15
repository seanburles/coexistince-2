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
// Nothing here is drawn from chance but the seed, which only settles where the cells fall:
// two bodies from one place are siblings, not strangers.

import type { Recipe } from '../body/shell';
import { scheme, css, lch } from '../body/colour';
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

export type Span = 'This hour' | 'Last two days' | 'Last thirty days' | 'Its ground' | 'Its year';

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
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 9973; };
const HUES: [number, string][] = [[20, 'rose'], [50, 'coral'], [85, 'amber'], [130, 'gold-green'], [200, 'teal'], [255, 'blue'], [290, 'blue-violet'], [325, 'violet'], [350, 'magenta'], [361, 'rose']];
const hueName = (h: number) => HUES.find(([to]) => h < to)![1];
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

/**
 * A body for a place. `w` is the weather as it has just been; left out (it could not be
 * had), the year's own means stand in for it, and the body says so.
 */
export function creature(place: Place, turn = 0, w: Weather | null = null): Creature {
  const c = place.climate, live = w !== null;
  const reasons: Reason[] = [], grows: Creature['grows'] = [];
  const usual = c.rain / 12;
  // what the last thirty days and the last two have been; the year's means where they are not known
  const rainMonth = w ? w.rainMonth : usual, tempMonth = w ? w.temperatureMonth : c.temperature;
  const humid = w ? w.humidityDays : c.humidity, wind = w ? w.windDays : c.wind;
  const recent: Span = live ? 'Last thirty days' : 'Its year', days: Span = live ? 'Last two days' : 'Its year';

  // --- its year: what kind of body it is ---
  const wetYear = clamp(Math.log(c.rain / 60) / Math.log(60));
  const season = clamp((c.warmest - c.coldest) / 40), swing = clamp((c.longestDay - c.shortestDay) / 24), snowy = clamp(c.snow / 230);
  const inner: Inner = c.coldest < -5 ? 'core' : c.rain < 700 ? 'strands' : c.wind >= 17 ? 'mantle' : 'chambers';
  const life = { core: 'a core with vines', strands: 'capillary strands', mantle: 'a mantle', chambers: 'pressure chambers', none: '' }[inner];
  reasons.push(
    inner === 'core' ? { span: 'Its year', measure: 'Coldest month', figure: `${c.coldest.toFixed(1)} °C`, gives: 'Too cold to live against the wall. A second wall stands inside the first, and the life is drawn into a core between them.' }
    : inner === 'strands' ? { span: 'Its year', measure: 'Rain in the year', figure: `${n0(c.rain)} mm`, gives: 'Too little water to fill chambers. The life is thin strands that carry what there is from arm to arm.' }
    : inner === 'mantle' ? { span: 'Its year', measure: 'Mean wind of the year', figure: `${c.wind.toFixed(1)} km/h`, gives: 'Wind enough to move a body. The life is one thin mantle, open along a seam, that a gust can send a wave through.' }
    : { span: 'Its year', measure: 'Rain in the year', figure: `${n0(c.rain)} mm`, gives: 'Water enough to hold under pressure. The life is bladders pressed together, which fill and come out at the ports.' },
  );
  const cells = Math.round((95 + 115 * wetYear) * (inner === 'core' ? 0.72 : 1));
  const lobes = inner === 'strands' ? 3 + Math.round(2 * season) : inner === 'chambers' ? 3 + Math.round(3 * season) : 0;
  const fold = inner === 'strands' ? 0.5 + 0.12 * season : inner === 'chambers' ? 0.2 + 0.2 * season : 0;
  reasons.push({ span: 'Its year', measure: 'Warmest month less coldest', figure: `${(c.warmest - c.coldest).toFixed(1)} °C`, gives: lobes ? `${lobes} ${inner === 'strands' ? 'arms' : 'folds'} round the body, ${season > 0.5 ? 'deep, for a year that swings widely' : 'shallow, for a year that is much the same throughout'}, and ${cells} cells in its wall.` : `${cells} cells in its wall, on a surface ${season > 0.5 ? 'much' : 'a little'} marked by the turn of the year.` });

  // --- last thirty days: size, spines, hue ---
  // (the month's rain, taken as if it fell all year: 60 mm a year is none, 3,600 mm is all, each doubling counting the same)
  const share = rainMonth / Math.max(4, usual);
  const wetNow = clamp(Math.log(Math.max(1, rainMonth * 12) / 60) / Math.log(60));
  const scale = 0.66 + 0.5 * wetNow;
  const ports = inner === 'chambers' ? Math.max(1, Math.round(1 + 3 * wetNow)) : 0;
  const dry = 1 - wetNow;
  const rib = 0.019 + 0.011 * dry;
  const spikes = clamp((inner === 'core' ? 0.12 : 0.03) + 0.26 * Math.pow(dry, 1.5) + 0.08 * snowy, 0, 0.4);
  const reach = 0.3 + 0.17 * dry;
  reasons.push({
    span: recent, measure: live ? 'Rain' : 'Rain in a usual month', figure: `${n0(rainMonth)} mm`,
    gives: `${live ? `${share < 0.5 ? 'A lean month' : share > 1.5 ? 'A lush month' : 'A usual month'}, ${share.toFixed(1)} of what a month here brings. ` : ''}The body stands ${scale.toFixed(2)} of the full size${ports ? ` with ${ports} port${ports > 1 ? 's' : ''}` : ''}. ${dry > 0.5 ? `Its ribs are thick, and ${(spikes * 100).toFixed(0)}% of its junctions are drawn out into spines.` : `Its ribs are fine, and only ${(spikes * 100).toFixed(0)}% of its junctions carry spines.`}`,
  });
  const warm = clamp((tempMonth + 5) / 35);
  const hue = (250 + 165 * warm) % 360;
  reasons.push({
    span: recent, measure: 'Mean temperature', figure: `${tempMonth.toFixed(1)} °C`,
    gives: `Its hue: ${hueName(hue)}, ${Math.round(hue)}° round the wheel that runs from blue in the cold through violet and rose to amber in the heat.${live && Math.abs(tempMonth - c.temperature) > 4 ? ` The year's mean is ${c.temperature.toFixed(1)} °C: in another season it is another colour.` : ''}`,
  });

  // --- last two days: lean and colour strength ---
  const windy = clamp((wind - 4) / 22), damp = clamp((humid - 20) / 72);
  const twist = 0.1 + 0.85 * windy, bend = 0.22 * windy;
  reasons.push({ span: days, measure: 'Mean wind', figure: `${wind.toFixed(1)} km/h`, gives: windy > 0.5 ? 'Windy days. The whole body is turned along its length and leans, as a tree does on a headland.' : windy > 0.2 ? 'A light wind. The body is turned a little along its length.' : 'Still days. The body stands nearly straight.' });
  const strength = 0.3 + 0.7 * damp;
  const s = scheme(hue, strength);
  reasons.push({ span: days, measure: 'Mean humidity', figure: `${humid.toFixed(0)}%`, gives: damp > 0.6 ? 'Damp air. Its colours are saturated.' : damp > 0.3 ? 'Middling air. Its colours are neither dusty nor full.' : 'Dry air. Its colours are dusty.' });

  // --- its ground: how it is built ---
  const L = place.land;
  // (seventy parts in a hundred under trees is closed forest; 1,800 m of rise and fall in 13 km is high mountain)
  const canopy = L ? clamp((L.tree ?? 0) / 70) : 0, rugged = L ? clamp(L.relief / 1800) : 0, sea = L ? clamp(L.sea) : 0, bare = L ? clamp(((L.bare ?? 0) - 30) / 60) : 0;
  const green = L ? clamp(L.greenNow / 0.85) : 0.5;
  // what grows on it is as green as the land was when the satellite last passed: olive when lean, full green when lush
  const leaf = css(lch(0.62, 0.04 + 0.11 * green, 112 + 38 * green)), leafDeep = css(lch(0.45, 0.04 + 0.1 * green, 118 + 38 * green));
  if (L) {
    if (canopy > 0.3) reasons.push({ span: 'Its ground', measure: 'Under trees', figure: `${L.tree}%`, gives: `${canopy > 0.7 ? 'Forest' : 'Broken woodland'}. The body stands tall on roots: its spines gather at its base, its cells are finer toward its top, vines leave through its pores, and threads hang from the undersides of its ribs.` });
    if (rugged > 0.35) reasons.push({ span: 'Its ground', measure: 'Rise and fall within 13 km', figure: `${n0(L.relief)} m`, gives: `${rugged > 0.7 ? 'High mountain' : 'Hill country'}. Its surface is thrown up unevenly${canopy > rugged ? '' : ', and its spines gather at its top, as peaks'}.` });
    if (sea > 0.15) reasons.push({ span: 'Its ground', measure: 'Sea about it', figure: `${(sea * 100).toFixed(0)}%`, gives: 'More water than land. It is opened at one end, with finer cells and lighter ribs, as coral is, and polyps stand on its ribs.' });
    if (bare > 0.3) reasons.push({ span: 'Its ground', measure: 'Bare ground', figure: `${L.bare}%`, gives: 'Little grows here. Its ribs are planed broad and flat, and its cells are fewer and larger.' });
    if (L.greenAt) reasons.push({ span: 'Its ground', measure: `Greenness, ${new Date(L.greenAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`, figure: L.greenNow.toFixed(2), gives: `${canopy > 0.3 ? 'The colour of its vines and threads' : 'The colour of what grows on it'}: ${green > 0.7 ? 'full green' : green > 0.4 ? 'a quiet green' : 'a dry olive'}. Through the year it ran from ${L.leanest.toFixed(2)} to ${L.greenest.toFixed(2)}.` });
  }

  // --- its year again: where the cells crowd, and an open end under a sun that does not set ---
  const grade = clamp((swing - 0.25) * 0.9 + 0.35 * canopy, -0.3, 0.7) * (inner === 'mantle' ? -1 : 1);
  const open = inner === 'mantle' ? 0.2 : inner === 'core' ? 0 : 0.2 * sea;
  reasons.push({ span: 'Its year', measure: 'Shortest and longest day', figure: `${c.shortestDay.toFixed(1)} h, ${c.longestDay.toFixed(1)} h`, gives: swing > 0.6 ? 'From no day at all to no night. The cells crowd hard toward one end of the body.' : swing > 0.2 ? 'The days swing through the year, and the cells crowd toward one end of the body.' : 'Days of nearly one length all year. The cells are spread evenly.' });

  const tall = 1 + 0.3 * canopy;
  const form = {
    chambers: { stretch: [1, (0.86 + 0.2 * windy) * tall, 1] as [number, number, number], taper: -0.12 * canopy },
    strands: { stretch: [1, 0.5 + 0.12 * windy, 1] as [number, number, number], taper: 0 },
    mantle: { stretch: [0.64, 1.5, 0.48] as [number, number, number], taper: -0.3 },
    core: { stretch: [1, (0.94 + 0.2 * windy) * tall, 1] as [number, number, number], taper: 0.1 * windy },
    none: { stretch: [1, 1, 1] as [number, number, number], taper: 0 },
  }[inner];
  const recipe: Recipe = {
    seed: hash(place.id) + turn * 101,
    cells: Math.round(cells * (1 + 0.3 * sea) * (1 - 0.22 * bare)), grade, rib: rib * (1 - 0.2 * sea), flat: 1.8 + 0.3 * damp + 0.6 * bare, web: 0.6 + 0.15 * damp + 0.2 * canopy,
    inner: inner === 'core' ? 0.66 : inner === 'mantle' ? 0.82 : 0,
    // a forest's body has roots to stand on whatever the weather; a mountain's has peaks
    ports, spikes: Math.max(spikes, 0.11 * canopy, 0.09 * rugged), reach: reach + 0.16 * canopy + 0.1 * rugged,
    crown: clamp(rugged - 1.1 * canopy, -1, 1),
    form: { ...form, lobes, fold, bump: 0.06 + 0.05 * season + 0.07 * rugged, twist: inner === 'core' ? twist * 0.4 : twist, bend, open },
    res: 256,
  };

  // --- the smaller things, each grown by this hour ---
  const elements: Element[] = [];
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
    elements.push({ kind: 'fungus', on: 'shell', colour: fruit, count: Math.round(20 + c.wetDays / 4), size: 0.065, by: 'wet' });
    if (!grows.some((g) => g.by === 'wet')) grows.push({ by: 'wet', what: 'Fungi fruit on the bone' });
    else grows.find((g) => g.by === 'wet')!.what += '. Fungi fruit on the bone';
    reasons.push({ span: 'Its year', measure: 'Wet days, and the warmest month', figure: `${c.wetDays} days, ${c.warmest.toFixed(1)} °C`, gives: 'Wet often and never hot. Fungi have taken hold in patches on the bone.' });
  }

  const look: Look = inner === 'mantle' ? { tints: [s.tints[0], s.tints[2], s.accent, s.second], elements }
    : inner === 'core' ? { tints: [css(lch(0.38, 0.05 + 0.13 * strength, hue)), s.pale], elements }
    : { tints: s.tints, core: s.deep, gel: s.pale, elements };
  const order: Span[] = ['Last thirty days', 'Last two days', 'Its ground', 'Its year'];
  reasons.sort((a, b) => order.indexOf(a.span) - order.indexOf(b.span));
  return { recipe, inner, look, scale, life, live, reasons, grows };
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
