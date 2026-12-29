// The working of the Creator as it was before the grown bodies (its page is pages/dashboard/creator-before.astro).
//
// One body is on the stage. It is made from a place and its weather, as a body always was,
// with what the maker has asked laid over that (see model/design.ts). The weather it was
// made from is kept with it, so the same body can be made again whatever the weather does
// after. Two things on it may each answer to a reading of their own while it is shown
// (see signals/bind.ts), and what really led up to now can be played back quickly.

import * as THREE from 'three';
import { createStage, growBody, type Body, type By, type Inner, type Levels, type Look, type Stage } from '../stage/stage';
import { growSolidAside, type Print } from '../body/grow';
import { creature, hueName, levelsAt, RETURNED, type Creature, type Place, type Weather } from '../model/creature';
import { plain, whole, ARM_OF, ARMS, GROWS, MOVES, SHAPES, WALLS, type Bind, type Design, type Grow, type Growth, type Nudge, type Push, type Surface } from '../model/design';
import { ATTRS, CLOCKS, GROWS_BY, GROWTHS, LAYERS, SOURCES, handFor, movedTo, source, stands as standsAt, usual, type Attr, type AttrId, type GrowthKey, type GrowthKind } from '../model/layers';
import type { ArmKind } from '../body/arms';
import type { Move, MoveKey } from '../body/membranes';
import { FINISHES } from '../body/bone';
import { toLch } from '../body/colour';
import type { Recipe } from '../body/shell';
import { carried, showCarried, wireLights } from '../stage/lights';
import { clock } from '../signals/read';
import { about, measure, sampleFor, shock, standing, type Measure, type Standing } from '../signals/bind';
import { download, inspect, toSTL } from '../export/stl';
import type { Sample, Signals } from '../signals/types';
import { weatherOf } from '../signals/weather';
import world from '../data/places.json';
import { heardAs, spotName } from '../signals/spots';
import { wireAtlas } from './atlas';
import { grown, shown as sight } from '../shown';

type Stuff = 'water' | 'food' | 'charge' | 'spores';
type Reach = 'strand' | 'vines' | 'drop' | 'swarm';
type WordKey = 'signal' | 'action' | 'innerName' | 'exoskeleton' | 'innerBody' | 'response' | 'encounter';
type Words = Record<WordKey, string>;
interface Shown { recipe: Recipe; inner: Inner; look: Look; scale: number; build: string; cross?: [string, string] }
interface Life { carries: Stuff; needs: Stuff[]; harmed: Stuff[]; reaches: Reach; hunts: boolean; gives?: unknown }
interface Kept { id: string; name: string; updated: string; specimen?: string; publishedAt?: string; from?: string; design: Design; body: Shown; life: Life; words: Words; reading: string; view?: [number, number, number] }

const places = world.places as Place[];
const placeOf = (id: string) => places.find((p) => p.id === id) ?? places[0];
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const all = <T extends HTMLElement = HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const list = (a: string[]) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
// (a new body is numbered from `RETURNED` on: it is thrown for among the first builds, wears a palette its place
// weights, and has wings only where its place is known for a winged animal. See creature.ts. A body kept before has a
// lower number, and is the body it was)
const fresh = () => RETURNED + Math.floor(Math.random() * 300000000);
/** The six weights that came with the later builds, and the kind of body each is still offered for: both have pearls, and a butterfly its feelers. (How long a medusa's sheets are, or a butterfly's fans, is under Wings: `Wings.long`.) */
const LATER: Partial<Record<keyof Push, ('medusa' | 'butterfly')[]>> = { veined: [], veiled: [], pearled: ['medusa', 'butterfly'], fanned: [], horned: ['butterfly'], sheeted: [] };
const query = new URLSearchParams(location.search);
const host = $('stage');

// --- what is being made ---
// (`?turn=` asks for one body of the place by its number, so the same one can be looked at twice)
let design: Design = plain(placeOf(query.get('place') ?? '').id, Math.floor(Number(query.get('turn'))) > 0 ? Math.floor(Number(query.get('turn'))) : fresh());
let shown: Shown | null = null, made: Creature | null = null, body: Body | null = null, kept: Kept | null = null;
/** the nudges that move nothing on this body, the way each was moved (see `show`) */
const still = new Set<keyof Nudge>();
let weather: Weather | null = null, readAt: string | null = null;
let life: Life = { carries: 'water', needs: ['food', 'charge'], harmed: [], reaches: 'drop', hunts: false };
const words: Words = { signal: '', action: '', innerName: '', exoskeleton: '', innerBody: '', response: '', encounter: '' };
/** what the maker has written or chosen themself: it is not written over */
const own = new Set<string>();
let dirty = false, asked = 0, mm = 120, levels: Levels = {}, wait = 3, faced = false;
/** what the last look over its skeleton found: one closed piece, or not. Null while it has not been looked over */
let printable: boolean | null = null;
/** whether the sheets its frames hold are printed with it, where it holds any: the maker's choice, kept from one body to the next */
let withSheets = true;
/** each body's skeleton with its sheets laid into it, once that has been made (and being made); and what Download gives just now */
const prints = new WeakMap<Body, Print | null>(), making = new WeakMap<Body, Promise<Print | null>>();
let printing: { geometry: THREE.BufferGeometry; sheets: boolean } | null = null;
/** whether the print panel is on the screen, and whether a body is waiting for it to be: sheets are laid into a skeleton only while it is looked at */
let printSeen = false, printWaits = false;

// --- the page says what it has done ---
let hide = 0;
const tell = (text: string, bad = false) => {
  const say = $('say');
  say.textContent = text; say.classList.toggle('bad', bad); say.classList.add('on');
  clearTimeout(hide);
  hide = window.setTimeout(() => say.classList.remove('on'), bad ? 6500 : 2800);
};
const api = async (url: string, method = 'GET', body?: unknown) => {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const got = await r.json().catch(() => ({}));
  if (r.status === 401) { location.href = `/login?to=${encodeURIComponent(location.pathname + location.search)}`; throw new Error('Sign in first.'); }
  if (!r.ok) throw new Error(got.error ?? 'It could not be done.');
  return got;
};
function status() {
  const el = $('status');
  const at = kept ? new Date(kept.updated).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';
  el.textContent = !kept ? 'Not kept yet' : `${dirty ? 'Changed since it was kept' : `Kept ${at}`}${kept.specimen ? ` · published as ${kept.specimen}` : ' · not published'}`;
  el.classList.toggle('on', dirty || !kept);
  $<HTMLButtonElement>('publish').textContent = kept?.specimen ? 'Publish again' : 'Publish';
}
const touch = () => { dirty = true; status(); };
// (a working aid, ?still, leaves without asking: it is how the page is looked over by a machine)
addEventListener('beforeunload', (e) => { if (dirty && shown && !query.has('still')) e.preventDefault(); });

// --- the stage ---
let stage: Stage | null = null;
try {
  stage = createStage(host.querySelector('canvas')!, { motes: true, turn: true });
} catch {
  host.querySelector('.growing')!.textContent = 'This device cannot draw the body.';
  host.querySelector<HTMLElement>('.under')!.hidden = true;
}
if (stage) wireLights(stage);

// --- readings: each place's, and the world's, asked for when wanted and kept ten minutes ---
const heard = new Map<string, { at: number; s: Signals | null }>();
let globe: Signals | null = null, quakeSeen: string | null = null;
async function hear(id: string, again = false): Promise<Signals | null> {
  const had = heard.get(id);
  if (had && !again && Date.now() - had.at < 540000) return had.s;
  try {
    const r = await fetch(`/api/place/${id}.json`, { signal: AbortSignal.timeout(12000) });
    const s = r.ok ? ((await r.json()) as Signals) : null;
    heard.set(id, { at: Date.now(), s: s ?? had?.s ?? null });
  } catch {
    heard.set(id, { at: Date.now() - 480000, s: had?.s ?? null });
  }
  return heard.get(id)!.s;
}
async function hearWorld() {
  try {
    const r = await fetch('/api/signals.json');
    if (!r.ok) return;
    globe = (await r.json()) as Signals;
    const q = globe.samples.quake;
    // an earthquake that has happened since the page last looked is a shock to a body that answers to them
    if (q?.event && quakeSeen !== null && q.event !== quakeSeen && answersToQuakes() && !play) { body?.jolt(shock(q.value)); said(`Earthquake · ${q.text} · ${q.note ?? ''}`, 9); }
    if (q?.event) quakeSeen = q.event;
  } catch { /* the next asking may fare better */ }
}

// --- what it answers to while it is shown ---
type Channel = 'mass' | 'reach';
const stands: Record<Channel, { m: Measure; st: Standing | null; sample: Sample | undefined } | null> = { mass: null, reach: null };
let play: { t: number; dur: number; next: number } | null = null;
let shook = { at: 0, text: '', left: 0 };
const answersToQuakes = () => design.mass?.measure === 'quake' || design.reach?.measure === 'quake';
/** where a channel's reading stands just now: as it is, or as it was at this point of what is being played back */
function zOf(c: Channel): { z: number; v: number; t: number } | null {
  const s = stands[c];
  if (!s?.st) return null;
  const st = s.st;
  if (!play) return { z: st.z, v: st.value, t: Date.parse(st.sample.valid) };
  const tr = st.trace, t = tr[0][0] + play.t * (tr.at(-1)![0] - tr[0][0]);
  let i = 0;
  while (i + 2 < tr.length && tr[i + 1][0] < t) i++;
  const f = clamp((t - tr[i][0]) / Math.max(1, tr[i + 1][0] - tr[i][0])), v = tr[i][1] + (tr[i + 1][1] - tr[i][1]) * f;
  return { z: about(v, st.mean, st.low, st.high, s.m.least), v, t };
}

let eventFor = 0;
function said(text: string, secs = 6) { $('event').textContent = text; eventFor = secs; }

stage?.each((dt) => {
  // (a maker's room is always lit as by day: a picture taken here is not darker for being taken at night)
  stage!.exposure += (1.05 - stage!.exposure) * (1 - Math.exp(-dt / 1.5));
  if (eventFor > 0 && !play && (eventFor -= dt) <= 0) $('event').textContent = '';
  if (!body) return;
  body.feed(levels);
  body.flow.levels = carried(levels);
  showCarried(body.flow.levels);
  const wet = levels.wet ?? 0.5;
  if (body.strands) body.strands.flow = wet * 2 - 1;
  // what it answers to: its body by one reading, its tendrils by another
  if (play) {
    play.t += dt / play.dur;
    // each earthquake of the day played back is a shock, as it comes
    const q = globe?.samples.quake?.trace;
    if (answersToQuakes() && q && q.length > 1) {
      const now = q[0][0] + play.t * (q.at(-1)![0] - q[0][0]);
      while (play.next < q.length && q[play.next][0] <= now) { body.jolt(shock(q[play.next][1])); shook = { at: q[play.next][0], text: `earthquake, M ${q[play.next][1].toFixed(1)}`, left: 1.4 }; play.next++; }
    }
    if (play.t >= 1) stop();
  }
  const m = zOf('mass'), r = zOf('reach');
  body.swell = m ? m.z : null;
  body.reach = r ? clamp(0.5 + 0.5 * r.z) : null;
  if (play) {
    // (a shock is named for a moment beside the readings, so it is seen to be what moved it)
    const quake = shook.left > 0 ? shook.text : null;
    shook.left -= dt;
    const line = [m && `${stands.mass!.m.name} ${fmt(m.v, stands.mass!.sample!)}`, r && `${stands.reach!.m.name} ${fmt(r.v, stands.reach!.sample!)}`, quake].filter(Boolean);
    const t = m?.t ?? r?.t ?? (quake ? shook.at : 0);
    if (line.length > 0 && t) $('event').textContent = `Playing · ${clock(t)} · ${line.join(' · ')}`;
    for (const c of ['mass', 'reach'] as Channel[]) moveDot(c);
  }
  if (body.tissue) {
    body.tissue.pressure = 0.12 + 0.6 * Math.max(wet, 0.85 * (levels.flow ?? 0), m ? clamp(0.5 + 0.5 * m.z) : 0);
    if (!stage!.calm && (wait -= dt) <= 0) { wait = 14 - 8 * wet + Math.random() * 4; body.tissue.press(0.7 + 0.6 * wet + Math.random() * 0.25); }
  }
});
function stop() {
  play = null;
  if (body) body.follow = 5;
  $('play').textContent = 'Play what led up to now';
  $('playsays').textContent = '';
  $('event').textContent = '';
  for (const c of ['mass', 'reach'] as Channel[]) moveDot(c);
}

