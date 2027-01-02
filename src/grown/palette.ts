// The colours of a grown body: a pale skeleton, and one colour held inside it.
//
// The colder and wetter its place, the rosier that colour is; the hotter and drier, the more golden. That is so for the older bodies. One
// of the seven kinds has the colour that water has at its place: of what grows in it, of what it is frozen to, or of what it leaves
// behind when it dries. Where that is known it is written down here with who says so, and where it is not, it is reckoned from how warm
// the place and the month are, how sour the water is, and how much stands under trees there.
//
// All the rest follows from it: how deep it is in the creases, what light is left when it has gone through, and what the bone near it is
// stained with. The skeleton is always pale: bluish where it is cold, as milk in between, as ivory where it is dry.

import { clamp, mix, smooth } from './sim.ts';
import type { Laid } from './laid.ts';
import { climate, sourness, type Year } from './nature.ts';

export type RGB = [number, number, number];
/** a colour as light, from how light it looks, how strong it is and its hue in degrees (OKLCH, Ottosson 2020) */
export function light(L: number, C: number, h: number): RGB {
  for (let k = 0; ; k++) {
    const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const c: RGB = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (k > 30 || c.every((v) => v >= 0 && v <= 1.0001)) return c.map((v) => clamp(v, 0.004, 1)) as RGB; C *= 0.95;
  }
}
/** what of a body's look depends on its colours: see `tuning` in stuff.ts */
export interface Colours { uYoung: RGB; uOld: RGB; uRim: RGB; uLow: RGB; uHigh: RGB; uAmber: RGB; uPale: RGB; uThick: RGB; uStain: RGB; uInk: RGB; uFlush: RGB; uDusk: RGB; uAura: RGB; uFire: RGB; uEmber: RGB; /** the wet skin across a young pore */ uVeil: RGB; /** what glows in it under black light */ uAlive: RGB; /** what the face of its bone is like: how far it is a crystal, and how deep the lines of its growing are */ uPlate: RGB; /** and what it is dyed with where it is thin and something lives behind it (white: with nothing) */ uDye: RGB }

/** the colours that everything was first drawn with, and those of Grand Prismatic: the amber of the mats round its water, under a bluish skeleton. They were mixed by eye, before there was a rule */
export const AMBER: Colours = { uYoung: [0.84, 0.89, 1.0], uOld: [0.965, 0.95, 0.94], uRim: [0.86, 0.92, 1], uLow: [0.46, 0.075, 0.015], uHigh: [0.94, 0.26, 0.025], uAmber: [1, 0.62, 0.10], uPale: [1, 0.72, 0.42], uThick: [1.6, 2.4, 8], uStain: [1.7, 7.6, 10], uInk: [1, 0.50, 0.24], uFlush: [1, 0.72, 0.68], uDusk: [0.16, 0.05, 0.035], uAura: [0.30, 0.012, 0], uFire: [1, 0.30, 0.05], uEmber: [1, 0.20, 0.05], uVeil: [0.86, 0.90, 1], uAlive: [1, 0.055, 0.045], uPlate: [0, 0, 0], uDye: [1, 1, 1] };
/** and that of each kind of wall: salt is a crystal, and a shell shows its lines */
const FACES: Partial<Record<Laid, RGB>> = { ledges: [1, 0.75, 0], slit: [0.10, 1, 0], shield: [0.22, 0.8, 0], rooms: [0, 0.35, 0], waist: [0, 0, 1], mantle: [0, 0, 1] };

