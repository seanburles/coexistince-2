// The last month at one of the places that a grown body can come from, one row to a day. Read on the server and kept at the edge for some
// hours: its last day is yesterday, so there is nothing newer to be had.

import type { APIRoute } from 'astro';
import { placeOf } from '../../../../grown/places';
import type { Row } from '../../../../grown/nature';
import { readMonth } from '../../../../signals/month';

export const prerender = false;

const kept = new Map<string, { at: number; days: Row[] }>(), KEEP = 3 * 3600_000;
const answer = (o: unknown, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });

export const GET: APIRoute = async ({ params }) => {
  const place = placeOf(params.id); if (!place) return answer({ error: 'No such place' }, 404);
  let had = kept.get(place.id);
  if (!had || Date.now() - had.at > KEEP) {
    try { kept.set(place.id, (had = { at: Date.now(), days: await readMonth(place) })); } catch (e) { if (!had) return answer({ error: `Its last month could not be read. ${e instanceof Error ? e.message : ''}`.trim() }, 502); }
  }
  return answer({ id: place.id, days: had.days }, 200, 'public, s-maxage=7200, stale-while-revalidate=43200');
};