const fmt = (v: number, s: Sample) => `${Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)}${s.unit ? ` ${s.unit}` : ''}`;
const SX = 320, SY0 = 10, SY1 = 58;
const svg = (name: string, attrs: Record<string, string | number>, text?: string) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text) el.textContent = text;
  return el;
};
const ago = (ms: number) => { const h = ms / 3600000; return h < 36 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} days ago`; };

/** Draw a channel's reading: what led up to now as a line, its usual level across it, and now as a dot. */
function drawBind(c: Channel) {
  const box = document.querySelector<HTMLElement>(`[data-bind="${c}"]`)!, b = design[c];
  const meter = box.querySelector<HTMLElement>('.meter')!, none = box.querySelector<HTMLElement>('[data-none]')!, pic = box.querySelector<SVGSVGElement>('.spark')!;
  box.querySelector<HTMLSelectElement>('[data-measure]')!.value = b?.measure ?? '';
  const at = box.querySelector<HTMLSelectElement>('[data-at]')!;
  at.value = b?.place ?? design.place;
  const m = b ? measure(b.measure) : null;
  at.disabled = !m || !!m.world;
  stands[c] = null;
  meter.hidden = none.hidden = true;
  if (!b || !m) { enablePlay(); return; }
  const sample = sampleFor(m, heard.get(b.place)?.s ?? null, globe);
  const st = standing(sample, m);
  stands[c] = { m, st, sample };
  pic.replaceChildren();
  if (m.event) {
    // things that happen, each a bar as tall as it was strong
    const tr = sample?.trace ?? [];
    if (!sample || tr.length === 0) { none.hidden = false; none.textContent = 'No earthquakes could be read just now.'; enablePlay(); return; }
    const t0 = tr[0][0], t1 = Math.max(tr.at(-1)![0], t0 + 1);
    for (const [t, mag] of tr) { const x = 4 + ((t - t0) / (t1 - t0)) * (SX - 8); pic.append(svg('line', { class: 'bar', x1: x, x2: x, y1: SY1, y2: SY1 - shock(mag) * (SY1 - SY0), opacity: 0.35 + 0.65 * shock(mag) })); }
    pic.append(svg('text', { x: 0, y: 72 }, ago(Date.now() - t0)), svg('text', { x: SX, y: 72, 'text-anchor': 'end' }, 'now'));
    box.querySelector('[data-now]')!.textContent = sample.text;
    box.querySelector('[data-against]')!.textContent = `${sample.note ?? ''} · ${tr.length} in the last day. Each is a shock to it, harder the greater it was.`;
    box.querySelector('[data-source]')!.textContent = `${sample.place} · ${sample.provider} · ${sample.status}`;
    meter.hidden = false;
    enablePlay();
    return;
  }
  if (!st || !sample) {
    none.hidden = false;
    none.textContent = heard.has(b.place) ? `${spotName(b.place)} has no ${m.name.toLowerCase()} to read${m.id === 'seaLevel' || m.id === 'waves' ? ': there is no open sea beside it' : ''}. Choose another place, or another reading.` : 'Reading…';
    enablePlay();
    return;
  }
  const tr = st.trace, t0 = tr[0][0], t1 = tr.at(-1)![0], pad = Math.max(st.high - st.low, m.least, 1e-6) * 0.08, lo = Math.min(st.low, st.mean - m.least / 2) - pad, hi = Math.max(st.high, st.mean + m.least / 2) + pad;
  const X = (t: number) => ((t - t0) / Math.max(1, t1 - t0)) * SX, Y = (v: number) => SY1 - ((v - lo) / (hi - lo)) * (SY1 - SY0);
  const pts = tr.map(([t, v]) => `${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  pic.append(
    svg('polygon', { class: 'fill', points: `0,${Y(st.mean).toFixed(1)} ${pts} ${SX},${Y(st.mean).toFixed(1)}` }),
    svg('line', { class: 'usual', x1: 0, x2: SX, y1: Y(st.mean), y2: Y(st.mean) }),
    svg('polyline', { class: 'line', points: pts }),
    svg('circle', { class: 'dot', r: 4.5, cx: SX, cy: Y(st.value) }),
    svg('text', { x: 0, y: 72 }, ago(t1 - t0)), svg('text', { x: SX, y: 72, 'text-anchor': 'end' }, 'now'),
    svg('text', { x: 4, y: Y(st.mean) - 4 }, `usual · ${fmt(st.mean, sample)}`),
  );
  pic.dataset.lo = String(lo); pic.dataset.hi = String(hi);
  box.querySelector('[data-now]')!.textContent = sample.text;
  const pct = Math.round(Math.abs(st.z) * 100);
  box.querySelector('[data-against]')!.textContent = pct < 4 ? 'At its usual level: at rest' : st.z > 0 ? `${pct}% of the way up to the most it has lately been: ${c === 'mass' ? 'swollen' : 'reaching out'}` : `${pct}% of the way down to the least it has lately been: ${c === 'mass' ? 'drawn in' : 'drawn back'}`;
  box.querySelector('[data-source]')!.textContent = `${sample.place} · ${sample.provider} · ${sample.status}`;
  meter.hidden = false;
  enablePlay();
}
/** the dot follows what is being played back, and goes home to now after */
function moveDot(c: Channel) {
  const s = stands[c], pic = document.querySelector<SVGSVGElement>(`[data-bind="${c}"] .spark`)!, dot = pic.querySelector('.dot');
  if (!s?.st || !dot) return;
  const lo = Number(pic.dataset.lo), hi = Number(pic.dataset.hi), now = zOf(c)!;
  dot.setAttribute('cx', String(play ? play.t * SX : SX));
  dot.setAttribute('cy', String(SY1 - ((now.v - lo) / (hi - lo)) * (SY1 - SY0)));
}
function enablePlay() {
  const can = !!stands.mass?.st || !!stands.reach?.st || (answersToQuakes() && (globe?.samples.quake?.trace?.length ?? 0) > 1);
  $<HTMLButtonElement>('play').disabled = !can;
}
async function bound() {
  // whatever it answers to is asked for where it is
  await Promise.all((['mass', 'reach'] as Channel[]).map((c) => { const b = design[c]; return b && !measure(b.measure)?.world ? hear(b.place) : null; }));
  drawBind('mass'); drawBind('reach');
}

// --- its words, written from the body until the maker writes their own ---
const LIFE: Record<Inner, string> = { chambers: 'pressure chambers', strands: 'capillary strands', mantle: 'a mantle', core: sight.growths ? 'a core with vines' : 'a core', ferro: 'a ferrofluid', none: 'nothing' };
const ACTS: Record<Inner, string> = { chambers: 'Its chambers press against', strands: 'Its strands carry gel from arm to arm inside', mantle: 'Its mantle sends a wave along its seam inside', core: 'Its core draws in and lets go inside', ferro: 'Its dark fluid stands up in spines inside', none: 'Nothing lives inside' };
const STUFF: Record<Stuff, string> = { water: 'moisture', food: 'nutrients', charge: 'charge', spores: 'spores' };
const STUFFS: Stuff[] = ['water', 'food', 'charge', 'spores'];
const THING: Record<string, string> = { nuclei: 'nuclei', cilia: 'hairs', vines: 'vines', drape: 'threads that hang from its bone', fungus: 'fungi on its bone', suckers: 'cups on its ribs', arms: 'arms', membranes: 'thin sheets held out past its skeleton' };
/** how it reaches for another body, in words, where the figures the work makes up for itself are not shown */
const REACHING: Record<Reach, string> = {
  strand: 'When it reaches for another body it puts out one strand, touches, holds for a while, and lets go.',
  vines: 'When it reaches for another body it lets out fine filaments. They find a rib, curl round it, hold for a while, and let go.',
  drop: 'When it reaches for another body it lets a drop of itself across on a thread. The drop closes over a part of the other, and then opens and is drawn home.',
  swarm: 'When it reaches for another body it lets a cloud of small swimmers go. They settle on the other for a while, and come home.',
};
/** the things on a body that it reaches out with */
const reaches = (e: { kind: string }) => ['cilia', 'vines', 'drape', 'arms', 'membranes'].includes(e.kind);
/** how it would meet another, by its kind of body and how it carries itself, where the maker has not said */
function lifeFor(): Life {
  const inner = shown?.inner ?? 'chambers', t = design.temper;
  const carries: Stuff = own.has('carries') ? life.carries : ({ chambers: 'water', strands: 'food', mantle: 'charge', core: 'spores', ferro: 'charge', none: 'water' } as const)[inner];
  const rest = STUFFS.filter((s) => s !== carries);
  const needs = own.has('needs') ? life.needs.filter((s) => s !== carries) : rest.slice(0, 2);
  const spare = rest.filter((s) => !needs.includes(s));
  // (the more fragile, the more of what it has no use for harms it; a robust one is harmed by nothing)
  const harmed = own.has('harmed') ? life.harmed.filter((s) => s !== carries && !needs.includes(s)) : sight.hunting && t.hardy < -0.3 ? spare.slice(0, t.hardy < -0.75 ? 2 : 1) : [];
  const way: Reach = own.has('reaches') ? life.reaches : ({ chambers: 'drop', strands: 'strand', mantle: 'swarm', core: 'vines', ferro: 'strand', none: 'strand' } as const)[inner];
  const first = shown?.look.elements?.find((e) => e.kind !== 'mist');
  // (what it was kept with is kept: whether it hunts, until its boldness is moved; and what it leaves of itself on another)
  return { carries, needs, harmed, reaches: way, hunts: own.has('hunts') ? life.hunts : sight.hunting && t.bold > 0.6, gives: own.has('gives') && life.gives ? life.gives : { kind: 'nuclei', on: 'shell', colour: first?.colour ?? shown?.look.tints?.[0] ?? '#f2d27a', count: 24, size: 0.03 } };
}
/** which of the readings the Exhibition already knows stands for it there */
function readingFor(): string {
  const by: Record<string, string> = { seaLevel: 'level', waves: 'tide', wind: 'wind', gust: 'gust', rain: 'rain', river: 'rainWeek', soil: 'soil', temperature: 'temperature', humidity: 'humidity', moon: 'moon', quake: 'quake' };
  if (design.frozen && kept) return kept.reading;
  const m = design.mass?.measure ?? design.reach?.measure;
  return m ? by[m] : ({ chambers: 'rain', strands: 'humidity', mantle: 'wind', core: 'temperature', ferro: 'moon', none: 'rain' } as const)[shown?.inner ?? 'chambers'];
}
function write(every = false) {
  if (!shown) return;
  const s = shown, at = placeOf(design.place), mass = design.mass, reach = design.reach, m = mass ? measure(mass.measure) : null;
  // (what grows on it is not spoken of while it is hidden: see src/shown.ts. Nor is a reading for its tendrils, where it has none to be seen)
  const has = (s.look.elements ?? []).filter(grown), r = reach && (sight.growths || has.some(reaches)) ? measure(reach.measure) : null;
  // (a reading and where it is read, as one phrase: 'the tide at Bay of Fundy')
  const heardOf = (b: Bind, me: Measure) => (me.world ? `${me.the} anywhere on Earth` : heardAs(me.the, me.id, b.place));
  const bone = s.look.bone && s.look.bone !== 'raw' ? `finished as ${FINISHES[s.look.bone].label.toLowerCase()}` : 'plain, as it grew';
  const named = (hex?: string) => (hex ? hueName(toLch(parseInt(hex.slice(1), 16))[2]) : '');
  // (a soft chambered body is in two colours where there is life about its place: both are named)
  const hue1 = named(s.look.tints?.[0]), hue2 = s.inner === 'chambers' && s.look.soft ? named(s.look.tints?.[1]) : '';
  const hue = hue1 && hue2 && hue2 !== hue1 ? `${hue1} and ${hue2}` : hue1;
  // (its arms are named for the kind they are: tendrils, tentacles with cups, clubs)
  const armed = (e: { arm?: ArmKind }) => (e.arm === 'tentacle' ? 'tentacles with cups along them' : e.arm === 'tendril' ? 'long lit tendrils' : 'clubbed arms');
  const things = [...new Set(has.filter((e) => e.kind !== 'mist').map((e) => (e.kind === 'arms' ? armed(e) : THING[e.kind])))];
  const tendrils = [...new Set(has.filter(reaches).map((e) => (e.kind === 'arms' ? ARMS[e.arm ?? 'club'].name.toLowerCase() : e.kind === 'cilia' ? 'hairs' : e.kind === 'vines' ? 'vines' : e.kind === 'membranes' ? 'sheets' : 'threads')))];
  const says = made?.says ?? '';
  const W: Words = {
    signal: m ? cap(m.world ? m.the : heardOf(mass!, m)) : r ? cap(r.world ? r.the : heardOf(reach!, r)) : `The weather of ${at.name}`,
    action: m?.event ? 'At every earthquake its soft body starts out through its skeleton, and falls back.'
      : m ? `Its soft body swells out through its skeleton as ${m.the} rises, and draws back inside as it falls.`
      : r && !r.event ? `Its ${list(tendrils) || 'tendrils'} reach out as ${r.the} rises, and draw back as it falls.`
      : `${ACTS[s.inner]} ${says ? says.split(/[:,]/)[0].replace(/^(plated|scaled|banded|hooped|slatted|winged|bladed|pleated|lopsided|wrung|veined|beaded|veiled|crested)\b.*/, 'its $1 skeleton').replace(/^hung with sheets\b.*/, 'a skeleton hung with sheets') : 'a net of bone'}.`,
    innerName: LIFE[s.inner].replace(/^a /, ''),
    exoskeleton: `${says ? `${cap(says)}.` : `A net of ${s.recipe.cells} cells${s.recipe.form.lobes ? `, in ${s.recipe.form.lobes} folds` : ''}.`}${s.recipe.needles ? ' Needles stand from it.' : s.recipe.spikes > 0.18 ? ' Many of its junctions are drawn out into spines.' : ''} Its bone is ${bone}. It was made from ${at.name}, ${at.region}.`,
    innerBody: `${cap(LIFE[s.inner])}${hue ? `, ${hue}` : ''}.${things.length ? ` It carries ${list(things)}.` : ''}`,
    response: `${m?.event ? 'Every earthquake of magnitude 2.5 or more, anywhere on Earth, is a shock to it: its soft body starts out through its skeleton and falls back, harder the greater the earthquake.'
      : m ? `Its body answers to ${heardOf(mass!, m)}. Where that usually stands, it is at rest. Above it, ${s.inner === 'chambers' ? 'its chambers stand out through the pores of its skeleton' : 'its soft body swells out through its skeleton'}; below it, it draws back inside.`
      : `It ${sight.growths ? 'grows by' : 'answers to'} the weather of ${at.name} as it stands this hour.`}${r && !r.event ? ` Its ${list(tendrils) || 'tendrils'} answer to ${heardOf(reach!, r)}: out above the usual level, back to stubs below it.` : r?.event && !m?.event ? ' Every earthquake of magnitude 2.5 or more is a shock to it.' : ''}${m || r ? ' The readings are real. How far it moves by them is the work’s own rule, not a measurement.' : ''}`,
    encounter: !sight.simulated ? REACHING[life.reaches] : `It carries ${STUFF[life.carries]}${life.needs.length ? ` and is short of ${list(life.needs.map((n) => STUFF[n]))}` : ''}.${life.hunts ? ' It hunts: it paces about another body and takes what that carries without being offered it.' : design.temper.bold < -0.4 ? ' It is shy: it keeps to itself, and gives only to a body that is short of what it carries.' : ' It gives what it carries to a body that is short of it, and takes what it is short of in return.'}${life.harmed.length ? ` ${cap(list(life.harmed.map((n) => STUFF[n])))} ${life.harmed.length === 1 && life.harmed[0] !== 'spores' && life.harmed[0] !== 'food' ? 'harms' : 'harm'} it.` : design.temper.hardy > 0.4 ? ' Nothing another body carries harms it.' : ''}`,
  };
  for (const k of Object.keys(W) as WordKey[]) if (every || !own.has(`word:${k}`)) words[k] = W[k];
  if (every) for (const k of Object.keys(W)) own.delete(`word:${k}`);
  for (const el of all<HTMLInputElement | HTMLTextAreaElement>('[data-word]')) el.value = words[el.dataset.word as WordKey];
}