/** What gives the water its colour at a place, where that is known: the hue of it, the second hue as far off from that, how deep it is, and how far its creases go the other way */
export const WATERS: Record<string, { hue: number; to: number; deep: number; under?: number; /** and how strong */ full?: number; /** and how much lighter than another colour it has to be (a dark yellow is brown) */ light?: number; /** and how light its highest lobes are, if not as light as those of another */ lit?: number; ivory: number; by: string }> = {
  // (of the light of day blue goes deepest, and at a mile and a half down none of it is left)
  axial: { hue: 246, to: -30, deep: 1, lit: 0.66, ivory: 0.60, by: 'the deep sea' },
  // (mats of microbes, amber where the water has cooled to 50 °C)
  'grand-prismatic': { hue: 50, to: 24, deep: 0.40, ivory: 0.52, by: 'the mats of microbes round the hot water' },
  manaus: { hue: 146, to: -32, deep: 0.95, under: 14, full: 0.66, ivory: 0.56, by: 'the leaves of the forest' },
  dallol: { hue: 88, to: 8, deep: 0.02, under: -30, light: 0.10, ivory: 0.80, by: 'sulphur' },
  'blood-falls': { hue: 26, to: 10, deep: 0.92, ivory: 0.36, by: 'iron, that turns to rust in the air' },
  'great-salt-lake': { hue: 354, to: 30, deep: 0.22, ivory: 0.62, by: 'the microbes that live in brine' },
  // (and what the ground is stained with where hardly any water is left. Atacamite, a green salt of copper, has its name from there: en.wikipedia.org/wiki/Atacamite)
  atacama: { hue: 162, to: -26, deep: 0.30, under: 16, full: 0.74, ivory: 0.86, by: 'salts of copper' },
  // (rust on every grain of its sand, the redder the older a dune is: earthobservatory.nasa.gov/images/146138)
  sossusvlei: { hue: 56, to: 22, deep: 0.10, ivory: 0.84, by: 'the rust on its sand' },
  // (limonite: nps.gov/places/desolation-canyon.htm. And iron makes its hills pink too: nps.gov/places/artists-palette.htm)
  'death-valley': { hue: 92, to: -74, deep: 0.02, under: -30, ivory: 0.90, by: 'the yellow and the pink of iron in its ground' },
  // (what iron was left there by millions of years of weather: nesdis.noaa.gov/news/why-does-australia-look-red-space)
  'alice-springs': { hue: 36, to: 34, deep: 0.62, ivory: 0.70, by: 'red iron in its ground' },
};

/** `hue` is that of the colour inside; `ivory` how far its bone has gone from the blue of the cold to milk (0.5) and on to ivory (1); `deep` how dark and full the colour is; and `to` how far off its second hue lies, that stands on the highest of its lobes and where light comes through */
export function colours(hue: number, ivory: number, deep = 0, to = 30, under = -0.24 * to, full = 1, lighter = 0, lit = mix(0.86, 0.80, deep)): Colours {
  // (between rose and orange lies the red of meat: there it is let down to the salmon of a shrimp or of the inside of a shell)
  const shell = Math.exp(-(((hue - 26) / 19) ** 2)) * (1 - deep), high = light(mix(0.72, 0.64, deep) + 0.08 * shell + lighter, (0.20 - 0.08 * shell) * full, hue), low = light(mix(0.53, 0.38, deep) + 0.13 * shell + lighter, (0.19 - 0.06 * shell) * full, hue + under), amber = light(lit, (0.17 - 0.05 * shell) * full, hue + to), pale = light(0.90, 0.09, hue + 0.75 * to), most = Math.max(...high), norm = high.map((v) => v / most), lows = low.map((v) => v / Math.max(...low)), each = (f: (i: number) => number) => [0, 1, 2].map(f) as RGB;
  // (what light loses on its way through it is what the colour itself has too little of)
  const lost = norm.map((v, i) => -Math.log(Math.max(0.012, 0.55 * v + 0.45 * amber[i])));
  const two = (a: RGB, b: RGB, c: RGB) => each((i) => (ivory < 0.5 ? mix(a[i], b[i], ivory * 2) : mix(b[i], c[i], ivory * 2 - 1)));
  return {
    uYoung: two([0.80, 0.86, 1.0], [0.89, 0.92, 0.98], [0.96, 0.92, 0.85]), uOld: two([0.93, 0.95, 1.0], [1.0, 0.985, 0.965], [1.0, 0.95, 0.86]), uRim: two([0.80, 0.90, 1], [0.90, 0.95, 1], [0.98, 0.97, 0.95]),
    uLow: low, uHigh: high, uAmber: amber, uPale: pale, uThick: each((i) => 1.6 + 0.7 * lost[i] + 0.55 * lost[i] ** 2), uStain: each((i) => 1.7 + 9 * (1 - Math.exp(-lost[i] * 1.6))),
    uInk: each((i) => norm[i] ** 0.45), uFlush: each((i) => mix(1, norm[i] ** 0.45, 0.5)), uDusk: each((i) => 0.16 * lows[i] ** 0.6), uAura: each((i) => 0.3 * lows[i] ** 1.75), uFire: norm as RGB, uEmber: norm as RGB, uVeil: AMBER.uVeil, uAlive: AMBER.uAlive, uPlate: AMBER.uPlate, uDye: AMBER.uDye,
  };
}
/** The hue its climate gives. Where rain falls it goes from orchid in the cold to the pink of a sea anemone in the heat; and where it is dry from coral in the cold, by amber, to gold in the heat. (Between the two lies the red of meat: that is left out) */
export const hueOf = (y: Year) => { const c = climate(y); return c.dry < 0.4 ? mix(-52, -8, c.warm) : mix(40, 95, c.warm); };
const ivoryOf = (y: Year) => { const c = climate(y); return clamp(0.25 + 0.55 * c.warm + 0.45 * (c.dry - 0.4)); };
export const coloursOf = (y: Year): Colours => colours(hueOf(y), ivoryOf(y));

