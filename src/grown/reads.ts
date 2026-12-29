// The readings beside a body (src/components/Month.astro) go with its days: one line through all of them, at the day it stands at, and the
// reading of that day in figures. Whoever goes over them sees another day's; and whoever takes hold of one takes the body there.

import type { Made } from './made';
import type { Row } from './nature';
import { dated, through, valued, type Through } from './words';

export class Reads {
  private days: Row[]; /** how many days there is room for across it */ private across: number; private all: Through[]; private figures: HTMLElement[]; private shown = -1; private stands = -1; private peek = -1;
  /** `date` is where the day is said that the figures are of; `go` takes the body to a time */
  constructor(private root: HTMLElement, made: Made, private date: HTMLElement, go: (t: number) => void) {
    const days = (this.days = made.days), ACROSS = (this.across = made.kind ? days.length : 31); this.all = through(made); this.figures = [...root.querySelectorAll<HTMLElement>('.value b')];
    for (const plot of root.querySelectorAll<HTMLElement>('.plot')) {
      const time = (e: PointerEvent) => { const { left, width } = plot.getBoundingClientRect(); return Math.min(days.length, Math.max(0.6, ((e.clientX - left) / width) * ACROSS)); }; let held = false;
      plot.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; plot.setPointerCapture(e.pointerId); this.over(-1); go(time(e)); });
      plot.addEventListener('pointermove', (e) => { if (held) go(time(e)); else if (e.pointerType === 'mouse') this.over(this.of(time(e))); });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) plot.addEventListener(end, () => { held = false; }); plot.addEventListener('pointerleave', () => { if (!held) this.over(-1); });
    }
  }
  private of(t: number) { return Math.min(this.days.length - 1, Math.floor(Math.max(0, t - 1e-6))); }
  /** the body stands at a time */
  at(t: number) { this.root.style.setProperty('--at', (t / this.across).toFixed(4)); for (const e of this.root.querySelectorAll<HTMLElement>('.pools i')) e.classList.toggle('is', Number(e.dataset.day) <= t); const i = this.of(t); if (i === this.stands) return; this.stands = i; for (const c of this.root.querySelectorAll('.columns')) [...c.children].forEach((e, k) => e.classList.toggle('is', k <= i)); this.root.querySelectorAll<HTMLElement>('.began').forEach((e) => e.classList.toggle('is', Number(e.dataset.day) <= i)); this.root.querySelectorAll('tbody tr').forEach((e, k) => e.classList.toggle('is', k === i)); this.say(); }
  /** another day is looked at, or none is any more */
  private over(i: number) { if (i === this.peek) return; this.peek = i; this.root.toggleAttribute('data-peek', i >= 0); if (i >= 0) this.root.style.setProperty('--peek', ((i + 0.5) / this.across).toFixed(4)); this.say(); }
  private say() { const i = this.peek >= 0 ? this.peek : this.stands; if (i < 0 || i === this.shown) return; this.shown = i; this.date.textContent = dated(this.days[i].date); this.all.forEach((r, k) => { const text = valued(r, r.values[i]); if (this.figures[k].textContent !== text) this.figures[k].textContent = text; }); }
  /** on which of its days a point of it began: a dot on the wind of each */
  began(points: ArrayLike<number>) {
    const r = this.all.find((a) => a.key === 'wind'), row = this.root.querySelector<HTMLElement>('[data-key="wind"]'); if (!r || !row) return; const plot = row.querySelector('.plot')!, name = row.querySelector('.name')!; plot.querySelectorAll('.began').forEach((e) => e.remove());
    for (const i of new Set(Array.from(points, (d) => Math.min(this.days.length - 1, Math.max(0, Math.ceil(d) - 1))))) { const e = document.createElement('i'); e.className = 'began'; e.dataset.day = String(i); e.style.left = `${((i + 0.5) / this.across) * 100}%`; e.style.top = `${100 - (100 * ((r.values[i] ?? 0) - r.from)) / (r.to - r.from)}%`; e.classList.toggle('is', i <= this.stands); plot.append(e); }
    if (!name.querySelector('.means')) { const s = document.createElement('span'), k = document.createElement('i'); s.className = 'means'; k.className = 'key'; s.append(k, 'a point began'); name.append(s); }
  }
}
