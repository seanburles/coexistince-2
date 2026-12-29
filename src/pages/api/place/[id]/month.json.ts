// A month at one of the places that a grown body can come from: one row to a day, and all that is known of those days (src/grown/gather.ts).
// ?month=2025-12 asks for one of them; else it is the latest that is over. Read on the server and kept: a month that is over does not change.

import type { APIRoute } from 'astro';
import { gatherMonth, monthsAt, type Gathered } from '../../../../grown/gather';
import { placeOf } from '../../../../grown/places';

export const prerender = false;

const kept = new Map<string, Gathered>(), MOST = 200;
const answer = (o: unknown, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });

export const GET: APIRoute = async ({ params, url }) => {
  const place = placeOf(params.id); if (!place) return answer({ error: 'No such place' }, 404);
  const months = monthsAt(place.id), asked = url.searchParams.get('month'), month = asked ?? months[0]; if (!month || !months.includes(month)) return answer({ error: asked ? `There are no readings to grow a body from there in ${asked}.` : 'Nothing was measured there in the last months.' }, 404);
  const key = `${place.id} ${month}`; let had = kept.get(key);
  if (!had) try { had = await gatherMonth(place.id, month); if (kept.size >= MOST) kept.delete(kept.keys().next().value!); kept.set(key, had); } catch (e) { return answer({ error: `That month could not be read. ${e instanceof Error ? e.message : ''}`.trim() }, 502); }
  return answer({ id: place.id, month, months, ...had }, 200, 'public, s-maxage=43200, stale-while-revalidate=604800');
};
