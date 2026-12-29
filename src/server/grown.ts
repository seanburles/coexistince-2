// The grown bodies a maker has kept: how one is checked before it is kept, where it lies, and how it is written out as files of the
// site. What a grown body is: src/grown/made.ts. (The bodies of the Creator before this one have their own rules: animals.ts.)

import type { z } from 'astro/zod';
import pairs from '../grown/pairs/pairs.json';
import type { Row } from '../grown/nature';
import { FIVE, nameOf, placeOf, seedOf } from '../grown/places';
import { written } from '../grown/written';
import { grown as shape } from '../model/grown';
import { readMonth } from '../signals/month';
import { picture, Refused } from './animals';
import type { Store } from './store';

export type Body = z.infer<typeof shape>;
/** a kept body, with what the dashboard itself knows of it */
export interface Draft extends Body {
  id: string; /** who made it, and when it was first kept and last changed */ by: string; made: string; updated: string;
  /** the specimen it has been published as, when, and where it stands among them */ specimen?: string; publishedAt?: string; order?: number;
  /** the specimen it was until it was taken off the site */ leaving?: string;
}
/** what the dashboard's own page needs of each */
export type Card = Pick<Draft, 'id' | 'name' | 'by' | 'updated' | 'place' | 'points' | 'pores' | 'specimen' | 'publishedAt' | 'leaving'> & { days: [string, string] };

/** (by its first letters it is known from a body of the Creator before this one) */
export const GROWN = /^g-[0-9a-f]{12}$/;
const at = (id: string, what: 'json' | 'jpg' | 'body' = 'json') => `grown/${id}.${what}`, text = (a: unknown) => new TextEncoder().encode(JSON.stringify(a));

export async function read(store: Store, id: string): Promise<Draft | null> { if (!GROWN.test(id)) return null; const bytes = await store.get(at(id)); if (!bytes) return null; try { return JSON.parse(new TextDecoder().decode(bytes)) as Draft; } catch { return null; } }
export const still = async (store: Store, id: string) => (GROWN.test(id) ? store.get(at(id, 'jpg')) : null);
export const body = async (store: Store, id: string) => (GROWN.test(id) ? store.get(at(id, 'body')) : null);
/** the body itself, as the page that grew it has written it down: it is packed, and neither tiny nor vast */
export async function keepBody(store: Store, id: string, bytes: Uint8Array) { if (bytes.length < 5000 || bytes.length > 2_500_000 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) throw new Refused('Not a body, or too large a one.'); await store.put(at(id, 'body'), bytes, 'application/octet-stream'); }

export async function cards(store: Store): Promise<Card[]> {
  const all = await Promise.all((await store.list('grown/')).filter((k) => k.path.endsWith('.json')).map((k) => read(store, k.path.slice(6, -5))));
  return all.filter((d): d is Draft => !!d).map((d) => ({ id: d.id, name: d.name, by: d.by, updated: d.updated, place: d.place, points: d.points, pores: d.pores, specimen: d.specimen, publishedAt: d.publishedAt, leaving: d.leaving, days: [d.days[0].date, d.days.at(-1)!.date] as [string, string] })).sort((a, b) => b.updated.localeCompare(a.updated));
}

/** Keep one: a new one, or over the one it already was (`into`). `as` is the specimen of the site that it is a change of, and where that stands */
export async function keep(store: Store, maker: string, sent: Record<string, unknown>, into: Draft | null, as: { specimen: string; order: number } | null = null): Promise<Draft> {
  const got = shape.safeParse(sent.grown); if (!got.success) { const first = got.error.issues[0]; throw new Refused(`Not a body the dashboard can keep: ${first.path.join('.') || 'it'} ${first.message.toLowerCase()}.`); }
  if (!placeOf(got.data.place)) throw new Refused('There is no such place.'); const { beside: _b, ...what } = got.data, bytes = sent.picture === undefined ? null : picture(sent.picture), now = new Date().toISOString(), id = into?.id ?? `g-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  if (!into && !bytes) throw new Refused('It has no picture.'); const { specimen, order, publishedAt, leaving } = into ?? { ...(as ?? {}) } as Partial<Draft>;
  const kept: Draft = { ...what, id, by: into?.by ?? maker, made: into?.made ?? now, updated: now, ...(specimen ? { specimen, order, publishedAt } : {}), ...(leaving ? { leaving } : {}) };
  await store.put(at(id), text(kept), 'application/json'); if (bytes) await store.put(at(id, 'jpg'), bytes, 'image/jpeg'); return kept;
}
/** a second one, the same in everything but its name */
export async function copy(store: Store, maker: string, from: Draft): Promise<Draft> {
  const now = new Date().toISOString(), id = `g-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`, { specimen: _s, publishedAt: _p, order: _o, leaving: _l, ...rest } = from, kept: Draft = { ...rest, id, name: `${from.name} II`.slice(0, 40), by: maker, made: now, updated: now };
  for (const [what, type] of [['jpg', 'image/jpeg'], ['body', 'application/octet-stream']] as const) { const b = await store.get(at(from.id, what)); if (b) await store.put(at(id, what), b, type); } await store.put(at(id), text(kept), 'application/json'); return kept;
}
/** Out of the dashboard. (A specimen it was published as is files of the site, and stays) */
export async function drop(store: Store, id: string) { if (GROWN.test(id)) for (const what of ['json', 'jpg', 'body'] as const) await store.del(at(id, what)); }
export async function mark(store: Store, d: Draft, how: { specimen: string; order: number } | null): Promise<Draft> {
  const { specimen, publishedAt: _p, order: _o, leaving: _l, ...rest } = d, now = new Date().toISOString(), kept: Draft = how ? { ...rest, ...how, publishedAt: now } : { ...rest, updated: now, ...(specimen ? { leaving: specimen } : {}) }; await store.put(at(d.id), text(kept), 'application/json'); return kept;
}

/** Who it meets in the Exhibition: one of Mot's five, by its own number, so that nobody has picked; with that one's readings of the same days */
export async function neighbour(b: Body): Promise<NonNullable<Body['beside']>> {
  const four = FIVE.filter((id) => id !== b.place), place = four[seedOf(b.place, b.other) % four.length], from = b.days[0].date, to = b.days.at(-1)!.date, had = (pairs.days as unknown as Record<string, Row[]>)[place], same = had[0].date <= from && had.at(-1)!.date >= to;
  const days = (same ? had : await readMonth(placeOf(place)!, { to, sure: true }).catch(() => { throw Object.assign(new Error(`The same days at ${nameOf(place)}, which it is to meet in the Exhibition, could not be read just now. Nothing was changed: try again in a moment.`), { status: 503 }); })).filter((r) => r.date >= from && r.date <= to);
  // (where it is a day earlier there, that day is not over yet, and is left out)
  if (days[0]?.date !== from || days.length < 20) throw new Refused(`Its days are too long ago for ${nameOf(place)} to be read for them, and it is to meet that one in the Exhibition. Grow it from its last month, and publish that.`); return { place, days };
}
/** the file of the specimen that it is published as */
export const specimenFile = (d: Draft, order: number, beside: Body['beside']): string => written({ name: d.name, order, line: d.line || undefined, maker: d.by, draft: d.id, place: d.place, other: d.other, hands: d.hands, tint: d.tint, from: d.from, points: d.points, pores: d.pores, wide: d.wide, beside, days: d.days });
