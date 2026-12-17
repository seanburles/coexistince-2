// The map a maker chooses a reading on. What a body answers to while it is shown may be read
// anywhere: at one of the places a body can be made from, or at a station chosen for the one
// thing it is known for (see signals/spots.ts). Choosing a place asks for what can be read
// there now, and choosing one of those readings binds it.
//
// The page draws the map, the pins and the names (dashboard/creator.astro); this turns them on.

import { MEASURES, sampleFor, standing, type Measure, type Standing } from '../signals/bind';
import { KINDS, MEASURE_OF, SPOTS, project, spotOf, type Spot } from '../signals/spots';
import type { Sample, Signals } from '../signals/types';

export type Channel = 'mass' | 'reach';
interface Wire {
  /** what a place reads now */
  hear: (id: string) => Promise<Signals | null>;
  /** what is asked of the whole world (earthquakes), as the page has it */
  world: () => Signals | null;
  /** what this part of the body answers to already */
  bound: (c: Channel) => { place: string; measure: string } | null;
  /** the place the body is being made from */
  home: () => string;
  choose: (c: Channel, place: string, measure: string) => void;
}

const NS = 'http://www.w3.org/2000/svg';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const draw = (tag: string, at: Record<string, string | number>) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); return e; };
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const where = (s: Spot) => `${Math.abs(s.lat).toFixed(1)}° ${s.lat < 0 ? 'S' : 'N'}, ${Math.abs(s.lon).toFixed(1)}° ${s.lon < 0 ? 'W' : 'E'}`;
const kindOf = (s: Spot) => (s.made ? 'made' : s.known ?? '');

