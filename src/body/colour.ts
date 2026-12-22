// Colour, worked in OKLCH (Ottosson, 2020), where equal steps look equal and turning a hue
// leaves its lightness alone. A body's colours are not picked one by one: one hue is chosen
// (by hand for a specimen, by the climate for a body grown from a place) and the rest are
// found from it at intervals that read as chosen. Neighbours sit about thirty degrees apart.
// Accents sit across the wheel, so the small things stand out from the body they live on.

type LCH = [number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function fromLab(L: number, a: number, b: number): number {
  // (out of what a screen can show: its colour is let down until it fits, its lightness and hue kept)
  for (let k = 0; k < 24; k++) {
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, bb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    if (k === 23 || (r >= -0.002 && r <= 1.002 && g >= -0.002 && g <= 1.002 && bb >= -0.002 && bb <= 1.002)) {
      const q = (v: number) => Math.round(Math.max(0, Math.min(1, gam(Math.max(0, Math.min(1, v))))) * 255);
      return (q(r) << 16) | (q(g) << 8) | q(bb);
    }
    a *= 0.93; b *= 0.93;
  }
  return 0;
}

export function toLch(hex: number): LCH {
  const r = lin(((hex >> 16) & 255) / 255), g = lin(((hex >> 8) & 255) / 255), b = lin((hex & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

/** A colour from its lightness (0 to 1), its strength (0 to about 0.3) and its hue in degrees. */
export const lch = (L: number, C: number, h: number) => fromLab(Math.max(0, Math.min(1, L)), C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180));
export const css = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;

export interface Scheme {
  /** the body's own colours: its main one, two neighbours and a deep one */
  tints: string[];
  /** across the wheel from the body: for hairs, tips and anything that should stand out */
  accent: string;
  /** a third of the wheel round: for beads and fruit */
  second: string;
  /** a pale colour of the body's own hue: for gel, glints and light */
  pale: string;
  /** the deepest: the core, the creases */
  deep: string;
}

/**
 * A whole scheme from one hue. `strength` (0 to 1) is how much colour there is in it: a
 * body from a parched place is dusty, one from a wet place is saturated.
 */
export function scheme(hue: number, strength = 0.7): Scheme {
  const c = 0.05 + 0.13 * strength;
  return {
    tints: [css(lch(0.6, c, hue)), css(lch(0.7, c * 0.95, hue + 42)), css(lch(0.4, c * 0.85, hue - 58)), css(lch(0.52, c, hue - 22))],
    accent: css(lch(0.76, c * 0.9, hue + 172)),
    second: css(lch(0.83, c * 0.85, hue + 62)),
    pale: css(lch(0.86, c * 0.35, hue + 150)),
    deep: css(lch(0.36, c * 0.95, hue - 70)),
  };
}

/**
 * The same, soft: the colours of a thing that lives in water and is seen against white bone. Every one of them is
 * light, so none reads as meat; the body's own are close neighbours, and the small things on it are the colour straight
 * across the wheel, at the same lightness, so the two sit together as a sea slug's body and its gills do.
 *
 * `two` (0 to 1) is how far the body is in two opposed colours and not one: at 0 its bladders are neighbours of one
 * hue; at 1 every other one is the colour across the wheel. It is by degrees: between, the far ones are turned part
 * of the way round. `strength` is how much colour is in it, as in `scheme`, and never as much as there.
 *
 * Rose, coral and amber are the colours of flesh, and a soft body has them only in what is small on it or very pale.
 * Its darker colours are taken from its own hue the way round the wheel that leads away from them: a gold or green
 * body's up it, toward green and blue, as a leaf yellows; a blue or violet one's down it, toward teal. Its far
 * colours go round by that way too, and stop short: at orchid going up, at gold going down. Which way is found from
 * its hue by degrees, so a hue moved by hand moves them by degrees and they never jump: between the two ways (a body
 * of blue-green) they stay by its own hue.
 */
export function pastel(hue: number, strength = 0.7, two = 0): Scheme {
  const c = 0.045 + 0.075 * strength, far = Math.max(0, Math.min(1, two));
  const own = ((hue % 360) + 360) % 360, x = own > 300 ? own - 360 : own;
  const ramp = (v: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // which way round its darker and far colours are taken, and how far: 1 up the wheel, -1 down it
  const way = x < 125 ? 2 * ramp(x, -10, 60) - 1 : 1 - 2 * ramp(x, 190, 220);
  // (the farthest its fourth colour may go: to orchid going up, to gold going down)
  const most = way > 0 ? Math.min(196, ORCHID - own) : own > 205 ? Math.min(164, own - GOLD) : 164;
  // (a colour turned toward the far side of the wheel goes one way round from where it stands, through no grey)
  const round = (by: number, to: number) => hue + by + (to - by) * far;
  return {
    tints: [css(lch(0.8, c, hue)), css(lch(0.87, c * 0.85, round(38, 168))), css(lch(0.68, c * 1.15, hue + 46 * way)), css(lch(0.75, c * 1.05, hue + way * (20 + (Math.max(20, most) - 20) * far)))],
    accent: css(lch(0.8, c * 1.15, hue + 180)),
    second: css(lch(0.89, c * 0.9, hue + 62)),
    pale: css(lch(0.95, c * 0.3, hue + 150)),
    deep: css(lch(0.56, c * 1.3, hue + 58 * way)),
  };
}
/** where a soft body's far colours stop, either way round the wheel: short of the colours of flesh */
export const ORCHID = 338, GOLD = 76;

// --- Palettes. A body's colours are one of several sets, and which set is thrown for by weights its place gives (see
// `palettes` in src/model/creature.ts): a forest's bodies are mostly in the colours of earth and flesh, a cold
// place's in the colours of cold water, a tropical shore's in those of a reef, and so on, with the colours the first
// bodies had among them everywhere. Each set says three things: where on the wheel a body stands by how warm its
// month is (`wheel`); the whole scheme found from that hue (`scheme`); and whether its creases are its own colour
// deepened (`soft`) or the dark red of flesh, and whether its tissue is clear (`clear`). ---

export type PaletteId = 'first' | 'earth' | 'cold' | 'reef' | 'pastel' | 'mineral';
export interface Palette {
  id: PaletteId;
  name: string;
  /** what it is, in a line, for the page that offers it */
  says: string;
  /** its hue by how warm its month has been, 0 (cold) to 1 (hot). `damp`: its place has damp air */
  wheel: (t: number, damp: boolean) => number;
  /** the scheme from that hue. `two`, 0 to 1: how far it is in two opposed colours and not one, where the set has that */
  scheme: (hue: number, strength: number, two: number) => Scheme;
  /** its creases and thin places are found from its own colours, and not from the red of flesh (see `growTissue`) */
  soft: boolean;
  /** its tissue is clear, where its place gives it no tissue of its own */
  clear: boolean;
}

const set = (L: [number, number, number, number], k: [number, number, number, number], turn: [number, number, number, number], rest: { accent: LCH; second: LCH; pale: LCH; deep: LCH }) =>
  (hue: number, c: number): Scheme => ({
    tints: L.map((l, i) => css(lch(l, c * k[i], hue + turn[i]))),
    accent: css(lch(rest.accent[0], c * rest.accent[1], hue + rest.accent[2])),
    second: css(lch(rest.second[0], c * rest.second[1], hue + rest.second[2])),
    pale: css(lch(rest.pale[0], c * rest.pale[1], hue + rest.pale[2])),
    deep: css(lch(rest.deep[0], c * rest.deep[1], hue + rest.deep[2])),
  });
// (earth: mid and dark, solid, close neighbours; what is small on it is the grey-green of lichen)
const earth = set([0.54, 0.64, 0.37, 0.46], [1, 0.9, 0.9, 1], [0, 24, -30, -14], { accent: [0.76, 0.6, 150], second: [0.8, 0.8, 38], pale: [0.87, 0.3, 30], deep: [0.3, 0.9, -40] });
// (cold water: light, cool, a little colour; what is small on it is the pale warm colour across the wheel, as krill are)
const cold = set([0.74, 0.85, 0.58, 0.67], [1, 0.75, 1.15, 1], [0, -26, 22, 10], { accent: [0.82, 0.95, 165], second: [0.9, 0.6, -50], pale: [0.95, 0.25, 0], deep: [0.5, 1.2, 30] });
// (mineral: light and dusty, as sand and salt and fired clay; what is small on it is the green of weathered copper)
const mineral = set([0.72, 0.82, 0.5, 0.62], [1, 0.8, 1.1, 1], [0, 22, -22, -10], { accent: [0.74, 1.1, 140], second: [0.88, 0.6, 30], pale: [0.93, 0.25, 10], deep: [0.42, 1, -35] });

export const PALETTES: Record<PaletteId, Palette> = {
  first: {
    id: 'first', name: 'First colours', says: 'The saturated colours the first bodies had: blue in the cold, through violet and rose to amber in the heat, with the colours of living flesh among them.',
    wheel: (t) => 250 + 165 * t, scheme: (hue, strength) => scheme(hue, strength), soft: false, clear: false,
  },
  earth: {
    id: 'earth', name: 'Earth and flesh', says: 'Solid colours, as of moss, bark, soil and flesh: green in the cool, through olive and ochre to rust and terracotta in the heat.',
    wheel: (t) => 138 - 112 * t, scheme: (hue, strength) => earth(hue, 0.05 + 0.11 * strength), soft: false, clear: false,
  },
  cold: {
    id: 'cold', name: 'Cold water', says: 'Cool light colours with little pigment in them, as things of cold water have: violet-blue in the hardest cold, through blue to teal where it is milder. Its tissue is clear.',
    wheel: (t) => 284 - 88 * t, scheme: (hue, strength) => cold(hue, 0.04 + 0.08 * strength), soft: true, clear: true,
  },
  reef: {
    id: 'reef', name: 'Reef', says: 'Warm and cool together, as on a reef: a body of turquoise or blue with coral, gold or magenta on it, or the other way about. Its tissue is clear.',
    // (every tropical shore is warm: its month turns it only from blue to turquoise, and chance says which of the two opposed colours is its own)
    wheel: (t) => 232 - 44 * t,
    scheme: (hue, strength, two) => {
      const c = 0.07 + 0.1 * strength, far = 150 + 30 * Math.max(0, Math.min(1, two));
      return {
        tints: [css(lch(0.72, c, hue)), css(lch(0.8, c * 0.95, hue + far)), css(lch(0.55, c * 1.05, hue - 34)), css(lch(0.76, c, hue + far - 46))],
        accent: css(lch(0.82, c, hue + 180)), second: css(lch(0.88, c * 0.85, hue + far - 80)), pale: css(lch(0.94, c * 0.3, hue + 20)), deep: css(lch(0.46, c * 1.15, hue - 50)),
      };
    },
    soft: true, clear: true,
  },
  pastel: {
    id: 'pastel', name: 'Pastel', says: 'Light colours that sit on white bone, as a sea slug’s do: from blue in the cold through teal and green to gold in damp air, or through violet to magenta in dry air.',
    wheel: (t, damp) => (damp ? 250 - 165 * t : 250 + 85 * t), scheme: (hue, strength, two) => pastel(hue, strength, two), soft: true, clear: false,
  },
  mineral: {
    id: 'mineral', name: 'Mineral', says: 'Dusty light colours, as of sand, salt and fired clay: straw in the cool, through ochre to red rock in the heat, with the green of weathered copper on it.',
    wheel: (t) => 96 - 62 * t, scheme: (hue, strength) => mineral(hue, 0.035 + 0.075 * strength), soft: true, clear: false,
  },
};
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];
