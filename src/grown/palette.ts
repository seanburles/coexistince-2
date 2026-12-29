// The colours of a grown body: a pale skeleton, and one colour held inside it.
//
// The colder and wetter its place, the rosier that colour is; the hotter and drier, the more golden. All the rest follows from it: how
// deep it is in the creases, what light is left when it has gone through, and what the bone near it is stained with. The skeleton is
// always pale: bluish where it is cold, as milk in between, as ivory where it is dry.

import { clamp, mix } from './sim.ts';
import { climate, type Year } from './nature.ts';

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
export interface Colours { uYoung: RGB; uOld: RGB; uRim: RGB; uLow: RGB; uHigh: RGB; uAmber: RGB; uPale: RGB; uThick: RGB; uStain: RGB; uInk: RGB; uFlush: RGB; uDusk: RGB; uAura: RGB; uFire: RGB; uEmber: RGB }

/** the colours that everything was first drawn with, and those of Grand Prismatic: the amber of the mats round its water, under a bluish skeleton. They were mixed by eye, before there was a rule */
export const AMBER: Colours = { uYoung: [0.60, 0.64, 1.0], uOld: [0.76, 0.68, 0.99], uRim: [0.62, 0.72, 1], uLow: [0.46, 0.075, 0.015], uHigh: [0.94, 0.26, 0.025], uAmber: [1, 0.62, 0.10], uPale: [1, 0.72, 0.42], uThick: [1.6, 2.4, 8], uStain: [1.7, 7.6, 10], uInk: [1, 0.50, 0.24], uFlush: [1, 0.72, 0.68], uDusk: [0.16, 0.05, 0.035], uAura: [0.30, 0.012, 0], uFire: [1, 0.30, 0.05], uEmber: [1, 0.20, 0.05] };

/** `hue` is that of the colour inside; `ivory` how far its bone has gone from the blue of the cold to milk (0.5) and on to ivory (1) */
export function colours(hue: number, ivory: number, deep = 0): Colours {
  // (between rose and orange lies the red of meat: there it is let down to the salmon of a shrimp or of the inside of a shell)
  const shell = Math.exp(-(((hue - 26) / 19) ** 2)) * (1 - deep), high = light(mix(0.72, 0.64, deep) + 0.08 * shell, 0.20 - 0.08 * shell, hue), low = light(mix(0.53, 0.44, deep) + 0.13 * shell, 0.19 - 0.06 * shell, hue - 7), amber = light(0.86, 0.17 - 0.05 * shell, hue + 30), pale = light(0.90, 0.09, hue + 22), most = Math.max(...high), norm = high.map((v) => v / most), lows = low.map((v) => v / Math.max(...low)), each = (f: (i: number) => number) => [0, 1, 2].map(f) as RGB;
  // (what light loses on its way through it is what the colour itself has too little of)
  const lost = norm.map((v, i) => -Math.log(Math.max(0.012, 0.55 * v + 0.45 * amber[i])));
  const two = (a: RGB, b: RGB, c: RGB) => each((i) => (ivory < 0.5 ? mix(a[i], b[i], ivory * 2) : mix(b[i], c[i], ivory * 2 - 1)));
  return {
    uYoung: two([0.60, 0.64, 1.0], [0.80, 0.83, 0.95], [0.92, 0.86, 0.76]), uOld: two([0.76, 0.68, 0.99], [0.90, 0.86, 0.93], [0.97, 0.88, 0.74]), uRim: two([0.62, 0.72, 1], [0.80, 0.87, 1], [0.96, 0.94, 0.94]),
    uLow: low, uHigh: high, uAmber: amber, uPale: pale, uThick: each((i) => 1.6 + 0.7 * lost[i] + 0.55 * lost[i] ** 2), uStain: each((i) => 1.7 + 9 * (1 - Math.exp(-lost[i] * 1.6))),
    uInk: each((i) => norm[i] ** 0.45), uFlush: each((i) => mix(1, norm[i] ** 0.45, 0.5)), uDusk: each((i) => 0.16 * lows[i] ** 0.6), uAura: each((i) => 0.3 * lows[i] ** 1.75), uFire: norm as RGB, uEmber: norm as RGB,
  };
}
/** The hue its climate gives. Where rain falls it goes from orchid in the cold to the pink of a sea anemone in the heat; and where it is dry from coral in the cold, by amber, to gold in the heat. (Between the two lies the red of meat: that is left out) */
export const hueOf = (y: Year) => { const c = climate(y); return c.dry < 0.4 ? mix(-52, -8, c.warm) : mix(40, 95, c.warm); };
const ivoryOf = (y: Year) => { const c = climate(y); return clamp(0.25 + 0.55 * c.warm + 0.45 * (c.dry - 0.4)); };
export const coloursOf = (y: Year): Colours => colours(hueOf(y), ivoryOf(y));

/** what a maker can move of its colours by hand, each from less than none (-1) to more (1) of what its place gives */
export interface Tint { hue?: number; ivory?: number }
/** The colours of a body of a place, as its maker has moved them */
export function coloursFor(p: { id: string; year: Year }, t: Tint = {}): Colours {
  const own = p.id === 'grand-prismatic' ? AMBER : coloursOf(p.year), much = Math.max(Math.abs(t.hue ?? 0), Math.abs(t.ivory ?? 0)); if (!much) return own;
  const to = colours(hueOf(p.year) + 80 * (t.hue ?? 0), clamp(ivoryOf(p.year) + 0.7 * (t.ivory ?? 0))); if (own !== AMBER) return to;
  // (from those that were mixed by eye the rule takes over by degrees)
  const k = clamp(much / 0.4); return Object.fromEntries(Object.entries(to).map(([name, c]) => [name, (c as RGB).map((v, i) => mix(own[name as keyof Colours][i], v, k))])) as unknown as Colours;
}
/** a colour that is light, as the page has it */
export const css = (c: readonly number[]) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, 0.06 + 0.94 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)))).join(' ')})`;
