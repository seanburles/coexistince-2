// The bodies a maker has saved: what one is, how it is checked before it is kept, and how
// it is written out as the file of a specimen. This is the whole of the rules. Where the
// bodies are kept is the store's business (store.ts), and how a file reaches the site is
// publish.ts's.

import type { z } from 'astro/zod';
import { animal as shape } from '../model/schema';
import type { Store } from './store';

export type Body = z.infer<typeof shape>;
/** A saved body, with what the dashboard itself knows of it. */
export interface Animal extends Body {
  id: string;
  /** who made it, and when it was first kept and last changed */
  by: string; made: string; updated: string;
  /** the specimen it has been published as, when, and where it stands among them */
  specimen?: string; publishedAt?: string; order?: number;
  /** the published specimen it was begun from, where it was begun from one */
  from?: string;
  /** the specimen it was until it was taken off the site: the site is a minute or two in catching up, and this says so meanwhile */
  leaving?: string;
}
/** What the dashboard's own page needs of each: enough for a card. */
export type Card = Pick<Animal, 'id' | 'name' | 'by' | 'made' | 'updated' | 'specimen' | 'publishedAt' | 'from' | 'leaving'> & { place: string; inner: string; build: string; picture: boolean };

export const ID = /^[a-z0-9][a-z0-9-]{5,47}$/;
export const SLUG = /^[a-z0-9][a-z0-9-]{1,39}$/;
const LARGEST = 220 * 1024;         // a body, as text
const LARGEST_PICTURE = 900 * 1024;  // its picture

export class Refused extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

/** a name as the last part of an address: Lamíria is lamiria */
export const slugOf = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

const round = (v: unknown): unknown =>
  typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : Array.isArray(v) ? v.map(round) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])) : v;

/** What was sent, as a body, or a refusal that says what is wrong with it. Nothing it does not know of is kept. */
export function checked(sent: unknown): Body {
  const got = shape.safeParse(sent);
  if (!got.success) {
    const first = got.error.issues[0];
    throw new Refused(`Not a body the dashboard can keep: ${first.path.join('.') || 'it'} ${first.message.toLowerCase()}.`);
  }
  // (its figures to four places: a file is to be read by people too)
  return round(got.data) as Body;
}