/** what led up to now, small: the line, its usual level across it, and now as a dot */
function mini(st: Standing): SVGElement {
  const pic = draw('svg', { viewBox: '0 0 66 24', 'aria-hidden': 'true' });
  const tr = st.trace, t0 = tr[0][0], t1 = tr.at(-1)![0], span = st.high - st.low;
  const X = (t: number) => 2 + ((t - t0) / Math.max(1, t1 - t0)) * 60, Y = (v: number) => (span < 1e-9 ? 12 : 21 - ((v - st.low) / span) * 18);
  pic.append(
    draw('line', { x1: 0, x2: 66, y1: Y(st.mean), y2: Y(st.mean) }),
    draw('polyline', { points: tr.map(([t, v]) => `${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(' ') }),
    draw('circle', { r: 2.6, cx: X(t1), cy: Y(st.value) }),
  );
  return pic;
}

/** why a place has no such reading */
const missing = (m: Measure) => (m.id === 'seaLevel' || m.id === 'waves' ? 'No open sea beside it' : m.id === 'river' ? 'No river in the model here' : 'Not to be read here just now');

export function wireAtlas(w: Wire) {
  const found = document.getElementById('atlas') as HTMLDialogElement | null;
  if (!found) return { open: (_c: Channel) => {} };
  const box = found;
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => box.querySelector<T>(q)!;
  const pins = [...box.querySelectorAll<HTMLButtonElement>('.pin')], names = [...box.querySelectorAll<HTMLButtonElement>('#atlas-names button')], kinds = [...box.querySelectorAll<HTMLButtonElement>('[data-kind]:not(.pin):not([data-spot])')];
  const tip = $('#atlas-tip'), here = $('#atlas-here'), rows = $('#atlas-readings'), near = $('#atlas-near');
  const at = new Map(SPOTS.map((s) => [s.id, project(s.lon, s.lat)]));
  let channel: Channel = 'mass', pick = '', kind = 'all';

  const passes = (s: Spot) => kind === 'all' || kindOf(s) === kind;

  /** a label over a pin, kept inside the map at its edges */
  function label(p: HTMLElement, s: Spot, more: boolean) {
    const [x, y] = at.get(s.id)!;
    p.replaceChildren(s.name);
    if (more) p.append(el('span', '', ` · ${s.made ? 'a body is made here' : KINDS[s.known!].toLowerCase()}`));
    p.style.left = `${x * 100}%`; p.style.top = `${y * 100}%`;
    p.classList.toggle('left', x > 0.7); p.classList.toggle('right', x < 0.3); p.classList.toggle('under', y < 0.14 && x >= 0.3 && x <= 0.7);
    p.hidden = false;
  }

  function filter(k: string) {
    kind = k;
    for (const b of kinds) b.setAttribute('aria-pressed', String(b.dataset.kind === k));
    for (const p of pins) p.classList.toggle('out', k !== 'all' && p.dataset.kind !== k);
    for (const n of names) n.hidden = k !== 'all' && n.dataset.kind !== k;
  }

  function reading(s: Spot, m: Measure, sample: Sample | undefined, known: boolean): HTMLButtonElement {
    const b = el('button', 'reading'), st = standing(sample, m), had = w.bound(channel), on = !!had && had.measure === m.id && (m.world || had.place === s.id);
    const name = el('b', '', m.name);
    if (on) name.append(el('em', '', 'bound now')); else if (known) name.append(el('em', '', 'known for this'));
    b.append(name);
    b.classList.toggle('on', on);
    if (m.event) {
      // (earthquakes are not read at a place: each one, anywhere, is a shock)
      const n = sample?.trace?.length ?? 0;
      b.append(el('span', 'now', sample ? sample.text : 'None could be read just now'), el('span', 'stands', sample ? `Anywhere on Earth · ${n} in the last day · each is a shock to it` : ''));
      b.disabled = !sample;
    } else if (!st || !sample) {
      b.append(el('span', 'now', missing(m)));
      b.disabled = true;
    } else {
      const pct = Math.round(Math.abs(st.z) * 100);
      b.append(mini(st), el('span', 'now', sample.text), el('span', 'stands', pct < 4 ? 'At its usual level' : `${pct}% of the way ${st.z > 0 ? 'up to the most' : 'down to the least'} it has lately been`));
    }
    b.title = m.what;
    b.addEventListener('click', () => { w.choose(channel, s.id, m.id); box.close(); });
    return b;
  }

  async function select(id: string, look = false) {
    const s = spotOf(id);
    if (!s) return;
    pick = id;
    tip.hidden = true;
    for (const p of pins) p.setAttribute('aria-pressed', String(p.dataset.spot === id));
    for (const n of names) n.setAttribute('aria-pressed', String(n.dataset.spot === id));
    label(here, s, false);
    $('#atlas-name').textContent = s.name;
    $('#atlas-region').textContent = `${s.region} · ${where(s)}`;
    $('#atlas-note').textContent = s.made ? `${cap(s.note ?? '')}. A body can be made from this place.` : s.note ?? '';
    // (pins that lie on each other on the map: the others are offered by name)
    const [x, y] = at.get(id)!, close = SPOTS.filter((o) => o.id !== id && Math.hypot((at.get(o.id)![0] - x) * 1000, (at.get(o.id)![1] - y) * 487) < 14);
    near.hidden = close.length === 0;
    near.replaceChildren('Close by: ', ...close.map((o) => { const b = el('button', '', o.name); b.addEventListener('click', () => select(o.id)); return b; }));
    if (look) pins.find((p) => p.dataset.spot === id)?.focus({ preventScroll: true });
    rows.replaceChildren(el('p', 'wait', 'Reading…'));
    const got = await w.hear(id);
    if (pick !== id) return;
    rows.replaceChildren();
    if (!got) { rows.append(el('p', 'wait', 'It could not be read just now. Choose it again in a minute.')); return; }
    // (what the place is known for comes first)
    const first = s.known ? MEASURE_OF[s.known] : '';
    const order = [...MEASURES].sort((a, b) => Number(b.id === first) - Number(a.id === first));
    for (const m of order) rows.append(reading(s, m, sampleFor(m, got, w.world()), m.id === first));
  }

  for (const p of pins) {
    const s = spotOf(p.dataset.spot)!;
    p.addEventListener('click', () => select(s.id));
    // (the one that is chosen is named already)
    const show = () => { if (s.id !== pick) label(tip, s, true); }, hide = () => { tip.hidden = true; };
    p.addEventListener('pointerenter', show); p.addEventListener('pointerleave', hide);
    p.addEventListener('focus', show); p.addEventListener('blur', hide);
  }
  for (const n of names) n.addEventListener('click', () => select(n.dataset.spot!));
  for (const b of kinds) b.addEventListener('click', () => {
    filter(b.dataset.kind!);
    // (if what was chosen is no longer shown, the first that is takes its place)
    const s = spotOf(pick);
    if (s && !passes(s)) { const to = SPOTS.find(passes); if (to) select(to.id); }
  });
  $('#atlas-close').addEventListener('click', () => box.close());
  // (a click on the dark round it closes it, as a click outside anything does)
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });

  return {
    open(c: Channel) {
      channel = c;
      $('#atlas-for').textContent = c === 'mass' ? 'What its body answers to' : 'What its tendrils answer to';
      filter('all');
      tip.hidden = true;
      box.showModal();
      const had = w.bound(c);
      select(spotOf(had?.place) ? had!.place : w.home(), true);
    },
  };
}