// --- layers: what moves what. Every attribute of the body, the reading that moves it and how far (see model/layers.ts);
// and each kind of thing that grows on it. The rows are built once and painted from what is asked ---
// (what the page's own styles are keyed by, so that what is built here is styled as the rest of it is)
const CID = [...$('layers').attributes].find((a) => a.name.startsWith('data-astro-cid-'))?.name;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (CID) e.setAttribute(CID, '');
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}
/** a weight that goes either way from its middle: its name, how far it is moved, its rail, and what its two ends are */
function slider(name: string, less: string, more: string, label: string) {
  const box = el('label', 'slide two'), row = el('span', 'row'), out = el('output'), ends = el('span', 'ends');
  const input = el('input', '', '', { type: 'range', min: '-1', max: '1', step: '0.02', value: '0', 'data-design': '', 'aria-label': label });
  const lo = el('span', '', less), hi = el('span', '', more);
  row.append(el('b', '', name), out); ends.append(lo, hi);
  box.append(row, input, ends);
  return { box, input, out, lo, hi };
}
type Slider = ReturnType<typeof slider>;
/** close to the middle is the middle: a figure is either moved or left alone */
const near0 = (v: number) => (Math.abs(v) < 0.05 ? 0 : v);
const signed = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`);
const pc = (x: number) => `${Math.round(x * 100)}%`;
function setTwo(s: Slider, v: number, zero: string, less?: string, more?: string) {
  s.input.value = String(v);
  s.input.style.setProperty('--lo', `${50 + Math.min(0, v) * 50}%`); s.input.style.setProperty('--hi', `${50 + Math.max(0, v) * 50}%`);
  s.out.textContent = Math.abs(v) < 0.03 ? zero : less && more ? `${v < 0 ? less : more} · ${Math.abs(v).toFixed(2)}` : signed(v);
  s.out.classList.toggle('on', Math.abs(v) >= 0.03);
}
/** its place's own rule for an attribute, on the body as it is built now */
const ownRule = (id: AttrId) => made?.drives.find((d) => d.attr === id)?.own ?? null;
/** what moves an attribute now: the reading a maker gave it, or its place's own rule */
function moves(id: AttrId): { from: string; much: number; mine: boolean } {
  const t = design.ties.find((x) => x.attr === id);
  if (t) return { from: source(t.from) ? t.from : '', much: source(t.from) ? t.much : 0, mine: true };
  const own = ownRule(id);
  return { from: own?.from ?? '', much: own?.much ?? 0, mine: false };
}
/** give an attribute a reading and a weight. Given its place's own rule again, it is the rule's once more */
function tie(id: AttrId, from: string, much: number) {
  const own = ownRule(id), same = own ? own.from === from && Math.abs(own.much - much) < 0.011 : from === '';
  design.ties = design.ties.filter((t) => t.attr !== id);
  if (!same) design.ties.push({ attr: id, from, much: from ? clamp(much, -1, 1) : 0 });
}
const byHand = (a: Attr) => (!a.hand ? 0 : a.layer === 'surface' ? design.surface[a.hand as keyof Surface] ?? 0 : design.nudge[a.hand as keyof Nudge] ?? 0);

/** where an attribute stands by its reading alone, 0 to 1: what its own slider moves it on from */
const putAt = (id: AttrId) => { const now = moves(id), src = source(now.from); return standsAt(src ? src.level(placeOf(design.place), weather ?? usual(placeOf(design.place))) : null, now.much); };
interface Row { attr: Attr; box: HTMLDetailsElement; from: HTMLElement; bar: HTMLElement; gives: HTMLElement; says: HTMLElement; pick: HTMLSelectElement; much: Slider; set?: HTMLInputElement; back: HTMLButtonElement; free: HTMLButtonElement; hue?: { box: HTMLElement; input: HTMLInputElement; out: HTMLElement; free: HTMLButtonElement } }
const rows: Row[] = [];
for (const layer of LAYERS) {
  const sec = el('section', 'layer');
  sec.append(el('h3', '', layer.name), el('p', '', layer.says));
  for (const a of ATTRS.filter((x) => x.layer === layer.id)) {
    const box = el('details', 'drive'), sum = el('summary'), from = el('span', 'from'), bar = el('span', 'bar'), ends = el('span', 'ends2'), gives = el('span', 'gives'), inside = el('div', 'inside'), says = el('p', 'says');
    box.dataset.attr = a.id;
    // its own slider, in the row itself: where it stands, from its least to its most. It is moved along it by hand, with a
    // reading or without one; the lit part of the rail is as far as its reading can carry it, and the mark is where its
    // reading alone puts it. (An attribute that cannot be moved by hand has the rail and the mark, and nothing to take hold of.)
    const set = a.hand ? el('input', '', '', { type: 'range', min: '0', max: '1', step: '0.005', value: '0.5', 'data-design': '', 'aria-label': `${a.name}: where it stands, from ${a.less.toLowerCase()} to ${a.more.toLowerCase()}` }) : undefined;
    bar.append(el('i', 'rail'), el('i', 'span'), el('i', 'moved'), el('i', 'at'));
    if (set) bar.append(set);
    ends.append(el('span', '', a.less), el('span', '', a.more));
    sum.append(el('b', '', a.name), from, bar, ends, gives);
    const picked = el('label'), pick = el('select', 'field', '', { 'data-design': '', 'aria-label': `${a.name}: the reading that moves it` });
    pick.append(new Option('No reading', ''));
    for (const c of CLOCKS) { const g = el('optgroup'); g.label = c; for (const r of SOURCES.filter((x) => x.clock === c)) g.append(new Option(r.name, r.id)); pick.append(g); }
    picked.append(el('span', 'lab', 'Moved by'), pick);
    const much = slider('Weight', 'Falls as the reading rises', 'Rises with the reading', `${a.name}: the weight of its reading`);
    const free = el('button', 'btn quiet', 'Back to its place’s rule', { type: 'button', 'data-design': '' }), back = el('button', 'btn quiet', '', { type: 'button', 'data-design': '' });
    inside.append(el('p', 'says', `${a.says}.`), says, picked, much.box);
    const row: Row = { attr: a, box, from, bar, gives, says, pick, much, set, back, free };
    // the colour of its bone: which colour, beside how much of it
    if (a.id === 'colour') {
      const hb = el('label', 'slide hue'), hr = el('span', 'row'), out = el('output'), input = el('input', '', '', { type: 'range', min: '0', max: '360', step: '1', value: '0', 'data-design': '', 'aria-label': 'The colour its skeleton takes' });
      const back = el('button', 'btn quiet', 'As its finish takes', { type: 'button', 'data-design': '' });
      hr.append(el('b', '', 'Which colour'), out); hb.append(hr, input);
      inside.append(hb, back);
      row.hue = { box: hb, input, out, free: back };
      input.addEventListener('input', () => {
        design.boneHue = Number(input.value);
        // (a finish that takes little colour would not show it: its colour is raised with the first choice of one)
        if (FINISHES[shown?.look.bone ?? 'raw'].stain < 0.4 && design.surface.colour < 0.3) design.surface.colour = 0.6;
        paint();
      });
      input.addEventListener('change', () => remake());
      back.addEventListener('click', () => { design.boneHue = null; remake(); });
    }
    if (a.id === 'hue') inside.append(el('p', 'hint', 'To set its hue outright, whatever any reading says, use Inner body, Its colour.'));
    inside.append(back, free);
    box.append(sum, inside);
    sec.append(box);
    rows.push(row);
    pick.addEventListener('change', () => {
      const now = moves(a.id), own = ownRule(a.id), to = pick.value;
      tie(a.id, to, !to ? 0 : own && own.from === to ? own.much : now.much !== 0 ? now.much : 1);
      paint(); remake();
    });
    much.input.addEventListener('input', () => { const now = moves(a.id); if (now.from) tie(a.id, now.from, near0(Number(much.input.value))); paint(); });
    much.input.addEventListener('change', () => remake());
    const byHandTo = (v: number) => { if (a.layer === 'surface') design.surface[a.hand as keyof Surface] = v; else design.nudge[a.hand as keyof Nudge] = v; };
    set?.addEventListener('input', () => {
      // (let go close to where its reading puts it, it is left there: a figure is either moved or left alone)
      const at = putAt(a.id), to = Number(set.value);
      byHandTo(Math.abs(to - at) < 0.012 ? 0 : near0(handFor(at, to)));
      paint();
    });
    set?.addEventListener('change', () => remake());
    // (by the keys it goes a twentieth of the way at a press, either side of where its reading puts it: a finer step would be
    // lost in the part of the rail that leaves it alone, and it could never be got off its mark)
    set?.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.05 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.05 : e.key === 'PageUp' ? 0.2 : e.key === 'PageDown' ? -0.2 : 0;
      const to = e.key === 'Home' ? -1 : e.key === 'End' ? 1 : step ? clamp(Math.round((byHand(a) + step) * 20) / 20, -1, 1) : null;
      // (space and enter on the handle are not for the row's heading to open or shut the row by)
      if (e.key === ' ' || e.key === 'Enter') e.preventDefault();
      if (to === null) return;
      e.preventDefault(); byHandTo(to); paint(); remake();
    });
    set?.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); });
    // (it lies in the row's heading, which opens and shuts the row when it is clicked: taking hold of the slider does neither)
    set?.addEventListener('click', (e) => e.preventDefault());
    back.addEventListener('click', () => { byHandTo(0); paint(); remake(); });
    free.addEventListener('click', () => { design.ties = design.ties.filter((t) => t.attr !== a.id); paint(); remake(); });
  }
  $('layers').append(sec);
}

/** the three whose number has always been a weight of its own (see `Grow` in design.ts): the same weight is moved here */
const OLD: Partial<Record<GrowthKey, 'hairs' | 'vines' | 'threads'>> = { hairs: 'hairs', vines: 'vines', threads: 'threads' };
interface GrowRow { kind: GrowthKind; box: HTMLDetailsElement; from: HTMLElement; gives: HTMLElement; says: HTMLElement; off: HTMLButtonElement; many: Slider; long: Slider; by: HTMLSelectElement; byBox: HTMLElement }
const growRows: GrowRow[] = [];
/** ask something of one kind of growth; what is asked of it is dropped again when nothing is left of the asking */
function askGrowth(key: GrowthKey, patch: Growth) {
  const g: Growth = { ...(design.growths[key] ?? {}), ...patch };
  if (!g.off) delete g.off; if (!g.many) delete g.many; if (!g.long) delete g.long; if (!g.by) delete g.by;
  const rest = { ...design.growths }; delete rest[key];
  design.growths = Object.keys(g).length ? { ...rest, [key]: g } : rest;
}
for (const kind of GROWTHS) {
  const box = el('details', 'drive grows'), sum = el('summary'), from = el('span', 'from'), gives = el('span', 'gives'), inside = el('div', 'inside'), says = el('p', 'says');
  box.dataset.growth = kind.key;
  sum.append(el('b', '', kind.name), from, gives);
  const off = el('button', 'btn', '', { type: 'button', 'data-design': '' });
  const many = slider('How many', 'Fewer', 'More', `${kind.name}: how many`), long = slider(kind.long?.name ?? 'How long', kind.long?.less ?? 'Short', kind.long?.more ?? 'Long', `${kind.name}: ${(kind.long?.name ?? 'how long').toLowerCase()}`);
  const byBox = el('label'), by = el('select', 'field', '', { 'data-design': '', 'aria-label': `${kind.name}: what they grow by` });
  by.append(new Option('As its place gives', ''), new Option('Always full grown', 'always'), ...GROWS_BY.map((b) => new Option(b.name, b.id)));
  byBox.append(el('span', 'lab', 'Grows by'), by);
  inside.append(el('p', 'says', `${kind.says}.`), says, off, many.box, long.box, byBox);
  box.append(sum, inside);
  $('growths').append(box);
  growRows.push({ kind, box, from, gives, says, off, many, long, by, byBox });
  off.addEventListener('click', () => { askGrowth(kind.key, { off: !design.growths[kind.key]?.off }); paint(); remake(); });
  many.input.addEventListener('input', () => { const v = near0(Number(many.input.value)), old = OLD[kind.key]; if (old) design.grow[old] = v; else askGrowth(kind.key, { many: v }); paint(); });
  many.input.addEventListener('change', () => remake());
  long.input.addEventListener('input', () => { askGrowth(kind.key, { long: near0(Number(long.input.value)) }); paint(); });
  long.input.addEventListener('change', () => remake());
  by.addEventListener('change', () => { askGrowth(kind.key, { by: (by.value || undefined) as Growth['by'] }); paint(); remake(); });
}

let readSig = '';
function paintLayers() {
  const at = placeOf(design.place), frozen = !!design.frozen, W = weather ?? usual(at);
  $('layersfrozen').hidden = !frozen; $('layers').hidden = frozen; $('growthgroup').hidden = frozen || !sight.growths;
  const bone = shown?.look.bone;
  $('layersays').textContent = !shown || frozen ? '' : `The year and the ground of ${at.name} decide what kind of body this is: one of ${LIFE[shown.inner]}${made?.says ? `, ${made.says.split(/[:,]/)[0]}` : ''}${bone && bone !== 'raw' ? `, its skeleton ${FINISHES[bone].label.toLowerCase()}` : ''}. The Why tab gives the figure behind each of those.`;
  // what can be read at its place: named in every row's list, and listed whole under Place
  const sig = `${at.id}|${readAt}|${weather ? 1 : 0}`;
  if (sig !== readSig) {
    readSig = sig;
    for (const r of rows) for (const o of r.pick.options) { const s = source(o.value); if (!s) continue; const fig = s.figure(at, W); o.textContent = fig === null ? `${s.name} · not read here` : `${s.name} · ${fig}`; o.disabled = fig === null; }
    const had = SOURCES.filter((s) => s.level(at, W) !== null);
    $('readcount').textContent = `${had.length} of ${SOURCES.length}`;
    $('readlist').replaceChildren(...CLOCKS.flatMap((c) => [el('h4', '', c), ...SOURCES.filter((s) => s.clock === c).map((s) => {
      const level = s.level(at, W), row = el('div', level === null ? 'rd lacks' : 'rd'), mark = el('i');
      if (level !== null) mark.style.setProperty('--at', pc(level));
      row.title = `${s.how}. ${cap(s.low)} to ${s.high}.`;
      row.append(el('span', '', s.name), el('b', '', s.figure(at, W) ?? 'not read here'), mark);
      return row;
    })]));
  }
  $('nolive').hidden = frozen || !!weather;
  $('nolive').textContent = `The weather of ${at.name} could not be read just now. This body is made from its year alone, and its year’s usual figures stand in for every reading, so its layers cannot follow the day. Choose another place, or read its weather again (under Advanced, Weather).`;
  for (const r of rows) {
    const a = r.attr, d = made?.drives.find((x) => x.attr === a.id), now = moves(a.id), src = source(now.from), level = src ? src.level(at, W) : null;
    const pos = standsAt(level, now.much), by = byHand(a), deaf = frozen ? undefined : d?.deaf, handed = Math.abs(by) >= 0.03, stood = movedTo(pos, by);
    r.box.classList.toggle('mine', now.mine || handed); r.box.classList.toggle('deaf', !!deaf); r.box.classList.toggle('handed', handed);
    // (what moves it, in a line: its reading and that reading's weight, and how far it was moved by hand besides)
    r.from.textContent = deaf ? 'Nothing here to move' : [src ? `${src.name} · ${signed(now.much)}` : '', handed ? `${src ? 'hand' : 'By hand'} ${signed(by)}` : ''].filter(Boolean).join(' · ') || 'No reading';
    r.from.title = deaf ? '' : `${src ? (now.mine ? 'This reading was given to it here, in place of its place’s own rule.' : 'This reading is its place’s own rule.') : 'No reading moves it.'}${handed ? ' It was moved by hand besides.' : ''}`;
    const wide = src && level !== null && !deaf ? Math.abs(now.much) : 0;
    r.bar.style.setProperty('--lo', String(0.5 - wide / 2)); r.bar.style.setProperty('--wide', String(wide));
    r.bar.style.setProperty('--at', String(pos)); r.bar.style.setProperty('--mlo', String(Math.min(pos, stood))); r.bar.style.setProperty('--mwide', String(Math.abs(stood - pos)));
    if (r.set) { r.set.value = String(stood); r.set.disabled = frozen || !!deaf; r.set.title = `${a.less} to ${a.more.toLowerCase()}. Move it to set this by hand${src ? ', on from where its reading puts it (the mark)' : ''}.`; }
    r.gives.textContent = d?.gives ?? '';
    r.pick.value = now.from;
    setTwo(r.much, now.much, 'none');
    r.much.box.classList.toggle('deaf', !src); r.much.input.disabled = frozen || !src;
    r.back.hidden = !handed; r.back.textContent = src ? 'Back to where its reading puts it' : a.layer === 'surface' ? 'Back to its finish as it is' : 'Back to the middle of its span';
    // (a surface has no rule of its place's to go back to: its reading is taken away, and that is what the button says)
    r.free.hidden = !now.mine; r.free.textContent = d?.own ? 'Back to its place’s rule' : 'Take its reading away';
    r.says.classList.toggle('warn', !!deaf);
    // (and what its own slider has done to it, said after whatever its reading does)
    const end = (by > 0 ? a.more : a.less).toLowerCase(), handSays = !handed ? '' : ` By hand it is moved ${Math.abs(by) >= 0.995 ? 'all' : pc(Math.abs(by))} of the way from there to ${end}${src && level !== null && Math.abs(by) < 0.995 && now.much !== 0 ? ', and its reading goes on moving it in the room that leaves' : ''}.`;
    const slides = r.set ? (src ? ' Its slider moves it on from where the reading puts it, toward either end.' : '') : '';
    r.says.textContent = deaf ? deaf
      : !src ? (a.layer === 'surface' ? `No reading moves it: it is as its finish is${handed ? '' : ', until you move its slider'}. Choose a reading under Moved by and it follows that; the slider still moves it from there.${handSays}` : `No reading moves it${d?.own ? ': its place’s rule was taken away here' : ''}. It stands at the middle of its span${r.set && !handed ? ', until you move its slider' : ''}.${handSays}`)
      : level === null ? `${at.name} has no ${src.name.toLowerCase()} to read, so this stands at the middle of its span. Give it another reading.${handSays}`
      : `${cap(src.the)} is ${src.figure(at, W)}: ${pc(level)} of the way from ${src.low} to ${src.high}. ${src.how}. ${now.much === 0 ? 'Its weight is nothing, so it does not move this.' : `As it rises, this goes toward ${(now.much > 0 ? a.more : a.less).toLowerCase()}, over ${pc(Math.abs(now.much))} of its span.`}${now.much !== 0 && Math.abs(2 * level - 1) < 0.12 ? ' Just now the reading stands near its middle, so more or less weight changes little.' : ''} ${now.mine ? `This reading was given to it here.${d?.own ? ` Its place’s own rule is ${source(d.own.from)?.name.toLowerCase() ?? 'none'}, ${signed(d.own.much)}.` : ''}` : 'This is its place’s own rule.'}${src.clock === 'Its place' ? ' It does not change from day to day: it sets this once, for the place.' : ''}${weather ? '' : ' (Its weather could not be read: its year’s usual figures stand in.)'}${handed ? handSays : slides}`;
    if (r.hue) {
      const mine = typeof design.boneHue === 'number';
      r.hue.input.value = String(Math.round(mine ? design.boneHue! : 0));
      r.hue.box.classList.toggle('free', !mine);
      r.hue.out.textContent = mine ? `${hueName(design.boneHue!)} · ${Math.round(design.boneHue!)}°` : 'as its finish takes'; r.hue.out.classList.toggle('on', mine);
      r.hue.free.hidden = !mine;
    }
  }
  for (const r of growRows) {
    const k = r.kind, g = made?.growths.find((x) => x.key === k.key), ask = design.growths[k.key] ?? {}, old = OLD[k.key];
    const has = !!g && g.now > 0, gave = !!g && g.given > 0, off = !!ask.off, many = old ? design.grow[old] ?? 0 : ask.many ?? 0, can = gave || !!k.add;
    r.box.classList.toggle('lacks', !has && !off);
    r.box.classList.toggle('mine', off || Math.abs(many) >= 0.03 || Math.abs(ask.long ?? 0) >= 0.03 || !!ask.by);
    r.from.textContent = off ? 'Taken away' : has ? `${g!.now} ${g!.now === 1 ? k.one : k.many}` : 'None';
    r.from.classList.toggle('gone', off);
    const grownBy = g?.by ? (g.by === 'always' ? 'Always full grown' : `Growing by ${GROWS_BY.find((b) => b.id === g.by)?.the ?? g.by}${levels[g.by] !== undefined ? `, which stands at ${pc(levels[g.by]!)} now` : ''}`) : '';
    r.gives.textContent = has ? grownBy : '';
    r.says.textContent = `${g?.why ?? ''}${off ? ` Taken away by hand: ${at.name} gave it ${g?.given || 'none'}.` : gave && has && g!.now !== g!.given ? ` ${at.name} gave it ${g!.given}.` : !gave && has ? ' These were given by hand.' : !gave && k.add ? ' Move How many to the right to give it some all the same.' : ''}`.trim();
    r.off.hidden = !(gave || has || off);
    r.off.textContent = off ? `Put its ${k.name.toLowerCase()} back` : `Take its ${k.name.toLowerCase()} away`;
    setTwo(r.many, many, gave ? 'as given' : 'none given', 'fewer', 'more');
    if (many <= -0.99) r.many.out.textContent = 'none';
    r.many.box.hidden = !can; r.many.box.classList.toggle('deaf', off); r.many.input.disabled = frozen || off;
    r.many.lo.textContent = gave ? 'Fewer' : 'None'; r.many.hi.textContent = gave ? 'More' : 'Give it some';
    setTwo(r.long, ask.long ?? 0, 'as given', (k.long?.less ?? 'short').toLowerCase(), (k.long?.more ?? 'long').toLowerCase());
    r.long.box.hidden = !has && !off; r.long.box.classList.toggle('deaf', off); r.long.input.disabled = frozen || off;
    r.by.options[0].textContent = `As its place gives${g?.gave ? ` · ${g.gave === 'always' ? 'always full grown' : GROWS_BY.find((b) => b.id === g.gave)?.name.toLowerCase() ?? g.gave}` : ''}`;
    r.by.value = ask.by ?? '';
    r.byBox.hidden = !has && !off; r.by.disabled = frozen || off;
  }
}

// --- its wings: length and spikes, which are grown; and how its sheets move, which the living animal takes up at once ---
const MANY = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** ask something of one part of its sheets' movement; what is asked of it is dropped again when nothing is left of the asking */
function askMove(key: MoveKey, patch: Move<By>) {
  const m: Move<By> = { ...(design.wings.moves?.[key] ?? {}), ...patch }, rest = { ...design.wings.moves };
  if (!m.much) delete m.much; if (!m.by) delete m.by;
  delete rest[key];
  const moves = Object.keys(m).length ? { ...rest, [key]: m } : rest, { moves: _, ...others } = design.wings;
  design.wings = Object.keys(moves).length ? { ...others, moves } : others;
  body?.movesAs(design.wings.moves ?? {});
}
/** The body is what it was, and moves another way: what is kept of it is written again, and nothing of it is grown again. */
function restyle() {
  if (design.frozen || !shown) return;
  made = creature(placeOf(design.place), design.turn, weather, design);
  shown = { ...shown, look: made.look };
  life = lifeFor(); write(); touch(); paint();
}
function paintWings() {
  const at = placeOf(design.place), w = design.frozen ? undefined : made?.wings, open = document.querySelector<HTMLElement>('#t-wings')!;
  open.hidden = !w;
  if (!w) { if (open.getAttribute('aria-selected') === 'true') tab('skeleton'); return; }
  const n = MANY[w.count] ?? String(w.count), sail = w.kind === 'sails';
  $('wingname').textContent = w.kind === 'sheets' ? 'Its sheets' : sail ? 'Its sails' : 'Its wings';
  $('wingsays').textContent = w.kind === 'sheets' ? `${cap(n)} ${w.count === 1 ? 'sheet' : 'sheets'} of its own soft tissue, ${w.hung ? 'each hung from a frame of bone' : 'let out through its skeleton'}.`
    : sail ? `${cap(n)} ${w.count === 1 ? 'sail' : 'sails'} of bone, veined as an insect’s wings are.` : `${cap(n)} ${w.count === 1 ? 'fan' : 'fans'} of bone, each of rays that fork as they go.`;
  $('raysname').textContent = sail ? 'Veins' : 'Spikes';
  $('raysays').textContent = w.kind === 'sheets' ? (w.hung ? 'The points each sheet is drawn out to. There is one to each finger of its frame, so more of them are more fingers of bone.' : 'The points each sheet is drawn out to.') : sail ? 'How many veins run the length of each sail.' : 'The rays each fan is made of, each drawn out to a point. The narrower wing of a pair has fewer.';
  const long = design.wings.long ?? 0, rays = design.wings.rays ?? 0;
  const show = (el: HTMLInputElement, v: number, out: Element, text: string) => { el.value = String(v); el.style.setProperty('--lo', `${50 + Math.min(0, v) * 50}%`); el.style.setProperty('--hi', `${50 + Math.max(0, v) * 50}%`); out.textContent = text; out.classList.toggle('on', Math.abs(v) >= 0.03); };
  show(document.querySelector<HTMLInputElement>('[data-wing="long"]')!, long, document.querySelector('[data-out="wing-long"]')!, Math.abs(long) < 0.03 ? 'as given' : `${long < 0 ? 'shorter' : 'longer'} · ${Math.abs(long).toFixed(2)}`);
  show(document.querySelector<HTMLInputElement>('[data-wing="rays"]')!, rays, document.querySelector('[data-out="wing-rays"]')!, w.now === w.given ? (w.kind === 'sheets' && !w.hung ? 'as given' : `${w.now} to each`) : `${w.now} to each, from ${w.given}`);
  $('wingmoves').hidden = !w.soft;
  $('wingbone').hidden = w.soft;
  $('wingbone').textContent = w.soft ? '' : `These ${sail ? 'sails' : 'wings'} are bone, part of the skeleton that is printed, and bone does not move. Speed, size of movement and ripples are for wings of soft tissue, like a medusa’s sheets.`;
  for (const m of MOVES) {
    const ask = design.wings.moves?.[m.key] ?? {}, much = ask.much ?? 0, by = ask.by, pick = document.querySelector<HTMLSelectElement>(`[data-moveby="${m.key}"]`)!;
    show(document.querySelector<HTMLInputElement>(`[data-move="${m.key}"]`)!, much, document.querySelector(`[data-out="move-${m.key}"]`)!, Math.abs(much) < 0.03 ? 'as given' : m.key !== 'pace' && much <= -0.99 ? 'none' : `${(much < 0 ? { pace: 'slower', sway: 'smaller', ripple: 'shallower' } : { pace: 'quicker', sway: 'larger', ripple: 'deeper' })[m.key]} · ${Math.abs(much).toFixed(2)}`);
    // (what it goes by of itself: its folds by its heart, and its ripples by the wind, or by its sea where it is held out in water)
    const own = m.key === 'ripple' && w.ripplesBy ? GROWS_BY.find((b) => b.id === w.ripplesBy)!.the : m.own;
    pick.options[0].textContent = `As it is · ${own}`;
    for (const o of pick.options) { const b = GROWS_BY.find((x) => x.id === o.value); if (!b) continue; const level = levels[b.id]; o.textContent = `${b.name}${level === undefined ? ' · not read here' : ` · ${pc(level)}`}`; o.disabled = level === undefined && by !== b.id; }
    pick.value = by ?? '';
    const the = by && by !== 'always' ? GROWS_BY.find((b) => b.id === by)!.the : '', level = by && by !== 'always' ? levels[by] : undefined;
    const goes = { pace: ['slower', 'quicker'], sway: ['less far', 'further'], ripple: ['shallower', 'deeper'] }[m.key];
    document.querySelector(`[data-movesays="${m.key}"]`)!.textContent = `${m.says}. ${by === 'always' ? 'It is steady, and nothing changes it.' : !by ? `It goes by ${own}, as it always did${m.key === 'ripple' && w.ripplesBy && levels[w.ripplesBy] !== undefined ? `: that stands at ${pc(levels[w.ripplesBy]!)} now` : ''}.` : level === undefined ? `${cap(the)} is not read at ${at.name}, so it stands at the middle.` : `${cap(the)} stands at ${pc(level)} now. As it rises they go ${goes[1]}, and as it falls ${goes[0]}.`}`;
  }
  $<HTMLButtonElement>('movesfree').hidden = !Object.keys(design.wings.moves ?? {}).length;
}

// --- the controls show what is asked ---
function paint() {
  const at = placeOf(design.place), frozen = !!design.frozen;
  $('born').textContent = shown ? `${at.kind}. A body of ${LIFE[shown.inner]}${made?.says ? `, ${made.says.split(/[:,]/)[0]}` : ''}.` : `${at.kind}.`;
  $('where').textContent = `${at.name} · ${at.region} · ${at.kind}`;
  $('turn').textContent = String(design.turn);
  for (const b of all('[data-place]')) b.setAttribute('aria-pressed', String(b.dataset.place === at.id));
  for (const el of all<HTMLInputElement>('[data-push]')) {
    const k = el.dataset.push as keyof Push, v = design.push[k] ?? 0;
    el.value = String(v); el.style.setProperty('--at', `${v * 100}%`);
    const out = document.querySelector(`[data-out="push-${k}"]`)!;
    out.textContent = v > 0 ? v.toFixed(2) : 'none'; out.classList.toggle('on', v > 0);
    // (where this body has nothing for it to act on, it says why in place of what it does)
    const hint = document.querySelector<HTMLElement>(`[data-hint="${k}"]`)!, why = !frozen && v > 0 ? made?.deaf[k] : undefined;
    hint.textContent = why ?? hint.dataset.says!;
    el.closest('.slide')!.classList.toggle('deaf', !!why);
    // (one of the six later weights is offered where this body has its kind of thing to move: on a medusa or a butterfly;
    // on a body kept from before, which may carry any of them; and wherever one has been moved already, so it can be put back)
    const kinds = LATER[k];
    el.closest<HTMLElement>('.slide')!.hidden = !!kinds && design.turn >= RETURNED && v <= 0 && !(made?.after && kinds.includes(made.after));
  }
  // its build: what was thrown, and what may be named in its place
  if (made && !frozen) {
    const isWall = made.walls.includes(made.thrown);
    const fill = (el: HTMLSelectElement, options: [string, string][], value: string) => {
      const sig = options.map((o) => o.join('=')).join('|');
      if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.replaceChildren(...options.map(([v, t]) => new Option(t, v))); }
      el.value = options.some(([v]) => v === value) ? value : '';
    };
    fill($<HTMLSelectElement>('shape'), [['', `As thrown · ${SHAPES[isWall ? 'plain' : made.thrown] ?? 'Plain'}`], ['plain', SHAPES.plain], ...made.shapes.map((id) => [id, SHAPES[id] ?? id] as [string, string])], design.pick?.shape ?? '');
    const wall = $<HTMLSelectElement>('wall');
    fill(wall, made.walls.length ? [['', `As thrown · ${WALLS[isWall ? made.thrown : 'net'] ?? 'Net'}`], ['net', WALLS.net], ...made.walls.map((id) => [id, WALLS[id] ?? id] as [string, string])] : [['', 'Net · the only wall this life has']], design.pick?.wall ?? '');
    wall.dataset.only = String(!made.walls.length);
    $('unfit').hidden = !made.unfit; $('unfit').textContent = made.unfit ?? '';
  } else $('unfit').hidden = true;
  const two = (el: HTMLInputElement, v: number, out: Element, zero: string, less?: string, more?: string) => {
    el.value = String(v);
    el.style.setProperty('--lo', `${50 + Math.min(0, v) * 50}%`); el.style.setProperty('--hi', `${50 + Math.max(0, v) * 50}%`);
    out.textContent = Math.abs(v) < 0.03 ? zero : less && more ? `${v < 0 ? less : more} · ${Math.abs(v).toFixed(2)}` : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;
    out.classList.toggle('on', Math.abs(v) >= 0.03);
  };
  for (const el of all<HTMLInputElement>('[data-nudge]')) {
    const k = el.dataset.nudge as keyof Nudge, out = document.querySelector(`[data-out="nudge-${k}"]`)!;
    two(el, design.nudge[k] ?? 0, out, 'as given');
    // (where nothing on this body moves with it, that way, it says so in place of how far it was moved)
    const dead = !frozen && still.has(k);
    if (dead) out.textContent = 'Nothing here to move';
    el.closest('.slide')!.classList.toggle('deaf', dead);
  }
  const reach = made?.reach, armed = reach ? reach.arms.now > 0 : (design.grow.arms ?? 0) > 0;
  for (const el of all<HTMLInputElement>('[data-grow]')) {
    const k = el.dataset.grow as keyof Grow, v = design.grow[k] ?? 0, out = document.querySelector(`[data-out="grow-${k}"]`)!;
    if (el.min === '0') { el.value = String(v); el.style.setProperty('--at', `${v * 100}%`); out.textContent = v > 0 ? v.toFixed(2) : 'none'; out.classList.toggle('on', v > 0); }
    else if (k === 'armLong') two(el, v, out, 'as its kind', 'shorter', 'longer');
    else if (k === 'armThick') two(el, v, out, 'as its kind', 'finer', 'fatter');
    else if (v <= -0.99) { two(el, v, out, 'as given'); out.textContent = 'none'; }
    else two(el, v, out, 'as given', 'fewer', 'more');
    // (how long and how thick are of its arms: with none, there is nothing for them to move)
    if (k === 'armLong' || k === 'armThick') el.closest('.slide')!.classList.toggle('deaf', !frozen && !armed);
  }
  // what kind its arms are, and how many of each thing it has: as its place gave, and as it stands now
  const arm = made?.arm ?? design.arm ?? ARM_OF[shown?.inner ?? 'chambers'];
  for (const b of all('[data-arm]')) b.setAttribute('aria-pressed', String((design.arm ?? '') === b.dataset.arm));
  $('armsays').textContent = frozen || !shown ? '' : shown.inner === 'none' ? 'It has no soft body for arms to grow from. Give it a life inside, above.'
    : `${ARMS[arm].name}${design.arm ? ', by hand' : reach?.arms.given ? `: the kind ${at.name} gives it, to trail in ${made?.armsIn === 'river' ? 'the river by it' : 'its sea'}` : `: the kind a body with ${LIFE[shown.inner]} grows`}. ${ARMS[arm].says}.`;
  const some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  for (const el of all('[data-reach]')) {
    const k = el.dataset.reach as 'hairs' | 'vines' | 'threads' | 'arms', r = reach?.[k], slide = el.closest('.slide')!;
    let says = '', deaf = false;
    if (!r || frozen) says = '';
    else if (k === 'arms') {
      // (arms are a shore's: a place with the sea about it gives some, and any other gives none. Either may be added to, and what was given may be taken away)
      const v = design.grow.arms ?? 0, many = (n: number) => some(n, ARMS[arm].one, ARMS[arm].name.toLowerCase());
      says = r.given ? (r.now === r.given ? `${many(r.given)}, as ${at.name} gave it: it has the sea about it.` : `${r.now ? many(r.now) : 'None'} now. ${at.name} gave it ${r.given}.`)
        : r.now ? `${many(r.now)}, out through its skeleton. ${at.name} gave it none: arms are a shore's.` : `${at.name} gave it none: arms are a shore's${v < 0 ? ', so there are none to take away' : '. Move this right to give it some'}.`;
      deaf = !r.given && v < 0;
    }
    else {
      const g = GROWS.find((x) => x.key === k)!, v = design.grow[k] ?? 0;
      if (!r.given && !r.now) { says = `${at.name} gave it no ${g.many}${v < 0 ? ', so there are none to take away' : k === 'hairs' ? '' : '. Move this right to give it some'}.`; deaf = v < 0 || k === 'hairs'; }
      else says = r.now === r.given ? `${some(r.given, g.one, g.many)}, as ${at.name} gave it.` : `${some(r.now, g.one, g.many)} now. ${at.name} gave it ${r.given || 'none'}.`;
      // (a vine is out only as far as its reading has brought it: where that is hardly at all, say so, or there seems to be nothing there)
      if (k === 'vines' && r.now > 0) {
        const by = shown?.look.elements?.find((e) => e.kind === 'vines')?.by, level = by ? levels[by] : undefined;
        if (level !== undefined && level < 0.35) says += ` They are drawn back to stubs just now: they grow by ${by === 'light' ? 'the light' : 'warmth'}, which stands at ${Math.round(level * 100)}%${v > 0 ? '. What you added is held part of the way out all the same' : ''}.`;
      }
    }
    el.textContent = says; el.hidden = !says;
    slide.classList.toggle('deaf', deaf);
  }
  two(document.querySelector<HTMLInputElement>('[data-temper="bold"]')!, design.temper.bold, document.querySelector('[data-out="temper-bold"]')!, 'even', 'shy', sight.hunting ? 'aggressive' : 'bold');
  two(document.querySelector<HTMLInputElement>('[data-temper="hardy"]')!, design.temper.hardy, document.querySelector('[data-out="temper-hardy"]')!, 'even', 'fragile', 'robust');
  $<HTMLSelectElement>('bone').value = design.bone ?? '';
  for (const b of all('[data-inner]')) b.setAttribute('aria-pressed', String((design.inner ?? '') === b.dataset.inner));
  $('innersays').textContent = shown ? `${cap(LIFE[shown.inner])}${design.inner ? ', by hand' : frozen ? '' : `: what ${at.name} gives`}.` : '';
  const hue = $<HTMLInputElement>('hue'), mine = design.hue !== null;
  const now = shown?.look.tints?.[0] ? toLch(parseInt(shown.look.tints[0].slice(1), 16))[2] : 0;
  hue.value = String(Math.round(mine ? design.hue! : ((now % 360) + 360) % 360));
  hue.closest('.slide')!.classList.toggle('free', !mine);
  const hout = document.querySelector('[data-out="hue"]')!;
  hout.textContent = mine ? `${hueName(design.hue!)} · ${Math.round(design.hue!)}°` : 'as its month gives'; hout.classList.toggle('on', mine);
  $<HTMLButtonElement>('huefree').hidden = !mine;
  for (const b of all('[data-palette]')) { b.setAttribute('aria-pressed', String((design.palette ?? '') === b.dataset.palette)); if (b.dataset.era) b.hidden = (b.dataset.era === 'now') !== (design.turn >= RETURNED); }
  const wears = frozen ? undefined : made?.palette;
  $('palettesays').textContent = !shown || shown.inner === 'ferro' || shown.inner === 'none' ? (shown?.inner === 'ferro' ? 'A ferrofluid is black, whichever is asked.' : '')
    : wears ? `${wears.name}. ${wears.says} ${wears.hand ? 'Named by hand.' : `Thrown for by ${at.name}: of the bodies made there, ${list(wears.odds.map((o) => `${o.name.toLowerCase()} ${(o.share * 100).toFixed(0)}%`))}.`}`
    : `${shown.look.soft ? `Soft: light colours, as things that live in water have, on the side of the wheel the air of ${at.name} puts it` : 'Deep: the saturated colours the first bodies had'}${design.palette ? ', by hand' : frozen ? '' : ': what its number gives'}.`;
  $('tempersays').textContent = !sight.hunting ? (design.temper.bold < -0.4 ? 'Shy: it keeps to itself.' : design.temper.bold > 0.4 ? 'Bold: it comes forward.' : '') : `${life.hunts ? 'It hunts: it paces about another body and takes what that carries, unasked.' : design.temper.bold < -0.4 ? 'Shy: it keeps to itself, and does not hunt.' : 'It gives and takes by need.'} ${design.temper.hardy < -0.75 ? 'Very fragile: two of the things others carry harm it.' : design.temper.hardy < -0.3 ? 'Fragile: one of the things others carry harms it.' : design.temper.hardy > 0.4 ? 'Robust: nothing harms it.' : ''}`;
  $<HTMLSelectElement>('carries').value = life.carries;
  $<HTMLSelectElement>('reaches').value = life.reaches;
  for (const b of all('#needs [data-stuff]')) { b.setAttribute('aria-pressed', String(life.needs.includes(b.dataset.stuff as Stuff))); (b as HTMLButtonElement).disabled = b.dataset.stuff === life.carries; }
  for (const b of all('#harmed [data-stuff]')) { b.setAttribute('aria-pressed', String(life.harmed.includes(b.dataset.stuff as Stuff))); (b as HTMLButtonElement).disabled = b.dataset.stuff === life.carries || life.needs.includes(b.dataset.stuff as Stuff); }
  // a skeleton from before the dashboard is kept as it is: nothing that would grow it again can be touched
  $('frozen').hidden = !frozen;
  for (const el of all<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>('[data-design]')) el.disabled = frozen || el.dataset.only === 'true';
  $('madefrom').textContent = frozen ? 'This body was made before the dashboard kept the weather a body is made from.'
    : weather ? `Made from the weather of ${at.name}, read ${readAt ? clock(readAt) : 'just now'}.`
    : `The weather of ${at.name} could not be had, so this body is made from its year alone.`;
  const g = heard.get(at.id)?.s?.samples;
  const row = (name: string, text: string) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = name; v.textContent = text; d.append(t, v); return d; };
  $('hour').replaceChildren(...(g ? [row('Now', g.temperature?.text ?? '—'), row('Wind', g.wind?.text ?? '—'), row('Rain, 30 days', g.rainMonth?.text ?? '—'), row('Humidity', g.humidity?.text ?? '—'), row('Soil', g.soil?.text ?? '—'), ...(g.seaLevel ? [row('Sea', g.seaLevel.text)] : g.river ? [row('River', g.river.text)] : [row('Moon', `${((g.moon?.value ?? 0) * 100).toFixed(0)}% lit`)])] : []));
  // why it is as it is
  $('kind').textContent = shown ? `${at.kind}. A body of ${LIFE[shown.inner]}.` : '';
  // (what a reason says of the things that grow on it is left out while those are hidden, and so is a reason that says nothing else)
  $('reasons').replaceChildren(...(made?.reasons ?? []).filter((r) => sight.growths || r.growth !== true).map((r) => {
    const li = document.createElement('li'), head = document.createElement('p'), span = document.createElement('span'), fig = document.createElement('span'), gives = document.createElement('p');
    head.className = 'meta quiet';
    span.className = r.span === 'Its year' ? '' : r.span === 'By chance' ? 'span chance' : r.span === 'By hand' ? 'span hand' : 'span'; span.textContent = r.span;
    head.append(span, ` · ${r.measure}`);
    fig.className = 'fig'; fig.textContent = r.figure; head.append(fig);
    gives.className = 'gives'; gives.textContent = typeof r.growth === 'string' && sight.growths ? `${r.gives} ${r.growth}` : r.gives;
    li.append(head, gives);
    return li;
  }));
  if (frozen) $('reasons').replaceChildren(Object.assign(document.createElement('li'), { className: 'gives', textContent: 'This body was made before the dashboard, and how it was decided was not kept with it.' }));
  // (a reading is offered for what reaches out of it where it has something that does)
  document.querySelector<HTMLElement>('[data-bind="reach"]')!.hidden = !sight.growths && !design.reach && !(shown?.look.elements ?? []).some((e) => reaches(e) && grown(e));
  paintLayers();
  paintWings();
  status();
}

/**
 * Look what is to be printed over as a printer would, and say what was found. That is the skeleton; and with it, where
 * it has sheets and the maker wants them, those sheets, laid into it as one piece (see src/export/sheets.ts).
 */
function printCheck() {
  const ul = $('check'), what = $('printwhat');
  const li = (text: string, kind = '') => Object.assign(document.createElement('li'), { className: kind, textContent: text });
  $<HTMLButtonElement>('stl').disabled = true;
  printable = null; printing = null; printWaits = false;
  if (!body || !shown) { ul.replaceChildren(); what.hidden = true; return; }
  ul.replaceChildren(li('Looking it over…', 'plain'));
  const mine = body;
  setTimeout(async () => {
    if (body !== mine || !shown) return;
    // (whether it may be published is asked of its skeleton alone)
    const bone = inspect(mine.shell.geometry, mm);
    printable = bone.sound;
    // (its sheets: those its frames hold, and those that leave through its wall)
    const laid = mine.laid(), count = laid.length, hung = laid.filter((s) => s.hung).length, through = count - hung, both = count > 0 && withSheets;
    what.hidden = count === 0;
    for (const b of all('[data-print]')) b.setAttribute('aria-pressed', String((b.dataset.print === 'sheets') === withSheets));
    $('printsays').textContent = both
      ? `The skeleton is printed, and ${through > 0 ? (count === 1 ? 'its sheet: laid open as it rests' : 'its sheets: laid open as they rest') : hung === 1 ? 'the sheet its frame holds: laid open as it rests' : 'the sheets its frames hold: laid open as they rest'}, given a thickness a printer can hold, and one piece with the bone. What lives inside it is soft, and is not in the file.`
      : count > 0 ? 'Only the skeleton is printed: it is one piece. Its sheets and what lives in it are soft, and are not in the file.'
      : 'Only the skeleton is printed: it is one piece. What lives in it is soft, and is not in the file.';
    let r = bone, print: Print | null = null;
    if (both) {
      if (!prints.has(mine)) {
        // (it is some seconds' work, and is not done for a panel that is not being looked at)
        if (!printSeen) { printWaits = true; return; }
        ul.replaceChildren(li(`Laying its ${count === 1 ? 'sheet' : `${count} sheets`} into the skeleton…`, 'plain'));
        let job = making.get(mine);
        if (!job) making.set(mine, (job = growSolidAside(mine.recipe, laid)));
        try { prints.set(mine, await job); } catch (e) {
          making.delete(mine);
          // (given up for a later body's: nothing to say)
          if (body !== mine || (e as Error).message === 'given up') return;
          console.error(e);
          ul.replaceChildren(li('Its sheets could not be laid into the skeleton. Choose the skeleton alone to print that.', 'bad'));
          return;
        }
        // (and the body, its size or the choice may have been changed while it was made: then this is looked over again)
        if (body !== mine || !shown) return;
        printCheck();
        return;
      }
      print = prints.get(mine) ?? null;
      // (it was looked over where it was made, as it would stand 100 mm long: its sizes go as its longest side, its material as the cube of that)
      if (print) { const k = mm / 100, p = print.report; r = { ...p, size: [p.size[0] * k, p.size[1] * k, p.size[2] * k], volume: p.volume * k ** 3, scale: p.scale * k }; }
    }
    const rib = 2 * shown.recipe.rib * r.scale, lines = [
      li(r.pieces === 1 ? 'One piece' : `${r.pieces} pieces: parts of it would fall away`, r.pieces === 1 ? '' : 'bad'),
      li(r.open === 0 ? 'Closed all over: a slicer will take it as a solid' : `Not closed: its surface is cut open along ${r.open} edge${r.open === 1 ? '' : 's'}`, r.open === 0 ? '' : 'bad'),
      li(`${r.size.map((x) => x.toFixed(0)).join(' × ')} mm · ${r.volume.toFixed(1)} cm³ of material · ${Math.round(r.triangles / 1000)}k triangles`, 'plain'),
      li(`Its ribs are about ${rib.toFixed(1)} mm thick at this size${rib < 1 ? ': under a millimetre. Print it larger, or make its ribs heavier' : ''}`, rib < 1 ? 'bad' : 'plain'),
    ];
    if (print) {
      const one = print.solid.sheets === 1, thick = print.solid.thick * r.scale, wide = (print.solid.pore * r.scale).toFixed(1), { pores, shut, blind, tied, bars, loose } = print.solid;
      // (why the pores that are not cut are not: most are too fine; a few would open on a fold of the sheet lying close behind them)
      const why = blind === 0 ? 'are too fine for the file' : blind === shut ? 'would open on a fold of the sheet' : 'are too fine for the file, or would open on a fold of the sheet';
      lines.push(li(`Its ${one ? 'sheet is' : `${print.solid.sheets} sheets are`} about ${thick.toFixed(1)} mm thick at this size, and so are the curled ends of ${one ? 'its' : 'their'} ribs${thick < 0.6 ? ': thin for most printers. Print it larger' : ''}`, thick < 0.6 ? 'bad' : 'plain'));
      if (pores + shut > 0) lines.push(li(pores === 0 ? `${one ? 'Its' : 'Their'} pores ${why}, and are left closed`
        : `${shut === 0 ? (pores === 1 ? `${one ? 'Its' : 'Their'} one pore` : `All ${pores} of ${one ? 'its' : 'their'} pores`) : `${pores === 1 ? 'One' : pores} of ${one ? 'its' : 'their'} ${pores + shut} pores`} ${pores === 1 ? `is cut through, ${wide} mm wide` : `are cut through, the narrowest ${wide} mm wide`}${shut === 0 ? '' : `. The rest ${why}, and are left closed`}`, 'plain'));
      // (a sheet that leaves through the wall is held, in the animal, by what is soft: in the file it is tied to the bone, by parts the living body does not have)
      if (tied > 0) lines.push(li(`${one ? 'It leaves' : tied === print.solid.sheets ? (tied === 2 ? 'Both leave' : `All ${tied} leave`) : tied === 1 ? 'One of them leaves' : `${tied} of them leave`} through the wall, where the soft body holds ${tied === 1 ? 'it' : 'them'} and no bone does. In the file ${tied === 1 ? 'it is' : 'each is'} tied to the bone beside it by ${bars === 1 ? 'a short bar' : tied === 1 ? `${bars} short bars` : `short bars, ${bars} in all,`} that the living body does not have`, 'plain'));
      if (loose > 0) lines.push(li(`${loose === 1 ? 'One more sheet' : `${loose} more sheets`} could not be joined to the bone, and ${loose === 1 ? 'is' : 'are'} not in the file`, 'plain'));
    } else if (both) lines.push(li(`${count === 1 ? 'Its sheet leaves through the wall, and could not be joined to the bone: it is' : 'Its sheets leave through the wall, and could not be joined to the bone: they are'} not in the file`, 'plain'));
    if (r.crowded > 0) lines.push(li(`In ${r.crowded} places two walls meet along an edge. Slicers usually mend these themselves; if yours complains, use its repair`, 'plain'));
    ul.replaceChildren(...lines);
    printing = { geometry: print ? print.geometry : mine.shell.geometry, sheets: !!print };
    $<HTMLButtonElement>('stl').disabled = false;
    Object.assign(window, { __print: r, __printed: { sheets: print ? print.solid.sheets : 0, hung, through, tied: print?.solid.tied ?? 0, bars: print?.solid.bars ?? 0, loose: print?.solid.loose ?? 0, pores: print?.solid.pores ?? 0, shut: print?.solid.shut ?? 0 } });
  }, 60);
}

/** Put the body on the stage: made afresh from what is asked ('design'), or as it was kept ('kept'). */
async function show(how: 'design' | 'kept', sprout: boolean) {
  const mine = ++asked, at = placeOf(design.place);
  host.classList.remove('grown');
  if (play) stop();
  const hand = { push: design.push, nudge: design.nudge, grow: design.grow, inner: design.inner, bone: design.bone, hue: design.hue, palette: design.palette, pick: design.pick, arm: design.arm, ties: design.ties, wings: design.wings, surface: design.surface, boneHue: design.boneHue, growths: design.growths };
  if (design.frozen) made = null;
  else {
    made = creature(at, design.turn, weather, hand);
    // A nudge that moves nothing on this body, the way it was moved, says so (see `paint`). The body is made with none
    // of it and with all of it that way: where those two are one body, nothing between moves it either.
    still.clear();
    const bodyOf = (c: Creature) => JSON.stringify([c.recipe, c.inner, c.look, c.scale]);
    for (const k of Object.keys(design.nudge) as (keyof Nudge)[]) {
      const v = design.nudge[k] ?? 0;
      if (Math.abs(v) < 0.03) continue;
      const with_ = (x: number) => bodyOf(creature(at, design.turn, weather, { ...hand, nudge: { ...design.nudge, [k]: x } }));
      if (with_(0) === with_(Math.sign(v))) still.add(k);
    }
    if (how === 'design' || !shown) shown = { recipe: made.recipe, inner: made.inner, look: made.look, scale: made.scale, build: made.build, ...(made.cross ? { cross: made.cross } : {}) };
  }
  if (!shown) return;
  life = lifeFor();
  write();
  paint();
  if (!stage) return;
  host.querySelector('.growing')!.textContent = 'Growing the shell…';
  let next: Body;
  try { next = await growBody(shown.recipe, shown.inner, shown.look); } catch (e) { console.error(e); if (mine === asked) tell('That body could not be grown. Move a weight and try again.', true); return; }
  if (mine !== asked) { next.dispose(); return; }
  if (body) { stage.remove(body); body.dispose(); }
  body = next;
  body.group.scale.setScalar(shown.scale / 1.16);
  stage.add(body);
  if (sprout && !stage.calm && !query.has('still')) body.sprout();
  // (the stage fits a body by its own size, before it is stood larger or smaller here. Up to its full size a body is shown as
  // much larger as it is; past that it goes on looking larger, by less and less, and the camera stands back by the rest, so
  // that the largest body a weight can make is still all in the picture)
  { const g = shown.scale / 1.16; stage.fit(1.2 * (g <= 1 ? 1 : g / (1 + 0.13 * (1 - Math.exp(-(g - 1) / 0.2))))); }
  // (it is turned to its best side once; after that the maker's own view is kept. A medusa's sheets and a butterfly's
  // fans stand to its two sides: it is shown with them spread, and not edge on)
  if (!faced) {
    faced = true;
    stage.face(kept?.view ? new THREE.Vector3(...kept.view) : made?.after ? new THREE.Vector3(0.99, 0.12, 0.05) : shown.inner === 'strands' ? new THREE.Vector3(0.25, 1, 0.55) : shown.inner === 'mantle' ? new THREE.Vector3(0.45, 0.25, 1) : body.mark.clone().setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.75).setY(0.28));
  }
  host.classList.add('grown');
  printCheck();
  Object.assign(window, { __stage: stage, __body: body, __made: made, __shown: shown, __design: design });
}

/** read the weather of the body's place: for its hour, and (where `keep`) as what it is made from */
async function read(keep: boolean, again = false) {
  const at = placeOf(design.place), s = await hear(at.id, again);
  const w = weatherOf(s);
  levels = w ? levelsAt(at, w) : { wet: 0.6, damp: 0.6, warm: 0.6, light: 0.6, wind: 0.3, mist: 0.2, moon: s?.samples.moon?.value ?? 0.5 };
  if (keep) { weather = w; readAt = w ? s!.at : null; }
}

let soon = 0;
/** something that goes into its making was changed: it is made again, a moment after the last change */
const remake = () => { touch(); clearTimeout(soon); soon = window.setTimeout(() => show('design', false), 160); };

// --- the controls ---
for (const b of all('[data-place]')) b.addEventListener('click', async () => {
  if (b.dataset.place === design.place) return;
  design = { ...design, place: b.dataset.place!, turn: fresh() };
  faced = false; touch(); paint();
  host.classList.remove('grown');
  host.querySelector('.growing')!.textContent = 'Reading the weather…';
  await read(true);
  await show('design', true);
  bound();
});
$('reread').addEventListener('click', async () => { await read(true, true); remake(); tell('Its weather was read again.'); });
$('again').addEventListener('click', () => { design = { ...design, turn: fresh() }; touch(); show('design', true); });
$('regrow').addEventListener('click', () => { if (body && !body.sprouting) body.sprout(); });
$('thaw').addEventListener('click', async () => { design = { ...design, frozen: false, turn: fresh() }; faced = false; touch(); await read(true); show('design', true); });
for (const el of all<HTMLInputElement>('[data-push]')) {
  el.addEventListener('input', () => { design.push[el.dataset.push as keyof Push] = Number(el.value); paint(); });
  el.addEventListener('change', remake);
}
for (const el of all<HTMLInputElement>('[data-grow]')) {
  el.addEventListener('input', () => { const v = Number(el.value); design.grow[el.dataset.grow as keyof Grow] = el.min !== '0' && Math.abs(v) < 0.05 ? 0 : v; paint(); });
  el.addEventListener('change', remake);
}
for (const el of all<HTMLInputElement>('[data-nudge]')) {
  // (close to the middle is the middle: a figure is either moved or left alone)
  el.addEventListener('input', () => { const v = Number(el.value); design.nudge[el.dataset.nudge as keyof Nudge] = Math.abs(v) < 0.05 ? 0 : v; paint(); });
  el.addEventListener('change', remake);
}
for (const el of all<HTMLInputElement>('[data-wing]')) {
  el.addEventListener('input', () => { const v = near0(Number(el.value)), k = el.dataset.wing as 'long' | 'rays', w = { ...design.wings }; if (v) w[k] = v; else delete w[k]; design.wings = w; paint(); });
  el.addEventListener('change', remake);
}
for (const el of all<HTMLInputElement>('[data-move]')) {
  el.addEventListener('input', () => { askMove(el.dataset.move as MoveKey, { much: near0(Number(el.value)) }); paint(); });
  el.addEventListener('change', restyle);
}
for (const el of all<HTMLSelectElement>('[data-moveby]')) el.addEventListener('change', () => { askMove(el.dataset.moveby as MoveKey, { by: (el.value || undefined) as Move<By>['by'] }); restyle(); });
$('movesfree').addEventListener('click', () => { const { moves: _, ...rest } = design.wings; design.wings = rest; body?.movesAs({}); restyle(); });
$('bone').addEventListener('change', (e) => { design.bone = ((e.target as HTMLSelectElement).value || null) as Design['bone']; remake(); });
for (const b of all('[data-inner]')) b.addEventListener('click', () => { design.inner = (b.dataset.inner || null) as Design['inner']; remake(); });
for (const b of all('[data-arm]')) b.addEventListener('click', () => { design.arm = (b.dataset.arm || null) as ArmKind | null; paint(); remake(); });
for (const part of ['shape', 'wall'] as const) $(part).addEventListener('change', (e) => {
  const v = (e.target as HTMLSelectElement).value, pick = { ...design.pick, [part]: v || undefined };
  design.pick = pick.shape || pick.wall ? pick : undefined;
  remake();
});
$('hue').addEventListener('input', (e) => { design.hue = Number((e.target as HTMLInputElement).value); paint(); });
$('hue').addEventListener('change', remake);
$('huefree').addEventListener('click', () => { design.hue = null; remake(); });
for (const b of all('[data-palette]')) b.addEventListener('click', () => { design.palette = (b.dataset.palette || null) as Design['palette']; paint(); remake(); });
for (const el of all<HTMLInputElement>('[data-temper]')) el.addEventListener('input', () => {
  const v = Number(el.value);
  design.temper[el.dataset.temper as 'bold' | 'hardy'] = Math.abs(v) < 0.05 ? 0 : v;
  if (el.dataset.temper === 'bold') own.delete('hunts');
  life = lifeFor(); write(); paint(); touch();
});
$('carries').addEventListener('change', (e) => { life.carries = (e.target as HTMLSelectElement).value as Stuff; own.add('carries'); life = lifeFor(); write(); paint(); touch(); });
$('reaches').addEventListener('change', (e) => { life.reaches = (e.target as HTMLSelectElement).value as Reach; own.add('reaches'); write(); paint(); touch(); });
for (const key of ['needs', 'harmed'] as const) for (const b of all(`#${key} [data-stuff]`)) b.addEventListener('click', () => {
  const s = b.dataset.stuff as Stuff, had = life[key].includes(s);
  life[key] = had ? life[key].filter((x) => x !== s) : [...life[key], s];
  own.add(key);
  // (what it is short of cannot also harm it)
  if (key === 'needs' && !had) { life.harmed = life.harmed.filter((x) => x !== s); }
  write(); paint(); touch();
});
for (const box of all('[data-bind]')) {
  const c = box.dataset.bind as Channel, what = box.querySelector<HTMLSelectElement>('[data-measure]')!, at = box.querySelector<HTMLSelectElement>('[data-at]')!;
  const set = () => { design[c] = what.value ? { place: at.value || design.place, measure: what.value } : null; if (play) stop(); touch(); write(); bound(); };
  what.addEventListener('change', set); at.addEventListener('change', set);
}
// (or chosen on the map: any of the places, or a station known for one reading)
const atlas = wireAtlas({
  hear: (id) => hear(id),
  world: () => globe,
  bound: (c) => design[c] ?? null,
  home: () => design.place,
  choose: (c, place, what) => { design[c] = { place, measure: what }; if (play) stop(); touch(); write(); bound(); const m = measure(what); tell(`Its ${c === 'mass' ? 'body answers' : 'tendrils answer'} to ${!m ? what : m.world ? `${m.the}, anywhere on Earth` : heardAs(m.the, m.id, place)}.`); },
});
for (const b of all('[data-map]')) b.addEventListener('click', () => atlas.open(b.dataset.map as Channel));
$('play').addEventListener('click', () => {
  if (play) { stop(); return; }
  if (!body) return;
  // two days in a little over half a minute; the body is let follow more quickly than it does by itself
  play = { t: 0, dur: 38, next: 0 };
  body.follow = 0.8;
  $('play').textContent = 'Stop';
  const spans = (['mass', 'reach'] as Channel[]).map((c) => stands[c]?.st).filter((s): s is Standing => !!s).map((s) => ago(s.trace.at(-1)![0] - s.trace[0][0]).replace(' ago', ''));
  $('playsays').textContent = spans.length ? `The last ${[...new Set(spans)].join(' and ')}, as it happened` : 'The last day’s earthquakes, as they happened';
});
for (const el of all<HTMLInputElement | HTMLTextAreaElement>('[data-word]')) el.addEventListener('input', () => { words[el.dataset.word as WordKey] = el.value; own.add(`word:${el.dataset.word}`); touch(); });
$('rewrite').addEventListener('click', () => { write(true); touch(); tell('Written again from the body.'); });
$('name').addEventListener('input', touch);
$('mm').addEventListener('change', (e) => { mm = clamp(Number((e.target as HTMLInputElement).value) || 120, 20, 400); (e.target as HTMLInputElement).value = String(mm); printCheck(); });
$('stl').addEventListener('click', () => {
  if (!body || !printing) return;
  const name = ($<HTMLInputElement>('name').value.trim() || 'skeleton').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'skeleton';
  const file = `${name}${printing.sheets ? '-with-sheets' : ''}-${mm}mm.stl`;
  download(toSTL(printing.geometry, mm, `COEXISTENCE ${name}, units: mm`), file, 'model/stl');
  tell(`${file} is in your downloads.`);
});
for (const b of all('[data-print]')) b.addEventListener('click', () => { withSheets = b.dataset.print === 'sheets'; printCheck(); });
// (the print panel coming onto the screen: a body whose sheets were waiting for that has them laid in now)
new IntersectionObserver((seen) => { printSeen = seen[seen.length - 1].isIntersecting; if (printSeen && printWaits) printCheck(); }).observe(document.querySelector('.group.print')!);
const pause = $('pause');
pause.addEventListener('click', () => {
  if (!stage) return;
  stage.paused = !stage.paused;
  stage.controls.autoRotate = !stage.paused && !stage.calm;
  pause.setAttribute('aria-pressed', String(stage.paused));
});
$('home').addEventListener('click', () => stage?.home());
{ let was: string | null = null; stage?.each(() => { const now = body?.growth ?? null; if (now !== was) { was = now; $('growth').textContent = now ?? ''; } }); }

