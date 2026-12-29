// What moves the stage of one body (src/components/Body.astro): its days, its lights, and the body itself (studio.ts).

import { coloursMade, fromMade, type Made } from './made';
import { css } from './palette';
import type { Light } from './room';
import { Studio, type Hears, type Options } from './studio';
import { dated } from './words';

export class Stage {
  readonly studio: Studio; made: Made | null = null; private root: HTMLElement; private bars: HTMLElement[]; private slider: HTMLInputElement; private at: HTMLElement; private month: HTMLElement; private shown = -1;
  constructor(root: HTMLElement, hears: Hears = {}, o: Options = {}) {
    const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!, play = $<HTMLButtonElement>('.play'), slider = (this.slider = $<HTMLInputElement>('.month input')), first = $('.first') as HTMLElement | null, room = $('.room'); this.root = root; this.bars = [...root.querySelectorAll<HTMLElement>('.bars span')]; this.at = $('.at'); this.month = $('.month');
    const studio = (this.studio = new Studio($<HTMLCanvasElement>('canvas'), {
      ...hears,
      day: (t) => { this.day(t); hears.day?.(t); },
      growing: (day, pores) => { root.toggleAttribute('data-growing', true); hears.growing?.(day, pores); },
      there: () => { root.toggleAttribute('data-growing', false); slider.max = String(studio.last); this.count(); if (first) setTimeout(() => first.classList.add('off'), 400); hears.there?.(); },
      playing: (on) => { play.setAttribute('aria-pressed', String(on)); play.setAttribute('aria-label', on ? 'Pause' : 'Watch it grow'); play.title = on ? 'Pause' : 'Watch it grow'; hears.playing?.(on); },
    }, { ...o, within: () => [room.clientWidth, room.clientHeight] }));
    play.addEventListener('click', () => studio.play(!studio.playing)); slider.addEventListener('input', () => studio.seek(Number(slider.value))); $('.home').addEventListener('click', () => studio.home());
    // (by the keyboard it goes a day at a time)
    slider.addEventListener('keydown', (e) => { const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }[e.key]; if (by) { e.preventDefault(); studio.seek(Math.floor(studio.want - 1e-6) + 1 + by); } });
    for (const b of root.querySelectorAll<HTMLElement>('[data-light]')) b.addEventListener('click', () => this.light(b.dataset.light as Light));
    addEventListener('keydown', (e) => { if (e.key !== ' ' || (e.target as HTMLElement).closest('a, button, input, textarea, select, summary')) return; e.preventDefault(); studio.play(!studio.playing); });
  }
  /** This body is to stand here: read from where it is kept, or grown in view (by itself, if it is another one altogether: `fresh`). Whether it came to be seen: another may have been asked for meanwhile */
  open(made: Made, url?: string, day = 31, fresh = false): Promise<boolean> { this.made = made; this.shown = -1; this.root.style.setProperty('--own', css(coloursMade(made).uHigh)); return this.studio.open(fromMade(made, url && new URL(url, location.href).href), coloursMade(made), day, fresh); }
  /** the same body in other colours */
  colour(made: Made) { this.made = made; const c = coloursMade(made); this.root.style.setProperty('--own', css(c.uHigh)); this.studio.colour(c); }
  light(to: Light) { this.studio.by(to); for (const b of this.root.querySelectorAll<HTMLElement>('[data-light]')) b.setAttribute('aria-pressed', String(b.dataset.light === to)); }
  /** which of its days a time is in */
  of(t: number) { return Math.min((this.made?.days.length ?? 31) - 1, Math.floor(Math.max(0, t - 1e-6))); }

  private day(t: number) {
    this.at.style.transform = `translateX(${(t / 31 * this.month.clientWidth).toFixed(1)}px)`; this.slider.value = String(t); const i = this.of(t); if (i === this.shown || !this.made) return; this.shown = i;
    this.slider.setAttribute('aria-valuetext', `${dated(this.made.days[i].date)}, day ${i + 1} of ${this.made.days.length}`); this.bars.forEach((b, k) => b.classList.toggle('past', k <= i));
  }
  private count() {
    const { came } = this.studio; if (!came) return; const n = this.bars.map(() => 0), first = Math.min(...came.pores); for (const d of came.pores) if (d > first + 1e-6) n[Math.min(30, Math.max(0, Math.ceil(d) - 1))]++; const most = Math.max(1, ...n), points = new Set([...came.points].map((d) => Math.min(30, Math.max(0, Math.ceil(d) - 1))));
    this.bars.forEach((b, k) => { b.style.setProperty('--a', (0.06 + 0.78 * Math.sqrt(n[k] / most)).toFixed(3)); b.classList.toggle('point', points.has(k)); });
  }
}