/** A picture sent as a data URL: its bytes, or a refusal. Only a JPEG, and not a vast one. */
export function picture(data: unknown): Uint8Array {
  const m = typeof data === 'string' ? /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(data) : null;
  if (!m || m[1].length > LARGEST_PICTURE * 1.4) throw new Refused('Not a picture, or too large a one.');
  const bytes = new Uint8Array(Buffer.from(m[1], 'base64'));
  if (bytes.length > LARGEST_PICTURE || bytes.length < 1500 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Refused('Not a picture, or too large a one.');
  return bytes;
}

const text = (a: unknown) => new TextEncoder().encode(JSON.stringify(a));
const at = (id: string) => `animals/${id}.json`;
const shot = (id: string) => `animals/${id}.jpg`;

export async function read(store: Store, id: string): Promise<Animal | null> {
  if (!ID.test(id)) return null;
  const bytes = await store.get(at(id));
  if (!bytes) return null;
  try { return JSON.parse(new TextDecoder().decode(bytes)) as Animal; } catch { return null; }
}

export async function still(store: Store, id: string): Promise<Uint8Array | null> {
  return ID.test(id) ? store.get(shot(id)) : null;
}

/** Every saved body, newest first, as cards. (Each is read: there are a few dozen at most, and they are asked for together.) */
export async function cards(store: Store): Promise<Card[]> {
  const all = await store.list('animals/');
  const pictures = new Set(all.filter((k) => k.path.endsWith('.jpg')).map((k) => k.path));
  const read1 = async (path: string): Promise<Card | null> => {
    try {
      const a = JSON.parse(new TextDecoder().decode((await store.get(path))!)) as Animal;
      return { id: a.id, name: a.name, by: a.by, made: a.made, updated: a.updated, specimen: a.specimen, publishedAt: a.publishedAt, from: a.from, leaving: a.leaving, place: a.design.place, inner: a.body.inner, build: a.body.cross ? a.body.cross.join(' + ') : a.body.build, picture: pictures.has(shot(a.id)) };
    } catch { return null; }
  };
  const got = await Promise.all(all.filter((k) => k.path.endsWith('.json')).map((k) => read1(k.path)));
  return got.filter((c): c is Card => !!c).sort((a, b) => b.updated.localeCompare(a.updated));
}

/**
 * Keep a body: a new one, or over the one it already was (`into`). Its picture, where one was sent, is kept beside it.
 * `fresh` is what a new one is begun with, where it is begun from a specimen: its own id, the specimen it is, or the one it is from.
 */
export async function keep(store: Store, maker: string, sent: { animal?: unknown; picture?: unknown }, into?: Animal | null, fresh: { id?: string; specimen?: string; order?: number; from?: string; by?: string } = {}): Promise<Animal> {
  const body = checked(sent.animal);
  const bytes = sent.picture === undefined || sent.picture === null ? null : picture(sent.picture);
  const now = new Date().toISOString();
  const id = into?.id ?? fresh.id ?? crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  if (!ID.test(id)) throw new Refused('Not a body of the dashboard.');
  const specimen = into?.specimen ?? fresh.specimen, from = into?.from ?? fresh.from;
  const kept: Animal = {
    ...body, id, by: into?.by ?? fresh.by ?? maker, made: into?.made ?? now, updated: now,
    ...(specimen ? { specimen, publishedAt: into?.publishedAt, order: into?.order ?? fresh.order } : {}), ...(from ? { from } : {}), ...(into?.leaving ? { leaving: into.leaving } : {}),
  };
  const out = text(kept);
  if (out.length > LARGEST) throw new Refused('That body is too large to keep.');
  await store.put(at(id), out, 'application/json');
  if (bytes) await store.put(shot(id), bytes, 'image/jpeg');
  return kept;
}

/** A second body, the same as the first in everything but its name: to be changed without losing the first. */
export async function copy(store: Store, maker: string, from: Animal): Promise<Animal> {
  const now = new Date().toISOString(), id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const { specimen: _s, publishedAt: _p, order: _o, ...rest } = from;
  const kept: Animal = { ...rest, id, name: `${from.name} II`.slice(0, 40), by: maker, made: now, updated: now, ...(from.specimen ? { from: from.specimen } : {}) };
  await store.put(at(id), text(kept), 'application/json');
  const pic = await store.get(shot(from.id));
  if (pic) await store.put(shot(id), pic, 'image/jpeg');
  return kept;
}

/** Take a saved body out of the dashboard. A specimen it was published as is a file of the site, and stays. */
export async function drop(store: Store, id: string): Promise<void> {
  if (!ID.test(id)) return;
  await store.del(at(id));
  await store.del(shot(id));
}

export async function mark(store: Store, a: Animal, specimen: string, order: number): Promise<Animal> {
  const { leaving: _l, ...rest } = a;
  const kept: Animal = { ...rest, specimen, order, publishedAt: new Date().toISOString() };
  await store.put(at(a.id), text(kept), 'application/json');
  return kept;
}

/** A body whose specimen has been taken off the site: it is a body in the making again, and keeps everything else. Its picture, where it had none of its own, is the specimen's. */
export async function unmark(store: Store, a: Animal, picture: Uint8Array | null): Promise<Animal> {
  const { specimen, publishedAt: _p, order: _o, ...rest } = a;
  const kept: Animal = { ...rest, updated: new Date().toISOString(), ...(specimen ? { leaving: specimen } : {}) };
  await store.put(at(a.id), text(kept), 'application/json');
  if (picture && !(await store.get(shot(a.id)))) await store.put(shot(a.id), picture, 'image/jpeg');
  return kept;
}

// --- a specimen's file ---

const scalar = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v) : v === null || v === undefined ? 'null' : String(v));
const plain = (v: unknown) => v === null || typeof v !== 'object';
const flow = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(flow).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `${k}: ${flow(x)}`).join(', ')} }` : scalar(v);
/** YAML, in the manner the specimens' files are already written: one thing to a line, lists of small things on one line. */
function yaml(o: Record<string, unknown>, depth = 0): string {
  const pad = '  '.repeat(depth);
  let out = '';
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined) continue;
    if (plain(v)) out += `${pad}${k}: ${scalar(v)}\n`;
    else if (Array.isArray(v)) out += v.every(plain) ? `${pad}${k}: ${flow(v)}\n` : `${pad}${k}:\n${v.map((x) => `${pad}  - ${flow(x)}\n`).join('')}`;
    else if (Object.values(v as object).every(plain)) out += `${pad}${k}: ${flow(v)}\n`;
    else out += `${pad}${k}:\n${yaml(v as Record<string, unknown>, depth + 1)}`;
  }
  return out;
}

/** The file of the specimen a saved body is published as: everything the site reads of it, and how it was asked for. */
export function specimenFile(a: Animal, order: number, placeName: string): string {
  const front = {
    name: a.name, order, signal: a.words.signal, reading: a.reading,
    ...(a.body.build ? { kind: a.body.build } : {}), from: a.design.place, place: placeName,
    action: a.words.action, inner: a.body.inner, ...(a.view ? { view: a.view } : {}), innerName: a.words.innerName,
    exoskeleton: a.words.exoskeleton, innerBody: a.words.innerBody, response: a.words.response, encounter: a.words.encounter,
    carries: a.life.carries, needs: a.life.needs, harmed: a.life.harmed, reaches: a.life.reaches, hunts: a.life.hunts,
    ...(a.life.gives ? { gives: a.life.gives } : {}),
    scale: a.body.scale, maker: a.by, draft: a.id,
    look: a.body.look, recipe: a.body.recipe, design: a.design,
  };
  return `---\n${yaml(front)}---\n`;
}