// Advanced: shut until it is opened, and shut again on every visit. (Open, it takes the place of the first two steps)
const advance = (on: boolean) => {
  $('advanced').hidden = !on;
  $('panel').classList.toggle('open', on);
  $('advance').setAttribute('aria-expanded', String(on));
};
$('advance').addEventListener('click', () => advance($('advance').getAttribute('aria-expanded') !== 'true'));
// its tabs: one pane at a time, and the one last worked in is come back to
const tab = (id: string) => {
  for (const b of all('[data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === id));
  for (const p of all('.pane')) p.hidden = p.id !== `p-${id}`;
  try { sessionStorage.setItem('creator-tab', id); } catch { /* a remembered tab is a convenience only */ }
};
for (const b of all('[data-tab]')) b.addEventListener('click', () => tab(b.dataset.tab!));
try { const had = sessionStorage.getItem('creator-tab'); if (had && document.getElementById(`p-${had}`)) tab(had); } catch { /* as above */ }

// --- keeping it ---
/** its picture: the stage as the maker has it, at the size and shape of every specimen's still */
function snap(): string {
  const src = stage!.renderer.domElement, W = 1220, H = 1000, out = document.createElement('canvas');
  out.width = W; out.height = H;
  const g = out.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  let sw = src.width, sh = src.height;
  if (sw / sh > W / H) sw = sh * (W / H); else sh = sw / (W / H);
  g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, W, H);
  return out.toDataURL('image/jpeg', 0.86);
}
let saving = false;
async function save(): Promise<boolean> {
  if (!shown || saving) return false;
  const name = $<HTMLInputElement>('name').value.trim();
  if (!name) { tell('Give it a name first.', true); $('name').focus(); return false; }
  if (body?.sprouting) { tell('Wait until it is grown: its picture is taken as it is kept.', true); return false; }
  saving = true;
  try {
    const view = stage ? (stage.camera.position.clone().sub(stage.controls.target).normalize().toArray() as [number, number, number]) : undefined;
    const animal = { name, design: { ...design, weather: (weather as unknown as Record<string, number | null> | null) ?? null, ...(readAt ? { read: readAt } : {}) }, body: shown, life, words, reading: readingFor(), ...(view ? { view } : {}) };
    const picture = stage && body ? snap() : null;
    const got = await api(kept ? `/api/dashboard/animals/${kept.id}` : '/api/dashboard/animals', kept ? 'PUT' : 'POST', { animal, picture });
    kept = got.animal as Kept;
    dirty = false;
    history.replaceState(null, '', `?id=${kept.id}`);
    status();
    return true;
  } catch (e) {
    tell((e as Error).message, true);
    return false;
  } finally {
    saving = false;
  }
}
$('save').addEventListener('click', async () => { if (await save()) tell('Kept. It is in the dashboard, and not on the site until you publish it.'); });
{
  const b = $<HTMLButtonElement>('publish');
  let sure = 0;
  b.addEventListener('click', async () => {
    // (a skeleton that could not be printed is not published: every specimen is one piece)
    if (printable === false) { tell('Its skeleton is not one closed piece, so it could not be printed. Try another, or change this one here, then publish.', true); advance(true); tab('skeleton'); return; }
    // (asked twice: it goes onto the public site)
    if (!sure) { b.textContent = 'Publish to the site?'; sure = window.setTimeout(() => { sure = 0; status(); }, 5000); return; }
    clearTimeout(sure); sure = 0;
    b.disabled = true; b.textContent = 'Publishing…';
    try {
      if ((dirty || !kept) && !(await save())) return;
      const got = await api(`/api/dashboard/animals/${kept!.id}/publish`, 'POST');
      kept = got.animal as Kept;
      tell(got.how === 'github' ? `Published as ${got.slug}. It will be on the site in a minute or two.` : `Published as ${got.slug}: its files are written into the project on this machine.`);
    } catch (e) {
      tell((e as Error).message, true);
    } finally {
      b.disabled = false; status();
    }
  });
}

// --- begin: a body that was kept, or a new one ---
(async () => {
  hearWorld();
  setInterval(hearWorld, 300000);
  const id = query.get('id');
  if (id) {
    try {
      kept = (await api(`/api/dashboard/animals/${id}`)).animal as Kept;
      design = whole({ ...plain(kept.design.place, kept.design.turn), ...kept.design });
      shown = kept.body; life = kept.life;
      Object.assign(words, kept.words);
      // (everything it was kept with is the maker's: none of it is written over)
      for (const k of Object.keys(words)) own.add(`word:${k}`);
      for (const k of ['carries', 'needs', 'harmed', 'reaches', 'hunts', 'gives']) own.add(k);
      $<HTMLInputElement>('name').value = kept.name;
      weather = (design.weather as unknown as Weather | null) ?? null; readAt = design.read ?? null;
      await read(false);
      await show('kept', false);
      bound();
      return;
    } catch (e) {
      tell(`${(e as Error).message} A new body is begun instead.`, true);
      kept = null;
    }
  }
  await read(true);
  await show('design', true);
  bound();
})();
// the hour is asked for again every ten minutes: what grows by it follows, and so does what it answers to. The body stays as it was made
setInterval(async () => { await read(false, true); bound(); }, 600000);
