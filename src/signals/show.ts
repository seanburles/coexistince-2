// Readings, drawn. Any element marked data-reading="rain" (or tide, moon…) is filled with
// that reading: its value, what kind of truth it is and when, where it came from, and a
// small trace of what led up to it. Any element marked data-drive is filled with the
// invented variable the reading becomes.

import type { Sample, Signals } from './types';
import { clock, stamp, state } from './read';
import { drive, type Reading } from './drive';

const NS = 'http://www.w3.org/2000/svg';
const el = (name: string, at: Record<string, string | number>) => {
  const e = document.createElementNS(NS, name);
  for (const k in at) e.setAttribute(k, String(at[k]));
  return e;
};

interface Kind { draw: 'bars' | 'line' | 'stems'; title: string; unit: string; digits: number; floor?: number; top?: number; now?: boolean }
const KINDS: Record<string, Kind> = {
  rain: { draw: 'bars', title: 'Rain each hour, last two days', unit: 'mm', digits: 1, floor: 0, top: 2 },
  humidity: { draw: 'line', title: 'Humidity, last two days', unit: '%', digits: 0 },
  wind: { draw: 'line', title: 'Wind, last two days', unit: 'km/h', digits: 1 },
  gust: { draw: 'line', title: 'Hardest gust of each hour, last two days', unit: 'km/h', digits: 0 },
  temperature: { draw: 'line', title: 'Temperature, last two days', unit: '°C', digits: 1 },
  soil: { draw: 'line', title: 'Water in the soil, last two days', unit: '%', digits: 0, floor: 0, top: 45 },
  rainMonth: { draw: 'bars', title: 'Rain, day by day, last thirty days', unit: 'mm', digits: 1, floor: 0 },
  temperatureMonth: { draw: 'line', title: 'Mean temperature, day by day, last thirty days', unit: '°C', digits: 1 },
  waves: { draw: 'line', title: 'Wave height, last two days', unit: 'm', digits: 1, floor: 0, top: 2 },
  seaLevel: { draw: 'line', title: 'Sea level by the model, last two days', unit: 'm', digits: 2 },
  river: { draw: 'line', title: 'Flow of the river, day by day, last thirty days', unit: 'm³/s', digits: 1, floor: 0 },
  dust: { draw: 'line', title: 'Dust in the air, last two days', unit: 'µg/m³', digits: 0, floor: 0, top: 50 },
  smoke: { draw: 'line', title: 'Fine particles in the air, last two days', unit: 'µg/m³', digits: 0, floor: 0, top: 25 },
  tide: { draw: 'line', title: 'Water level, last 24 hours', unit: 'm', digits: 2 },
  moon: { draw: 'line', title: 'Lit part of the moon, a fortnight either side of now', unit: '%', digits: 0, floor: 0, top: 1, now: true },
  quake: { draw: 'stems', title: 'Earthquakes of M 2.5 and over, last 24 hours', unit: 'M', digits: 1, floor: 2.5, top: 6 },
};

