// What kind of body a place gives.
//
// Its year decides what a body from there is like: how large its pores can grow, how full its skin is blown, how tall it climbs,
// whether its points stand up or hang. Its last month, day by day, decides how this one came out (sim.ts). Nothing here is chosen
// for a place by name. Every line is one reading of its year and one thing it does, the same for all of them; and at the climate of
// Yellowstone they come to the body that Grand Prismatic already had.

import { clamp, mix, smooth, type Day, type Habit } from './sim.ts';

/** a day at a place, as it was read. What cannot be read there is left out */
export interface Row { date: string; air: number; snow: number; rain: number; wet: number; sun: number; wind: number; u: number; v: number; ground?: number | null; sea?: number | null; waves?: number | null; /** how far the sea rises and falls with the tide on that day, from its lowest to its highest, in m */ tide?: number | null; river?: number | null; /** how much water the air took, or could have taken had there been any, in mm: the reference evapotranspiration of the FAO, by that day's warmth, light, wind and dampness */ took?: number | null; /** how much water the air held, in per cent of what it could hold: its relative humidity, as the mean of the day */ humid?: number | null; /** how sour the water is, where that is measured day by day */ ph?: number | null; quakes: number; magnitude: number; /** how far off the strongest of them was, in km */ off?: number; /** what the water did there, where that is measured, in its own measure: see water.ts. Null is a day on which nothing was measured */ own?: number | null }
/** a reading over a year: what a tenth of its days lie under, its middle, and what a tenth lie over */
export type Ends = [number, number, number];
/** a place's year */
export interface Year { rain: number; snow: number; temperature: number; warmest: number; coldest: number; longestDay: number; shortestDay: number; /** how much of the ground about it is under trees, and how much is sea, from nothing to one */ tree: number; sea: number; /** the ends its readings move between */ ends: { wind: Ends; sun: Ends; ground: Ends; waves?: Ends | null; /** how high the sea comes up, by its tide and its waves together */ reach?: Ends | null; river?: Ends | null } }
/** what moves the life of a body: the waves where the sea is near, a river where one runs, and the light where there is neither */
export type Drive = 'waves' | 'river' | 'sun';

/** a year, each side of it from nothing to one */
export function climate(y: Year) {
  const rain = clamp(Math.log((y.rain + y.snow + 1) / 80) / Math.log(3600 / 80));
  return { warm: clamp((y.temperature + 5) / 33), rain, dry: 1 - rain, wind: clamp((y.ends.wind[1] - 3) / 15), light: clamp((y.longestDay - y.shortestDay) / 24), swing: clamp((y.warmest - y.coldest) / 40), sea: clamp(y.sea), tree: clamp(y.tree) };
}
export const driveOf = (y: Year): Drive => (y.sea >= 0.3 && y.ends.waves ? 'waves' : y.ends.river && y.ends.river[1] >= 0.1 ? 'river' : 'sun');

export function habitOf(y: Year, seed: number): Habit {
  const c = climate(y);
  return {
    seed,
    // rain lets a pore grow large before it divides; and where summer and winter are far apart, no two pores are alike
    pore: 0.052 + 0.032 * c.rain, unlike: 0.6 + 0.45 * c.swing, close: 1.22, drawn: 1.6 + 0.5 * c.sea,
    // the warmer it is, the sooner points begin again: every nine days of its usual wind in the heat, every twelve in the cold
    run: y.ends.wind[1] * (12.5 - 3.5 * c.warm),
    // wind draws its points out, and dry air leaves them bare needles; damp air curls them
    reach: 1.15 + 0.55 * c.wind + 0.45 * c.dry, bend: 0.8 + 0.8 * c.rain, drift: 0.8, needle: 1 + 1.6 * c.dry,
    // on land it stands on a long point; on the sea it needs none
    tail: 1.9 - 1.2 * c.sea, foot: 1.39,
    // where the air is still and wet it is blown full as a bubble; where it is windy, or dry, its skin is stretched like a tent
    full: 0.15 + 0.9 * (1 - c.wind) * c.rain, tight: 0.10, flare: 1.3 + 1.0 * c.wind,
    // there is most life in it where it is both warm and wet
    mass: 0.55 + 0.75 * c.warm * c.rain + 0.25 * c.sea,
    // among trees it climbs
    climb: 0.5 + 1.6 * c.tree,
    // the cold makes it stout
    root: 0.090 + 0.015 * (1 - c.warm), limb: 0.0150 + 0.0024 * (1 - c.warm),
    // near the equator every day is as long as the last, and its points come one after another; toward the poles the light comes all at once, and so do they
    crowd: Math.round(1.3 * smooth(0.25, 0.95, c.light)),
    // on land its points turn up toward the light; at sea they hang, as those of what floats do
    lean: [112 + 35 * c.sea, 2.9 * (1 - 0.8 * c.sea)], open: [14 + 120 * c.sea, 40 * (1 - c.sea)],
    // it feeds eight points at a time, and no more
    feeds: 8, steady: true,
  };
}

