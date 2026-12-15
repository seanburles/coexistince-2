// The readings, for the pages to ask for. Read on the server and kept at the edge for five
// minutes, so a busy exhibition does not lean on the sources.

import type { APIRoute } from 'astro';
import { readSignals } from '../../signals/sources';

export const prerender = false;

export const GET: APIRoute = async () => {
  const data = await readSignals();
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' },
  });
};
