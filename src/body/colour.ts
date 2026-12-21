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