/** How much water the air could have taken on a day, in millimetres. Where that was not reckoned with the rest of the weather it goes by how warm it was and how much light fell: Hargreaves' formula, which is what a farmer waters by where nothing else is known */
export const thirst = (r: Pick<Row, 'air' | 'sun' | 'took'>): number => Math.max(0.05, r.took ?? 0.0135 * Math.max(0, r.air + 17.8) * r.sun / 2.45);
/** How high the sea came up on a day, in metres: half of what lies between low and high water, and the waves on top of that. Nothing where neither is known */
export const reachOf = (r: Pick<Row, 'tide' | 'waves'>): number | null => (typeof r.tide !== 'number' && typeof r.waves !== 'number' ? null : (r.tide ?? 0) / 2 + (r.waves ?? 0));
/** How damp each day was: what had fallen or melted by then, against that and what the air could take, over that day and the three before it, the last of them counting the most. Nothing in a drought, near one in the rains. What lives in the sea is always wet */
export function damp(rows: Row[], y: Year): number[] {
  let fell = 0, took = 0; return rows.map((r) => { fell = fell * 0.62 + r.wet; took = took * 0.62 + thirst(r); return mix(fell / (fell + took), 1, smooth(0.6, 0.95, y.sea)); });
}
/** how sour water of a pH is, up to one, or how full of lime, down to less one */
export const sourness = (ph: number): number => (ph < 7.4 ? clamp((7.4 - ph) / 3.4) : -clamp((ph - 7.4) / 1.1));

/** how damp the air was, from nothing to one: a quarter of what it can hold is a desert's, and near to all of it is fog */
export const dampness = (humid: number): number => clamp((humid - 25) / 70);

/** its days as the growing takes them, each reading between the ends that the year before gave it */
export function daysOf(rows: Row[], y: Year, ph?: number | null): Day[] {
  // (a storm is what is one for that place: mostly what its own year calls hard wind, and a little what blows as hard anywhere)
  const drive = driveOf(y), e = y.ends, storm = 32 ** 0.15 * (1.6 * e.wind[2]) ** 0.85, part = (v: number | null | undefined, [a, , b]: Ends, least: number) => (v === null || v === undefined ? null : (v - Math.min(a, (a + b - least) / 2)) / Math.max(least, b - a));
  let flow = 0.5, warm = 0.5; const moist = damp(rows, y), sour = (r: Row) => { const v = r.ph ?? ph; return v === undefined || v === null ? undefined : sourness(v); };
  return rows.map((r, i) => {
    const f = drive === 'waves' ? part(r.waves, e.waves!, 0.8) : drive === 'river' ? (r.river ? part(Math.log(Math.max(1e-3, r.river)), e.river!.map((v) => Math.log(Math.max(1e-3, v))) as Ends, 0.7) : null) : part(r.sun, e.sun, 8), w = part(r.ground, e.ground, 5);
    if (f !== null) flow = clamp(0.1 + 0.75 * f); if (w !== null) warm = clamp(0.08 + 0.8 * w);
    // (an earthquake is felt less, the further off it was)
    const felt = r.quakes ? Math.max(0, r.magnitude - 1.6 * Math.log10(Math.max(1, (r.off ?? 150) / 30))) : 0;
    return { warm, flow, cold: clamp((4 - r.air) / 24), wet: clamp(r.wet / 18), wind: clamp(r.wind / storm), wx: r.u / storm, wz: -r.v / storm, quake: felt > 1 ? felt : 0, blow: r.wind, moist: typeof r.humid === 'number' ? dampness(r.humid) : moist[i], ...(sour(r) === undefined ? {} : { acid: sour(r) }) };
  });
}
