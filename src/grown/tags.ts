// What a day did, said at the place on the body where it did that: a few small words, and a fine line from them to it.
//
// They stand beside the place, never over one another, nor over what else is written there; where there is no room for one it is left
// out. `src/components/Body.astro` and the Exhibition have the same few elements for them: a span with an <i>, that is the line, and a <b>.

import type { Sign } from './body';
import type { Made } from './made';
import { smooth } from './sim';
import { byWater, signOf } from './words';

/** how many days (or steps of a season) it is said for */
const SAID = 3.4;
export interface Told { /** (what is no day's doing on one body has no place there) */ sign: Sign | { day: number; seen?: number; at?: undefined }; text: string; /** it is said louder than the rest */ loud?: boolean }
const seen = (s: Told['sign']) => s.seen ?? s.day;
/** a thin line on the page, from one place to another: an element of no width */
export function drawn(e: HTMLElement, [ax, ay]: number[], [bx, by]: number[]) { e.style.height = `${Math.hypot(ax - bx, ay - by).toFixed(1)}px`; e.style.transform = `translate(${ax.toFixed(1)}px, ${ay.toFixed(1)}px) rotate(${Math.atan2(ax - bx, by - ay).toFixed(4)}rad)`; }
/** What of the page a body takes up, as far as words beside it have to know it */
export interface Lies {
  /** whether any of it lies in some part of the page */ under(l: number, t: number, r: number, b: number): boolean;
  /** its highest place (-1), or its lowest (1), of all that lies between two places across the page */ edge(l: number, r: number, way: 1 | -1): number;
  /** and how far it goes to the left (-1), or to the right (1), between two heights */ side(t: number, b: number, way: 1 | -1): number;
}
/** One that lies on its side: from the two sides of each of its slices */
export class Outline implements Lies {
  private all: number[][];
  constructor(sides: [number[], number[]][]) { this.all = sides.flatMap(([p, q]) => Array.from({ length: 11 }, (_, k) => [p[0] + (q[0] - p[0]) * k / 10, p[1] + (q[1] - p[1]) * k / 10])); }
  under(l: number, t: number, r: number, b: number) { return this.all.some(([x, y]) => x > l && x < r && y > t && y < b); }
  edge(l: number, r: number, way: 1 | -1) { return way * this.all.reduce((m, [x, y]) => (x > l && x < r ? Math.max(m, way * y) : m), -Infinity); }
  side(t: number, b: number, way: 1 | -1) { return way * this.all.reduce((m, [x, y]) => (y > t && y < b ? Math.max(m, way * x) : m), -Infinity); }
}
/** One that swims, arms and all: from places all over it, by the small squares of the page that these lie in */
export class Spread implements Lies {
  private wide: number; private high: number; private on: Uint8Array;
  constructor(w: number, h: number, private each = 11) { this.wide = Math.ceil(w / each); this.high = Math.ceil(h / each); this.on = new Uint8Array(this.wide * this.high); }
  /** something of it is there, and so far about that */
  add(x: number, y: number, r = 0) { const [i0, i1] = this.span(x - r, x + r, this.wide), [j0, j1] = this.span(y - r, y + r, this.high); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.on[j * this.wide + i] = 1; }
  private span(a: number, b: number, most: number): [number, number] { return [Math.max(0, Math.floor(a / this.each)), Math.min(most - 1, Math.floor(b / this.each))]; }
  under(l: number, t: number, r: number, b: number) { const [i0, i1] = this.span(l, r, this.wide), [j0, j1] = this.span(t, b, this.high); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (this.on[j * this.wide + i]) return true; return false; }
  edge(l: number, r: number, way: 1 | -1) { const [i0, i1] = this.span(l, r, this.wide); for (let q = 0; q < this.high; q++) { const j = way > 0 ? this.high - 1 - q : q; for (let i = i0; i <= i1; i++) if (this.on[j * this.wide + i]) return (j + (way > 0 ? 1 : 0)) * this.each; } return -way * Infinity; }
  side(t: number, b: number, way: 1 | -1) { const [j0, j1] = this.span(t, b, this.high); for (let q = 0; q < this.wide; q++) { const i = way > 0 ? this.wide - 1 - q : q; for (let j = j0; j <= j1; j++) if (this.on[j * this.wide + i]) return (i + (way > 0 ? 1 : 0)) * this.each; } return -way * Infinity; }
}
/** something that is said from a day on, for as long as anything is */
export const since = (day: number, t: number, text: string, loud = true): Told[] => (text && t >= day && t - day < SAID ? [{ sign: { day }, text, loud }] : []);
/** What the last days did: one thing once, the latest last. While its breadth is measured (`measured`) that says what its water did, and these do not */
export function lately(made: Made, signs: Sign[], t: number, most: number, measured = false): Told[] {
  const late = signs.filter((s) => seen(s) <= t && t - seen(s) < SAID && !(measured && byWater(made, s))).map((sign) => ({ sign, text: signOf(made, sign) })).filter((q) => q.text); return late.filter((q, k) => late.findIndex((o) => o.text === q.text) === k).slice(-most);
}
/**
 * They are laid out for one picture. `at` gives where a sign is on the page, `mid` where the middle of the body is there; `free` is the part of
 * the page that they can stand in; `taken` are the places of what is written there already, and theirs are added. `much` is how far they are seen.
 * They do not stand on any of the bodies that are given: if there is no room for one beside its place it stands outside its own, the first of these,
 * at the nearest side; and if that is far from its place it is not said. None is written over its own place. And one stays on the side where it is for as long as it can
 */
