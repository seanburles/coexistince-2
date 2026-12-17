// The readings at one of the places, or at one of the stations a body may be bound to (see
// signals/spots.ts). Read on the server and kept at the edge for ten minutes.

import type { APIRoute } from 'astro';
import { readPlace } from '../../../signals/sources';
import { spotOf } from '../../../signals/spots';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const place = spotOf(params.id);
  if (!place) return new Response(JSON.stringify({ error: 'No such place' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  const name = `${place.name}, ${place.region}`;
  const data = await readPlace(place.id, { name, lat: place.lat, lon: place.lon, ...(place.known === 'river' ? { river: name } : {}) });
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800' },
  });
};