/** A small chart of a reading's trace, with a line under it that reads out whatever is pointed at. */
export function drawTrace(fig: HTMLElement, s: Sample) {
  const kind = KINDS[s.id], pts = s.trace;
  if (!kind || !pts || pts.length < 2) { fig.hidden = true; return; }
  fig.hidden = false;
  const svg = fig.querySelector('svg')!, out = fig.querySelector<HTMLElement>('[data-r="point"]')!;
  fig.querySelector('[data-r="title"]')!.textContent = kind.title;
  const W = Math.max(120, svg.clientWidth || 300), H = 64, top = 7, base = H - 3;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const vs = pts.map((p) => p[1]);
  let lo = kind.floor ?? Math.min(...vs), hi = Math.max(kind.top ?? -Infinity, ...vs);
  if (kind.floor === undefined) { const pad = Math.max((hi - lo) * 0.12, 1e-6); lo -= pad; hi += pad; }
  // (a month with no rain at all still has a scale to be drawn on)
  if (!(hi > lo)) hi = lo + 1;
  const t0 = pts[0][0], t1 = pts[pts.length - 1][0];
  const X = (t: number) => 2 + ((t - t0) / (t1 - t0)) * (W - 4);
  const Y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - top);
  const say = (v: number) => (s.id === 'moon' ? `${(v * 100).toFixed(0)}%` : `${v.toFixed(kind.digits)} ${kind.unit}`);

  svg.replaceChildren(el('line', { x1: 0, x2: W, y1: base + 0.5, y2: base + 0.5, stroke: 'var(--edge)', 'stroke-width': 1 }));
  if (kind.draw === 'bars') {
    const w = Math.max(1.5, (W - 4) / pts.length - 2);
    for (const [t, v] of pts) if (v > 0) svg.append(el('rect', { x: X(t) - w / 2, y: Y(v), width: w, height: base - Y(v), rx: Math.min(2, w / 2), fill: 'var(--peach)' }));
  } else if (kind.draw === 'stems') {
    for (const [t, v] of pts) {
      svg.append(el('line', { x1: X(t), x2: X(t), y1: base, y2: Y(v), stroke: 'var(--peach)', 'stroke-width': 1, opacity: 0.5 }));
      svg.append(el('circle', { cx: X(t), cy: Y(v), r: 2.5, fill: 'var(--peach)' }));
    }
  } else {
    svg.append(el('path', { d: pts.map(([t, v], i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join(''), fill: 'none', stroke: 'var(--peach)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  }
  // where now is: the end of the trace, or the middle of a cycle that runs on past it
  const nowT = kind.now ? Date.parse(s.valid) : t1, nowV = kind.now ? s.value : vs[vs.length - 1];
  if (kind.draw !== 'stems') svg.append(el('circle', { cx: X(nowT), cy: Y(nowV), r: 4, fill: 'var(--paper)', stroke: 'var(--ground)', 'stroke-width': 2 }));

  const hair = el('line', { y1: 0, y2: base, stroke: 'var(--soft)', 'stroke-width': 1, opacity: 0 });
  const dot = el('circle', { r: 4, fill: 'var(--peach)', stroke: 'var(--ground)', 'stroke-width': 2, opacity: 0 });
  svg.append(hair, dot);
  const rest = `${say(Math.min(...vs))} to ${say(Math.max(...vs))}`;
  out.textContent = rest;
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${kind.title}: from ${rest}, now ${say(nowV)}.`);
  svg.onpointermove = (e) => {
    const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    for (let i = 1; i < pts.length; i++) if (Math.abs(X(pts[i][0]) - x) < Math.abs(X(pts[best][0]) - x)) best = i;
    const [t, v] = pts[best];
    for (const m of [hair, dot]) m.setAttribute('opacity', '1');
    hair.setAttribute('x1', String(X(t))); hair.setAttribute('x2', String(X(t)));
    dot.setAttribute('cx', String(X(t))); dot.setAttribute('cy', String(Y(v)));
    out.textContent = `${say(v)} · ${clock(t)}`;
  };
  svg.onpointerleave = () => {
    for (const m of [hair, dot]) m.setAttribute('opacity', '0');
    out.textContent = rest;
  };
}

const put = (root: Element, key: string, text: string) => root.querySelectorAll(`[data-r="${key}"]`).forEach((n) => (n.textContent = text));

/**
 * Fill everything on the page that shows a reading or what a reading becomes.
 *
 * A body made in the dashboard answers to readings of its own, from a place of its own. What
 * shows those is marked data-own, and is filled only when that mark is given here, with that
 * place's readings: the park's are never written into it.
 */
export function showSignals(s: Signals, root: ParentNode = document, own?: string) {
  const mine = (box: Element) => (box.closest<HTMLElement>('[data-own]')?.dataset.own ?? undefined) === own;
  root.querySelectorAll<HTMLElement>('[data-reading]').forEach((box) => {
    const r = s.samples[box.dataset.reading!];
    if (!r || !mine(box)) return;
    box.dataset.state = state(r);
    put(box, 'value', r.text);
    put(box, 'name', r.name);
    put(box, 'place', r.place);
    put(box, 'stamp', stamp(r));
    put(box, 'note', r.note ?? '');
    box.querySelectorAll<HTMLAnchorElement>('[data-r="link"]').forEach((a) => { a.href = r.link; a.textContent = r.provider; });
    const fig = box.querySelector<HTMLElement>('figure');
    if (fig) drawTrace(fig, r);
  });
  root.querySelectorAll<HTMLElement>('[data-drive]').forEach((box) => {
    const d = mine(box) ? drive(box.dataset.drive as Reading, s) : null;
    if (!d) return;
    put(box, 'drive-name', d.name);
    put(box, 'drive-value', d.text);
    put(box, 'drive-says', d.says);
    box.querySelectorAll<HTMLElement>('[data-r="drive-bar"]').forEach((b) => (b.style.width = `${(d.value * 100).toFixed(0)}%`));
  });
}
