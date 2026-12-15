// The weather and the moon at one of the places, for the Creator. Read on the server and
// kept at the edge for ten minutes.

import type { APIRoute } from 'astro';
import { readPlace } from '../../../signals/sources';
import world from '../../../data/places.json';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const place = world.places.find((p) => p.id === params.id);
  if (!place) return new Response(JSON.stringify({ error: 'No such place' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  const data = await readPlace(place.id, { name: `${place.name}, ${place.region}`, lat: place.lat, lon: place.lon });
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800' },
  });
};
