// The open microphones that are sending now, for the room's sound (see src/sound/). Asked for by the server and kept
// at the edge for five minutes: a visitor's browser goes nowhere else until they choose one to listen to.

import type { APIRoute } from 'astro';
import { readMics } from '../../sound/mics';

export const prerender = false;

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await readMics()), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' },
  });
