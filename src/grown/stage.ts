// What moves the stage of one body (src/components/Body.astro): its days, its lights, and the body itself (studio.ts).

import { coloursMade, daysMade, fromMade, outsOf, type Made } from './made';
import type { Light } from './room';
import { Studio, type Hears, type Options } from './studio';
import { mix } from './sim';
import { drawn, lately, layTags, Outline, type Spread } from './tags';
import { there } from './trunk';
import { dated, readingsOf } from './words';

export class Stage {
  readonly studio: Studio; made: Made | null = null; private root: HTMLElement; private bars: HTMLElement[]; private slider: HTMLInputElement; private at: HTMLElement; private month: HTMLElement; private shown = -1;
  /** how many days it has; and the line from the day in the chart up to where that lies on the body, with what the day did there */ private many = 31; private mark: HTMLElement; /** and how broad the slice of that day is, with the reading that made it so */ private across: HTMLElement; private figure: HTMLElement; /** which part of the page it takes up, as it was a few pictures ago */ private cover: Spread | null = null; private turns = 0; private tags: HTMLElement[]; private told = 0; private stirs = 0;
  constructor(root: HTMLElement, hears: Hears = {}, o: Options = {}) {
    const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!, play = $<HTMLButtonElement>('.play'), slider = (this.slider = $<HTMLInputElement>('.month input')), first = $('.first') as HTMLElement | null, room = $('.room'); this.root = root; this.bars = [...root.querySelectorAll<HTMLElement>('.bars span')]; this.many = this.bars.length; this.at = $('.at'); this.month = $('.month'); this.mark = $('.mark'); this.across = $('.across'); this.figure = $('.figure'); this.tags = [...root.querySelectorAll<HTMLElement>('.sign')];
    const studio = (this.studio = new Studio($<HTMLCanvasElement>('canvas'), {
      ...hears,
      day: (t) => { this.day(t); hears.day?.(t); },
      focused: () => { root.toggleAttribute('data-focused', true); hears.focused?.(); },
      growing: (day, pores) => { root.toggleAttribute('data-growing', true); hears.growing?.(day, pores); },
      there: () => { root.toggleAttribute('data-growing', false); slider.max = String(studio.last); this.lies(); this.count(); if (first) setTimeout(() => first.classList.add('off'), 400); hears.there?.(); },
      playing: (on) => { play.setAttribute('aria-pressed', String(on)); play.setAttribute('aria-label', on ? 'Pause' : 'Watch it grow'); play.title = on ? 'Pause' : 'Watch it grow'; if (on) this.stirred(); hears.playing?.(on); },
    }, { ...o, within: () => [room.clientWidth, room.clientHeight] }));
    play.addEventListener('click', () => studio.play(!studio.playing)); slider.addEventListener('input', () => { this.stirred(); studio.seek(Number(slider.value)); }); $('.home').addEventListener('click', () => studio.home());
    // (by the keyboard it goes a day at a time)
    slider.addEventListener('keydown', (e) => { const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }[e.key]; if (by) { e.preventDefault(); this.stirred(); studio.seek(Math.floor(studio.want - 1e-6) + 1 + by); } });
    for (const b of root.querySelectorAll<HTMLElement>('[data-light]')) b.addEventListener('click', () => this.light(b.dataset.light as Light));
    addEventListener('keydown', (e) => { if (e.key !== ' ' || (e.target as HTMLElement).closest('a, button, input, textarea, select, summary')) return; e.preventDefault(); studio.play(!studio.playing); });
    const point = () => { requestAnimationFrame(point); this.point(); }; requestAnimationFrame(point);
  }
  /** This body is to stand here: read from where it is kept, or grown in view (by itself, if it is another one altogether: `fresh`). Whether it came to be seen: another may have been asked for meanwhile */
  open(made: Made, url?: string, day = 31, fresh = false): Promise<boolean> { this.made = made; this.shown = -1; this.days(made); return this.studio.open(fromMade(made, url && new URL(url, location.href).href), coloursMade(made), day, fresh); }
  /** the same body in other colours, or with more or less that comes out of it */
  colour(made: Made) { this.made = made; const c = coloursMade(made); this.studio.colour(c); this.studio.outs(outsOf(made.kind, made.tint)); }
  light(to: Light) { this.studio.by(to); for (const b of this.root.querySelectorAll<HTMLElement>('[data-light]')) b.setAttribute('aria-pressed', String(b.dataset.light === to)); }
  /** which of its days a time is in */
  of(t: number) { return Math.min((this.made?.days.length ?? this.many) - 1, Math.floor(Math.max(0, t - 1e-6))); }

  /** The row of its days has as many places as it has days. Under a body that lies on its side they are as high as what the water did on each: the outline of the body itself */
  private days(made: Made) {
    const n = made.kind ? made.days.length : 31, row = this.month.querySelector<HTMLElement>('.bars')!; if (n !== this.many) { while (row.children.length > n) row.lastElementChild!.remove(); while (row.children.length < n) row.append(row.firstElementChild!.cloneNode(true)); this.bars = [...row.children] as HTMLElement[]; this.many = n; }
    this.root.style.setProperty('--days', String(n)); this.root.toggleAttribute('data-lies', !!made.kind); this.slider.max = String(n); if (made.kind) { const own = daysMade(made); this.bars.forEach((b, i) => b.style.setProperty('--a', (0.10 + 0.90 * (own[i].own ?? 0.5)).toFixed(3))); }
  }
  /** and it stands right under it: where the first of its days lies in the picture, and where the last */
  private lies() { const l = this.made?.kind ? this.studio.lies : null; if (l) for (const [k, v] of [['--wide', l.wide], ['--from', l.span[0]], ['--to', l.span[1]]] as const) this.root.style.setProperty(k, String(v)); }
  private day(t: number) {
    this.at.style.transform = `translateX(${(t / this.many * this.month.clientWidth).toFixed(1)}px)`; this.slider.value = String(t); const i = this.of(t); if (i === this.shown || !this.made) return; this.shown = i;
    const own = this.made.kind ? readingsOf(this.made, i)[0] : null, f = this.figure; if (own) for (const [at, text] of [['b', own.value], ['small', own.unit], ['em', own.name]]) f.querySelector(at)!.textContent = text;
    this.slider.setAttribute('aria-valuetext', `${dated(this.made.days[i].date)}, day ${i + 1} of ${this.made.days.length}${own ? `. ${own.name} ${own.value} ${own.unit}` : ''}`); this.bars.forEach((b, k) => b.classList.toggle('past', k <= i));
  }
  private count() {
    const { came } = this.studio; if (!came) return; const last = this.many - 1, points = new Set([...came.points].map((d) => Math.min(last, Math.max(0, Math.ceil(d) - 1)))); this.bars.forEach((b, k) => b.classList.toggle('point', points.has(k))); if (this.made?.kind) return;
    const n = this.bars.map(() => 0), first = Math.min(...came.pores); for (const d of came.pores) if (d > first + 1e-6) n[Math.min(last, Math.max(0, Math.ceil(d) - 1))]++; const most = Math.max(1, ...n); this.bars.forEach((b, k) => b.style.setProperty('--a', (0.06 + 0.78 * Math.sqrt(n[k] / most)).toFixed(3)));
  }

  // --- what a day did, said at the place on the body where it did it ---

  /** whoever moves its days wants to know what they do: that is said while they move, and for a while after */
  private stirred() { this.stirs = performance.now(); }
  private point() {
    const { studio, made } = this, d = studio.ready && made?.kind ? studio.days : null, now = performance.now(), on = !!d?.trunk && (studio.playing || now - this.stirs < 4200); this.told += ((on ? 1 : 0) - this.told) * 0.12;
    const seen = this.told > 0.01 && d?.trunk; for (const e of [this.mark, this.across, this.figure]) e.style.opacity = seen ? this.told.toFixed(3) : '0'; if (!seen) { for (const e of this.tags) e.style.opacity = '0'; this.cover = null; return; }
    const T = d.trunk!, A = d.across!, t = studio.at, box = this.root.getBoundingClientRect(), c = this.root.querySelector('canvas')!.getBoundingClientRect(), ox = c.left - box.left, oy = c.top - box.top; let i = 0; while (i + 11 < T.length && T[i + 11] <= t) i += 6;
    const f = i + 11 < T.length ? Math.min(1, Math.max(0, (t - T[i + 5]) / (T[i + 11] - T[i + 5]))) : 0, of = (from: Float32Array, k: number) => (f ? mix(from[i + k], from[i + 6 + k], f) : from[i + k]), put = (x: number, y: number, z: number) => { const p = studio.onPage(x, y, z); return [p[0] + ox, p[1] + oy]; };
    // (what the water did that day is how broad this slice is, or how far it stands open: that is measured from the one end to the other)
    const [up, low] = [put(of(A, 0), of(A, 1), of(A, 2)), put(of(A, 3), of(A, 4), of(A, 5))].sort((p, q) => p[1] - q[1]), [x, y, z, w] = [0, 1, 2, 3].map((k) => of(T, k)), mid = put(x, y, z)[1], top = Math.min(up[1], put(x + w, y, z)[1], put(x - w, y, z)[1]); drawn(this.across, up, low);
    // (from the day in the chart a line goes up to it)
    const m = this.month.getBoundingClientRect(), foot = [m.left - box.left + t / this.many * m.width, m.top - box.top + 2]; drawn(this.mark, low, foot);
    // (and on, to over the body, where the reading stands: beside the end of the line, on the side that has not grown yet; and where there is no more room for it there it slides back over that end, and stands on it, clear of what lies under it)
    const sides: [number[], number[]][] = []; for (let k = 0; k <= i; k += 6) sides.push(made!.kind === 'slit' ? [put(T[k] + T[k + 3], T[k + 1], T[k + 2]), put(T[k] - T[k + 3], T[k + 1], T[k + 2])] : [put(A[k], A[k + 1], A[k + 2]), put(A[k + 3], A[k + 4], A[k + 5])]);
    // (its front is round, and goes on for a little beyond the last slice)
    { const [a, b] = sides[sides.length - 1], c = put(x, y, z), k = Math.max(0, i - 24), back = put(T[k], T[k + 1], T[k + 2]), l = Math.hypot(c[0] - back[0], c[1] - back[1]) || 1, far = 0.75 * Math.min(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, Math.abs(put(x + w, y, z)[1] - c[1])); for (const q of [0.35, 0.7, 0.92]) { const m = Math.sqrt(1 - q * q); sides.push([a, b].map((p) => [0, 1].map((n) => c[n] + (p[n] - c[n]) * m + (c[n] - back[n]) / l * far * q)) as [number[], number[]]); } }
    const says = this.figure.querySelector<HTMLElement>('span')!, wide = says.offsetWidth, high = says.offsetHeight, slide = Math.max(0, up[0] + wide + 22 - box.width), on2 = Math.min(1, slide / 10), from = up[0] + 10 - slide, body = new Outline(sides), clear = Math.min(top, body.edge(from - 8, from + wide + 8, -1));
    const over = Math.max(66, clear - high - 14), pole = over + on2 * (high + 3); this.figure.style.transform = `translate(${up[0].toFixed(1)}px, ${pole.toFixed(1)}px)`; this.figure.style.setProperty('--pole', `${Math.max(0, up[1] - pole).toFixed(1)}px`); says.style.transform = `translate(${(-slide).toFixed(1)}px, ${(over - pole).toFixed(1)}px)`;
    // (and at the last few places where a day did something it says what, unless that is just what stands there already)
    if (!this.cover || this.turns++ % 4 === 0) this.cover = studio.cover(box.width, box.height, ox, oy);
    layTags(this.tags, lately(made!, d.signs, t, this.tags.length, true), t, this.told, (s) => (s.at ? put(...(there(s.at, s.rides, t) as [number, number, number])) : [0, 0]) as [number, number], mid, { l: 0, t: 70, r: box.width, b: foot[1] - 14 }, [[from - 10, over, from + wide, over + high]], [this.cover ?? body]);
  }
}