/** What else the colours of a body go by: how warm its own days were on the whole, °C, and how much light there was, MJ on a square metre in a day; how sour its water is; and what chance adds to one of several of the same days, in degrees of hue and in steps toward ivory */
export interface Under { air?: number; sun?: number; ph?: number | null; apart?: [number, number]; /** and what its wall is like, if that is another than its way of growing would have it */ wall?: Laid }
/** And elsewhere, on a body that lies on its side, by what the water does there, by the climate of that place and by the warmth of its month: what gives water its colour is the same all over the world. `hue`, `to` and the rest are as above */
function waterOf(kind: Laid, y: Year, u: Under): { hue: number; to: number; deep: number; under?: number; full?: number } {
  const c = climate(y), warm = clamp((mix(y.temperature, u.air ?? y.temperature, 0.5) + 5) / 33), s = typeof u.ph === 'number' ? sourness(u.ph) : 0, sour = Math.max(0, s), limy = Math.max(0, -s), light = clamp((u.sun ?? 14) / 14); switch (kind) {
    // a cold sea is dark and blue in winter, and the more light there is the more plankton grows in it, and that is green (science.nasa.gov, Iceland's waters abloom). A warm one is clear and turquoise the whole year, over its own white sand; and green where forest and land stand close about it
    case 'rooms': { const lagoon = smooth(0.42, 0.80, warm); return { hue: mix(mix(276, 194, light), 200 - 36 * (0.7 * c.tree + 0.3 * (1 - c.sea)), lagoon), to: mix(-44, -34, lagoon), deep: mix(0.80, 0.35, lagoon) }; }
    // where the ground is warmer than the air microbes live in it, in mats: golden where there is little light, and the more there is the more of rust, which shields them from it. And a sea that is warmer than the air smokes, in the dark of winter, when what glows by itself is all the light in it (pmc.ncbi.nlm.nih.gov/articles/PMC5090458): azure where it is coldest, and toward green where that is milder
    case 'mantle': return c.sea > 0.3 ? { hue: mix(228, 164, smooth(0.02, 0.30, c.warm)), to: -48, deep: 0.55 } : { hue: mix(88, 48, light), to: 25, deep: 0.38 };
    // a river is milky green where it comes from the ice, and takes the green of leaves under trees. Lime makes it turquoise, and sour water is yellow with what the leaves leave in it
    case 'waist': return { hue: mix(216, 166, clamp(0.5 * warm + 0.5 * c.tree)) - 26 * sour + 16 * limy, to: -34, deep: 0.80, under: 14, full: 0.76 };
    // where it rains it is as hydrangeas are: blue where the ground is sour, violet in between, and pink where there is lime in it (americanscientist.org/node/3578). Among trees its lobes turn toward the green of leaves, and else to rose
    case 'basket': return { hue: 304 - 44 * sour + 42 * limy, to: mix(28, -58, smooth(0.15, 0.75, c.tree)), deep: 0.42 };
    // (where the ground is dry the grass is: from the green gold of a cool steppe to straw. And the more trees there are, the more stays green)
    case 'shield': return { hue: mix(124, 78, warm) + 40 * c.tree, to: -20, deep: 0.02, under: -24, full: 0.86 };
    // ice lets blue through and little else: the more snow falls on it the more violet it is, and that of the sea is the nearest to green
    case 'slit': return { hue: mix(240, 316, clamp(1.25 * c.rain - 0.12)) - 40 * c.sea, to: -34, deep: 0.55 };
    // a shore has the colours of the inside of a shell: lilac, and the more lime there is, and the drier and the warmer it is, the more of rose
    case 'ledges': return { hue: 310 + 34 * limy - 14 * sour + 44 * c.dry * warm, to: 32, deep: 0.25 };
  }
}