const held = new WeakMap<HTMLElement, { text: string; k: number }>();
export function layTags(tags: HTMLElement[], told: Told[], t: number, much: number, at: (s: Told['sign']) => [number, number], mid: number, free: { l: number; t: number; r: number; b: number }, taken: number[][], bodies: Lies[] = []) {
  tags.forEach((e, k) => {
    const q = told[told.length - 1 - k]; if (!q || much < 0.01) { e.style.opacity = '0'; return; } if (e.dataset.text !== q.text) { e.dataset.text = q.text; e.classList.toggle('loud', !!q.loud); e.querySelector('b')!.textContent = q.text; }
    const [px, py] = at(q.sign), w = e.offsetWidth, h = 22, up = py < mid ? -1 : 1, [own] = bodies, across = (x: number) => Math.min(free.r - w - 12, Math.max(free.l + 12, x)), seats = [[24, 34], [-24 - w, 34], [24, 64], [-24 - w, 64]].map(([a, b]) => [across(px + a), py + b * up - h / 2]);
    if (own) for (const way of [1, -1] as const) { const a = across(way > 0 ? px + 24 : px - 24 - w); const side = own.side(py - h / 2 - 5, py + h / 2 + 5, way); seats.push([way > 0 ? Math.max(px + 24, side + 10) : Math.min(px - 24, side - 10) - w, py - h / 2], [a, own.edge(a - 8, a + w + 8, -1) - h - 8], [a, own.edge(a - 8, a + w + 8, 1) + 8]); }
    const far = ([a, b]: number[]) => Math.hypot(Math.max(0, a - px, px - a - w), Math.max(0, b - py, py - b - h)), most = Math.min(220, Math.max(110, 0.15 * (free.r - free.l)));
    const fits = ([a, b]: number[]) => isFinite(a) && isFinite(b) && far([a, b]) < most && a > free.l + 8 && a + w < free.r - 8 && b > free.t && b + h < free.b && (a > px + 6 || a + w < px - 6 || b > py + 6 || b + h < py - 6) && !taken.some(([l2, t2, r2, b2]) => a < r2 + 8 && a + w + 8 > l2 && b < b2 + 4 && b + h + 4 > t2) && !bodies.some((o) => o.under(a - 7, b - 3, a + w + 7, b + h + 3));
    const was = held.get(e); let to = -1; seats.forEach((s, i) => { if (fits(s) && (to < 0 || far(s) < far(seats[to]) - 1)) to = i; }); if (to >= 0 && was?.text === q.text && fits(seats[was.k]) && far(seats[was.k]) < far(seats[to]) + 40) to = was.k; if (to < 0) { e.style.opacity = '0'; return; } held.set(e, { text: q.text, k: to }); const seat = seats[to];
    const [a, b] = seat, ex = a > px ? a - 6 : a + w + 6, ey = b + h / 2, line = e.querySelector<HTMLElement>('i')!; taken.push([a, b, a + w, b + h]); e.style.opacity = (much * smooth(0, 0.5, t - seen(q.sign) + 0.05) * smooth(SAID, SAID - 0.9, t - seen(q.sign))).toFixed(3); e.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`;
    line.style.width = `${Math.hypot(ex - px, ey - py).toFixed(1)}px`; line.style.transform = `translate(${(px - a).toFixed(1)}px, ${(py - b).toFixed(1)}px) rotate(${Math.atan2(ey - py, ex - px).toFixed(4)}rad)`;
  });
}