/** how much of the colour inside a body there is in the wet skin across its young pores. That is all there is to see of it in its first days: so two of them are told apart from the start */
const VEIL = 0.55;
/** What lives in it glows under black light in the colour of its own place, only purer: and none of them brighter than another */
const glows = (c: RGB): RGB => { const v = c.map((q) => q ** 2.4), seen = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2], k = Math.min(1, 0.34 / seen); return v.map((q) => q * k) as RGB; };
/** what a maker can move of its colours by hand, each from less than none (-1) to more (1) of what its place gives */
export interface Tint { hue?: number; ivory?: number }
/** The colours of a body of a place, as its maker has moved them. `kind`: which of the seven it is, if it lies on its side */
export function coloursFor(p: { id: string; year: Year }, t: Tint = {}, kind?: Laid, u: Under = {}): Colours {
  if (kind) { const w = WATERS[p.id], o = w ?? waterOf(kind, p.year, u), [turned, paler] = u.apart ?? [0, 0], c = colours(o.hue + turned + 80 * (t.hue ?? 0), clamp((w ? w.ivory : ivoryOf(p.year)) + paler + 0.6 * (t.ivory ?? 0)), o.deep, o.to, o.under, o.full, w?.light, w?.lit); return { ...c, uVeil: c.uVeil.map((v, i) => mix(v, c.uFire[i], VEIL)) as RGB, uAlive: glows(c.uFire), uPlate: FACES[u.wall ?? kind] ?? c.uPlate, /* (foam is so thin in its floors that sulphur shows in them; and a stream is so fine at its end that what runs in it shows) */ uDye: (u.wall ?? kind) === 'shield' ? c.uInk.map((v) => mix(1, v, 0.8)) as RGB : (u.wall ?? kind) === 'waist' ? c.uInk.map((v) => mix(1, v, 0.38)) as RGB : c.uDye }; }
  const own = p.id === 'grand-prismatic' ? AMBER : coloursOf(p.year), much = Math.max(Math.abs(t.hue ?? 0), Math.abs(t.ivory ?? 0)); if (!much) return own;
  const to = colours(hueOf(p.year) + 80 * (t.hue ?? 0), clamp(ivoryOf(p.year) + 0.7 * (t.ivory ?? 0))); if (own !== AMBER) return to;
  // (from those that were mixed by eye the rule takes over by degrees)
  const k = clamp(much / 0.4); return Object.fromEntries(Object.entries(to).map(([name, c]) => [name, (c as RGB).map((v, i) => mix(own[name as keyof Colours][i], v, k))])) as unknown as Colours;
}
